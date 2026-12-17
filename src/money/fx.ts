export interface Rate { cnyToMyr: number; date: string; source: 'live' | 'cache' }

const KEY = 'fx';

function parseLive(raw: unknown): { cnyToMyr: number; date: string } | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { rates, date } = raw as { rates?: { MYR?: unknown }; date?: unknown };
  const myr = rates?.MYR;
  if (typeof myr !== 'number' || !Number.isFinite(myr) || myr <= 0) return null;
  if (typeof date !== 'string') return null;
  return { cnyToMyr: myr, date };
}

function readCache(cache: Storage): { cnyToMyr: number; date: string } | null {
  try {
    const v = JSON.parse(cache.getItem(KEY) ?? 'null') as { cnyToMyr?: unknown; date?: unknown } | null;
    if (!v || typeof v.cnyToMyr !== 'number' || !Number.isFinite(v.cnyToMyr) || v.cnyToMyr <= 0 || typeof v.date !== 'string') return null;
    return { cnyToMyr: v.cnyToMyr, date: v.date };
  } catch {
    return null;
  }
}

export async function resolveRate(fetchLive: () => Promise<unknown>, cache: Storage, _now: Date): Promise<Rate | null> {
  try {
    const live = parseLive(await fetchLive());
    if (live) {
      try { cache.setItem(KEY, JSON.stringify(live)); } catch { /* quota: still usable */ }
      return { ...live, source: 'live' };
    }
  } catch { /* fall through to cache */ }
  const cached = readCache(cache);
  return cached ? { ...cached, source: 'cache' } : null;
}

function format(minor: number, symbol: string): string {
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const frac = (abs % 100).toString().padStart(2, '0');
  return `${minor < 0 ? '-' : ''}${symbol}${whole}.${frac}`;
}

export const formatCny = (fen: number): string => format(fen, '¥');

export const formatMyr = (fen: number, rate: Rate): string => format(Math.round(fen * rate.cnyToMyr), 'RM ');
