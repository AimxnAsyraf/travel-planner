import { useState } from 'preact/hooks';
import type { ListItem, Trip } from '../../model/types';
import type { KV } from '../../sync/store';
import { getTicks, toggleTick, type ListName } from '../../sync/ticks';
import { EditLink } from '../EditLink';
import { ms } from '../../i18n/ms';

interface Props { trip: Trip; storage?: KV; path?: string }

function groupItems(items: ListItem[]): { name: string; items: ListItem[] }[] {
  const named = new Map<string, ListItem[]>();
  const loose: ListItem[] = [];
  for (const it of items) {
    if (!it.group) { loose.push(it); continue; }
    const g = named.get(it.group);
    if (g) g.push(it); else named.set(it.group, [it]);
  }
  const out = [...named].map(([name, list]) => ({ name, items: list }));
  if (loose.length) out.push({ name: ms.lists.ungrouped, items: loose });
  return out;
}

export function Lists({ trip, storage = localStorage }: Props) {
  const [tab, setTab] = useState<ListName>('checklist');
  const [ticks, setTicks] = useState(() => ({ checklist: getTicks(storage, 'checklist'), packing: getTicks(storage, 'packing') }));
  const items = tab === 'checklist' ? trip.checklist : trip.packing;
  const current = ticks[tab];
  const done = items.filter((i) => current.has(i.id)).length;

  const toggle = (id: string) => setTicks({ ...ticks, [tab]: toggleTick(storage, tab, id) });

  return (
    <div>
      <header class="page-head has-edit"><EditLink scope="senarai" /><h1 class="page-title">{ms.lists.title}</h1></header>
      <div class="view">
        <div class="tabs" role="tablist">
          {(['checklist', 'packing'] as const).map((n) => (
            <button key={n} type="button" role="tab" class="tab" aria-selected={tab === n} onClick={() => setTab(n)}>
              {ms.lists[n]}
            </button>
          ))}
        </div>
        <p class="budget-rate">{ms.lists.deviceOnly}</p>
        <div class="budget-rate">{`${done}/${items.length}`}</div>
        {items.length === 0 && <div class="empty">{tab === 'checklist' ? ms.lists.emptyChecklist : ms.lists.emptyPacking}</div>}
        {groupItems(items).map((g) => (
          <section class="card-grid check-grid" key={g.name}>
            <h2 class="stop-head">{g.name}</h2>
            {g.items.map((it) => (
              <label key={it.id} class={`check-row${current.has(it.id) ? ' done' : ''}`}>
                <input type="checkbox" checked={current.has(it.id)} onChange={() => toggle(it.id)} />
                <span>{it.text}</span>
              </label>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
