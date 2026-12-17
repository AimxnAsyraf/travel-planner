import type { KV } from './store';

export type ListName = 'checklist' | 'packing';

export function getTicks(storage: KV, listName: ListName): Set<string> {
  try {
    const v = JSON.parse(storage.getItem(`ticks:${listName}`) ?? 'null');
    return Array.isArray(v) ? new Set(v.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function toggleTick(storage: KV, listName: ListName, itemId: string): Set<string> {
  const ticks = getTicks(storage, listName);
  if (!ticks.delete(itemId)) ticks.add(itemId);
  storage.setItem(`ticks:${listName}`, JSON.stringify([...ticks]));
  return ticks;
}
