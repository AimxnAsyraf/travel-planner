import type { Trip } from '../model/types';
import { validateTrip } from '../model/validate';

export type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type LoadResult = { trip: Trip | null; stale: boolean; cachedAt?: string };
export type PublishResult =
  | { ok: true; trip: Trip }
  | { ok: false; reason: 'auth' | 'conflict' | 'invalid' | 'offline'; detail?: unknown };

const SNAPSHOT_URL = '/api/snapshot';

function parseTrip(raw: string | null): Trip | null {
  if (raw == null) return null;
  try {
    const v = validateTrip(JSON.parse(raw));
    return v.ok ? v.trip : null;
  } catch {
    return null;
  }
}

function readCache(storage: KV): { trip: Trip; cachedAt?: string } | null {
  const trip = parseTrip(storage.getItem('trip'));
  if (!trip) return null;
  return { trip, cachedAt: storage.getItem('tripCachedAt') ?? undefined };
}

export function readCachedTrip(storage: KV): { trip: Trip | null; cachedAt?: string } {
  return readCache(storage) ?? { trip: null };
}

function writeCache(storage: KV, trip: Trip): string {
  const cachedAt = new Date().toISOString();
  storage.setItem('trip', JSON.stringify(trip));
  storage.setItem('tripCachedAt', cachedAt);
  return cachedAt;
}

export async function loadTrip(fetchFn: typeof fetch, storage: KV): Promise<LoadResult> {
  const cache = readCache(storage);
  const fallback = (stale: boolean): LoadResult => ({ trip: cache?.trip ?? null, stale, ...(cache?.cachedAt ? { cachedAt: cache.cachedAt } : {}) });
  try {
    const res = await fetchFn(SNAPSHOT_URL, { signal: AbortSignal.timeout(8000) });
    if (res.status === 404) return fallback(false);
    if (!res.ok) return fallback(true);
    const v = validateTrip(await res.json());
    if (!v.ok) return fallback(true);
    return { trip: v.trip, stale: false, cachedAt: writeCache(storage, v.trip) };
  } catch {
    return fallback(true);
  }
}

export function getDraft(storage: KV): Trip | null {
  // Structural check only: a mid-edit draft may be invalid. Full validation happens in publish and on the server.
  const raw = storage.getItem('draft');
  if (raw == null) return null;
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' && typeof v.version === 'number' && Array.isArray(v.days) ? (v as Trip) : null;
  } catch {
    return null;
  }
}

export function saveDraft(storage: KV, t: Trip): void {
  storage.setItem('draft', JSON.stringify(t));
}

export function discardDraft(storage: KV): void {
  storage.removeItem('draft');
}

export async function publish(fetchFn: typeof fetch, storage: KV, draft: Trip, secret: string): Promise<PublishResult> {
  let res: Response;
  try {
    res = await fetchFn(SNAPSHOT_URL, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ baseVersion: draft.version, trip: draft }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return { ok: false, reason: 'offline' };
  }
  const body = async (): Promise<any> => { try { return await res.json(); } catch { return undefined; } };
  if (res.status === 401) return { ok: false, reason: 'auth' };
  if (res.status === 409) return { ok: false, reason: 'conflict', detail: await body() };
  if (res.status === 422) return { ok: false, reason: 'invalid', detail: (await body())?.errors };
  // Server or gateway trouble is not the owner's data being wrong: treat it like no signal.
  if (res.status >= 500) return { ok: false, reason: 'offline' };
  if (!res.ok) return { ok: false, reason: 'invalid', detail: res.status };
  let parsed: unknown;
  try {
    parsed = await res.json();
  } catch {
    return { ok: false, reason: 'offline' }; // e.g. a captive-portal HTML page
  }
  const v = validateTrip(parsed);
  if (!v.ok) return { ok: false, reason: 'invalid', detail: v.errors };
  writeCache(storage, v.trip);
  discardDraft(storage);
  return { ok: true, trip: v.trip };
}
