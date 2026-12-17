import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadTrip, publish, getDraft, saveDraft, discardDraft } from '../../src/sync/store';
import { sampleTrip } from '../../src/model/sample';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const fx = (r: Response | Error) => vi.fn(async () => { if (r instanceof Error) throw r; return r; }) as unknown as typeof fetch;
const cache = (t = sampleTrip) => {
  localStorage.setItem('trip', JSON.stringify(t));
  localStorage.setItem('tripCachedAt', '2026-12-01T00:00:00.000Z');
};

beforeEach(() => localStorage.clear());

describe('loadTrip', () => {
  it('success validates and writes cache', async () => {
    const r = await loadTrip(fx(json(sampleTrip)), localStorage);
    expect(r.trip).toEqual(sampleTrip);
    expect(r.stale).toBe(false);
    expect(r.cachedAt).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('trip')!)).toEqual(sampleTrip);
    expect(localStorage.getItem('tripCachedAt')).toBe(r.cachedAt);
  });
  it('calls relative url with a timeout signal', async () => {
    const f = fx(json(sampleTrip));
    await loadTrip(f, localStorage);
    const [url, init] = (f as any).mock.calls[0];
    expect(url).toBe('/api/snapshot');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
  it('offline with cache -> stale', async () => {
    cache();
    const r = await loadTrip(fx(new TypeError('net')), localStorage);
    expect(r).toEqual({ trip: sampleTrip, stale: true, cachedAt: '2026-12-01T00:00:00.000Z' });
  });
  it('offline without cache -> null', async () => {
    const r = await loadTrip(fx(new TypeError('net')), localStorage);
    expect(r.trip).toBeNull();
  });
  it('invalid server JSON keeps cache, stale', async () => {
    cache();
    const r = await loadTrip(fx(json({ nope: 1 })), localStorage);
    expect(r.trip).toEqual(sampleTrip);
    expect(r.stale).toBe(true);
    expect(JSON.parse(localStorage.getItem('trip')!)).toEqual(sampleTrip);
  });
  it('non-JSON body and 500 -> stale cache', async () => {
    cache();
    expect((await loadTrip(fx(new Response('<html>', { status: 200 })), localStorage)).stale).toBe(true);
    expect((await loadTrip(fx(new Response('x', { status: 500 })), localStorage)).stale).toBe(true);
  });
  it('404 returns cache (or null) as not stale', async () => {
    expect(await loadTrip(fx(new Response('', { status: 404 })), localStorage)).toEqual({ trip: null, stale: false });
    cache();
    const r = await loadTrip(fx(new Response('', { status: 404 })), localStorage);
    expect(r.trip).toEqual(sampleTrip);
    expect(r.stale).toBe(false);
  });
  it('corrupt cache counts as no cache', async () => {
    localStorage.setItem('trip', '{bad');
    expect((await loadTrip(fx(new TypeError('net')), localStorage)).trip).toBeNull();
    localStorage.setItem('trip', JSON.stringify({ nope: 1 }));
    expect((await loadTrip(fx(new TypeError('net')), localStorage)).trip).toBeNull();
  });
});

describe('draft', () => {
  it('save/get/discard', () => {
    expect(getDraft(localStorage)).toBeNull();
    saveDraft(localStorage, sampleTrip);
    expect(getDraft(localStorage)).toEqual(sampleTrip);
    discardDraft(localStorage);
    expect(getDraft(localStorage)).toBeNull();
  });
  it('corrupt draft is null but key is kept', () => {
    localStorage.setItem('draft', '{bad');
    expect(getDraft(localStorage)).toBeNull();
    expect(localStorage.getItem('draft')).toBe('{bad');
  });
  it('parseable but invalid draft is still returned', () => {
    const d = { ...sampleTrip, title: '' };
    saveDraft(localStorage, d);
    expect(getDraft(localStorage)).toEqual(d);
  });
});

describe('publish', () => {
  beforeEach(() => saveDraft(localStorage, sampleTrip));
  const failCases: [string, Response | Error, string, unknown?][] = [
    ['401', new Response('', { status: 401 }), 'auth'],
    ['409', json({ currentVersion: 9 }, 409), 'conflict', { currentVersion: 9 }],
    ['422', json({ errors: ['bad'] }, 422), 'invalid', ['bad']],
    ['400', new Response('', { status: 400 }), 'invalid', 400],
    ['network', new TypeError('net'), 'offline'],
  ];
  for (const [name, res, reason, detail] of failCases) {
    it(`${name} -> ${reason}, draft kept`, async () => {
      const r = await publish(fx(res), localStorage, sampleTrip, 's3cret');
      expect(r).toMatchObject({ ok: false, reason });
      if (detail !== undefined) expect((r as any).detail).toEqual(detail);
      expect(getDraft(localStorage)).toEqual(sampleTrip);
    });
  }
  it('sends PUT with bearer and baseVersion', async () => {
    const f = fx(json(sampleTrip));
    await publish(f, localStorage, sampleTrip, 's3cret');
    const [url, init] = (f as any).mock.calls[0];
    expect(url).toBe('/api/snapshot');
    expect(init.method).toBe('PUT');
    expect(init.headers.Authorization).toBe('Bearer s3cret');
    expect(JSON.parse(init.body)).toEqual({ baseVersion: sampleTrip.version, trip: sampleTrip });
  });
  it('success clears draft and updates cache', async () => {
    const stored = { ...sampleTrip, version: sampleTrip.version + 1 };
    const r = await publish(fx(json(stored)), localStorage, sampleTrip, 's');
    expect(r).toEqual({ ok: true, trip: stored });
    expect(getDraft(localStorage)).toBeNull();
    expect(JSON.parse(localStorage.getItem('trip')!)).toEqual(stored);
    expect(localStorage.getItem('tripCachedAt')).toBeTruthy();
  });
  it.each([500, 502, 503])('%s -> offline, draft kept (m4)', async (status) => {
    const r = await publish(fx(new Response('<html>Bad gateway</html>', { status })), localStorage, sampleTrip, 's');
    expect(r).toEqual({ ok: false, reason: 'offline' });
    expect(getDraft(localStorage)).toEqual(sampleTrip);
  });
  it('unparseable 200 body (captive portal) -> offline, draft kept (m4)', async () => {
    const r = await publish(fx(new Response('<html>login</html>', { status: 200 })), localStorage, sampleTrip, 's');
    expect(r).toEqual({ ok: false, reason: 'offline' });
    expect(getDraft(localStorage)).toEqual(sampleTrip);
  });
  it('invalid 200 body keeps draft', async () => {
    const r = await publish(fx(json({ nope: 1 })), localStorage, sampleTrip, 's');
    expect(r.ok).toBe(false);
    expect(getDraft(localStorage)).toEqual(sampleTrip);
  });
});
