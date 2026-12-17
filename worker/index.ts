import { validateTrip } from '../src/model/validate';

interface KVLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}
interface FetcherLike {
  fetch(req: Request): Promise<Response>;
}
export interface Env {
  TRIP: KVLike;
  ASSETS: FetcherLike;
}

const FX_URL = 'https://api.frankfurter.dev/v1/latest?base=CNY&symbols=MYR';
const FX_TTL_MS = 6 * 60 * 60 * 1000;
const JSON_TYPE = 'application/json; charset=utf-8';

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': JSON_TYPE, ...headers } });

const noStore = { 'cache-control': 'no-store' };
/** Replaced snapshots are kept this long so a bad edit can be undone. */
const HISTORY_TTL_S = 90 * 24 * 60 * 60;

function versionOf(raw: string | null): number {
  if (!raw) return 0;
  try {
    const v = (JSON.parse(raw) as { version?: unknown }).version;
    return typeof v === 'number' ? v : 0;
  } catch {
    return 0;
  }
}

async function handleSnapshot(req: Request, env: Env): Promise<Response> {
  if (req.method === 'GET') {
    const raw = await env.TRIP.get('snapshot');
    if (!raw) return json({ error: 'not found' }, 404, noStore);
    return new Response(raw, { headers: { 'content-type': JSON_TYPE, ...noStore } });
  }
  if (req.method !== 'PUT') return json({ error: 'method not allowed' }, 405, noStore);
  // Editing is open to anyone with the link (the group's choice); history below is the safety net.

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'invalid json' }, 400, noStore);
  }
  const b = body as { baseVersion?: unknown; trip?: unknown } | null;
  if (!b || typeof b.baseVersion !== 'number' || !Number.isFinite(b.baseVersion)) {
    return json({ error: 'baseVersion must be a number' }, 400, noStore);
  }

  const previous = await env.TRIP.get('snapshot');
  const current = versionOf(previous);
  if (b.baseVersion !== current) return json({ currentVersion: current }, 409, noStore);

  const result = validateTrip(b.trip);
  if (!result.ok) return json({ errors: result.errors }, 422, noStore);

  const stored = { ...result.trip, version: b.baseVersion + 1, publishedAt: new Date().toISOString() };
  if (previous) await env.TRIP.put(`history:${current}`, previous, { expirationTtl: HISTORY_TTL_S });
  await env.TRIP.put('snapshot', JSON.stringify(stored));
  return json(stored, 200, noStore);
}

interface FxCache {
  body: { rates: { MYR: number }; date?: string };
  fetchedAt: number;
}

const validRate = (x: unknown): boolean => {
  const r = (x as { rates?: { MYR?: unknown } } | null)?.rates?.MYR;
  return typeof r === 'number' && Number.isFinite(r) && r > 0;
};

async function handleFx(env: Env): Promise<Response> {
  let cached: FxCache | null = null;
  const raw = await env.TRIP.get('fx');
  if (raw) {
    try {
      const c = JSON.parse(raw) as FxCache;
      if (validRate(c.body) && typeof c.fetchedAt === 'number') cached = c;
    } catch {
      /* ignore corrupt cache */
    }
  }
  const now = Date.now();
  if (cached && now - cached.fetchedAt < FX_TTL_MS) return json(cached.body);

  try {
    const res = await fetch(FX_URL);
    if (!res.ok) throw new Error(`upstream ${res.status}`);
    const body = await res.json();
    if (!validRate(body)) throw new Error('bad upstream body');
    await env.TRIP.put('fx', JSON.stringify({ body, fetchedAt: now }));
    return json(body);
  } catch {
    if (cached) return json(cached.body);
    return json({ error: 'fx unavailable' }, 503);
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (pathname === '/api/snapshot') return handleSnapshot(req, env);
    if (pathname === '/api/fx' && req.method === 'GET') return handleFx(env);
    return env.ASSETS.fetch(req);
  },
};
