// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import worker, { type Env } from '../../worker/index';
import { sampleTrip } from '../../src/model/sample';

class FakeKV {
  store = new Map<string, string>();
  opts = new Map<string, unknown>();
  async get(k: string) { return this.store.get(k) ?? null; }
  async put(k: string, v: string, o?: unknown) { this.store.set(k, v); this.opts.set(k, o); }
}

let kv: FakeKV;
let assets: { fetch: Mock<(req: Request) => Promise<Response>> };
let env: Env;
let upstream: ReturnType<typeof vi.fn>;

const call = (path: string, init?: RequestInit) =>
  worker.fetch(new Request(`https://x.test${path}`, init), env);
const put = (body: unknown) =>
  call('/api/snapshot', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const fxOk = () =>
  new Response(JSON.stringify({ amount: 1, base: 'CNY', date: '2026-12-16', rates: { MYR: 0.62293 } }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-17T00:00:00Z'));
  kv = new FakeKV();
  assets = { fetch: vi.fn(async (_req: Request) => new Response('asset')) };
  env = { TRIP: kv, ASSETS: assets };
  upstream = vi.fn(async () => fxOk());
  vi.stubGlobal('fetch', upstream);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('snapshot', () => {
  it('GET 404 when empty, no-store', async () => {
    const r = await call('/api/snapshot');
    expect(r.status).toBe(404);
    expect(r.headers.get('cache-control')).toBe('no-store');
  });

  it('PUT needs no key: anyone with the link can publish', async () => {
    expect((await put({ baseVersion: 0, trip: sampleTrip })).status).toBe(200);
  });

  it('keeps the replaced snapshot as history for 90 days', async () => {
    await put({ baseVersion: 0, trip: sampleTrip });
    expect([...kv.store.keys()].some((k) => k.startsWith('history:'))).toBe(false);
    const first = kv.store.get('snapshot');
    await put({ baseVersion: 1, trip: { ...sampleTrip, title: 'Baharu' } });
    expect(kv.store.get('history:1')).toBe(first);
    expect(kv.opts.get('history:1')).toEqual({ expirationTtl: 90 * 24 * 60 * 60 });
    expect(JSON.parse(kv.store.get('snapshot')!).title).toBe('Baharu');
  });

  it('writes no history when the publish is rejected', async () => {
    await put({ baseVersion: 0, trip: sampleTrip });
    await put({ baseVersion: 0, trip: sampleTrip }); // stale base: 409
    await put({ baseVersion: 1, trip: { ...sampleTrip, title: '' } }); // invalid: 422
    expect([...kv.store.keys()].filter((k) => k.startsWith('history:'))).toEqual([]);
  });

  it('PUT 400 for bad body', async () => {
    expect((await put('not json')).status).toBe(400);
    expect((await put({ trip: sampleTrip })).status).toBe(400);
  });

  it('PUT 422 for invalid trip', async () => {
    const r = await put({ baseVersion: 0, trip: { ...sampleTrip, title: '' } });
    expect(r.status).toBe(422);
    expect(((await r.json()) as { errors: string[] }).errors.length).toBeGreaterThan(0);
  });

  it('PUT 200 stores with version+1 and publishedAt; GET returns it', async () => {
    const r = await put({ baseVersion: 0, trip: sampleTrip });
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toBe('application/json; charset=utf-8');
    const trip = (await r.json()) as { version: number; publishedAt: string };
    expect(trip.version).toBe(1);
    expect(trip.publishedAt).toBe('2026-12-17T00:00:00.000Z');
    const g = await call('/api/snapshot');
    expect(g.status).toBe(200);
    expect(g.headers.get('cache-control')).toBe('no-store');
    expect(((await g.json()) as { version: number }).version).toBe(1);
  });

  it('PUT 409 for stale base with currentVersion', async () => {
    await put({ baseVersion: 0, trip: sampleTrip });
    const r = await put({ baseVersion: 0, trip: sampleTrip });
    expect(r.status).toBe(409);
    expect(await r.json()).toEqual({ currentVersion: 1 });
    expect((await put({ baseVersion: 1, trip: sampleTrip })).status).toBe(200);
  });
});

describe('fx', () => {
  it('caches for 6h (upstream called once)', async () => {
    const a = await call('/api/fx');
    expect(((await a.json()) as { rates: { MYR: number } }).rates.MYR).toBe(0.62293);
    await call('/api/fx');
    expect(upstream).toHaveBeenCalledTimes(1);
    vi.setSystemTime(new Date('2026-12-17T07:00:00Z'));
    await call('/api/fx');
    expect(upstream).toHaveBeenCalledTimes(2);
  });

  it('returns stale data when upstream throws', async () => {
    await call('/api/fx');
    vi.setSystemTime(new Date('2026-12-17T08:00:00Z'));
    upstream.mockRejectedValue(new Error('down'));
    const r = await call('/api/fx');
    expect(r.status).toBe(200);
    expect(((await r.json()) as { rates: { MYR: number } }).rates.MYR).toBe(0.62293);
  });

  it('503 when upstream fails with no cache, or returns garbage', async () => {
    upstream.mockRejectedValue(new Error('down'));
    expect((await call('/api/fx')).status).toBe(503);
    upstream.mockResolvedValue(new Response(JSON.stringify({ rates: { MYR: 'x' } })));
    expect((await call('/api/fx')).status).toBe(503);
    expect(kv.store.has('fx')).toBe(false);
    upstream.mockResolvedValue(new Response('boom', { status: 500 }));
    expect((await call('/api/fx')).status).toBe(503);
  });
});

describe('assets', () => {
  it('forwards other paths to ASSETS', async () => {
    const r = await call('/index.html');
    expect(await r.text()).toBe('asset');
    expect(assets.fetch).toHaveBeenCalledTimes(1);
  });
});
