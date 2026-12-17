import type { Item } from '../model/types';

const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' });

/** "YYYY-MM-DD" for the given instant in Asia/Shanghai. */
export function todayInChina(now: Date): string {
  return fmt.format(now);
}

/** Timed items ascending by time, then untimed items in original order. Does not mutate. */
export function sortItems(items: Item[]): Item[] {
  const timed = items.filter((i) => i.time).sort((a, b) => a.time!.localeCompare(b.time!));
  return [...timed, ...items.filter((i) => !i.time)];
}

export type TripPhase = { kind: 'before'; days: number } | { kind: 'during'; day: number; of: number } | { kind: 'after' };

const dayNum = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86_400_000;

/** Where `today` (YYYY-MM-DD, China) falls relative to the trip's day dates. Null when there are no days. */
export function tripPhase(today: string, dates: string[]): TripPhase | null {
  if (dates.length === 0) return null;
  const sorted = [...dates].sort();
  const first = dayNum(sorted[0]);
  const last = dayNum(sorted[sorted.length - 1]);
  const t = dayNum(today);
  if (t < first) return { kind: 'before', days: first - t };
  if (t > last) return { kind: 'after' };
  return { kind: 'during', day: t - first + 1, of: last - first + 1 };
}
