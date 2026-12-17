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
