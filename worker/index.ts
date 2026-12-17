import { validateTrip } from '../src/model/validate';

interface KVLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}
interface FetcherLike {
  fetch(req: Request): Promise<Response>;
}
export interface Env {
  TRIP: KVLike;
  ASSETS: FetcherLike;
  PUBLISH_SECRET: string;
}

const FX_URL = 'https://api.frankfurter.dev/v1/latest?base=CNY&symbols=MYR';
const FX_TTL_MS = 6 * 60 * 60 * 1000;
const JSON_TYPE = 'application/json; charset=utf-8';

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': JSON_TYPE, ...headers } });

const noStore = { 'cache-control': 'no-store' };

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function authorised(req: Request, secret: string | undefined): boolean {
  if (!secret) return false;
  const m = /^Bearer (.*)$/.exec(req.headers.get('authorization') ?? '');
  return m !== null && safeEqual(m[1], secret);
}

async function storedVersion(env: Env): Promise<number> {
  const raw = await env.TRIP.get('snapshot');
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
  if (!authorised(req, env.PUBLISH_SECRET)) return json({ error: 'unauthorised' }, 401, noStore);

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

  const current = await storedVersion(env);
  if (b.baseVersion !== current) return json({ currentVersion: current }, 409, noStore);

  const result = validateTrip(b.trip);
  if (!result.ok) return json({ errors: result.errors }, 422, noStore);

  const stored = { ...result.trip, version: b.baseVersion + 1, publishedAt: new Date().toISOString() };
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
