import { useState } from 'preact/hooks';
import type { Trip } from '../../model/types';
import { CHENGDU_GUIDE, type GuideEntry, type GuideKind } from '../../guide/chengdu';
import { amapUrl } from '../../nav/amap';
import { ms } from '../../i18n/ms';

type Tab = 'halal' | 'places';
const GROUPS: Record<Tab, GuideKind[]> = { halal: ['masjid', 'halal'], places: ['tempat', 'luar'] };

/** The guide is for Chengdu; it shows only when the trip stops there. */
const inChengdu = (trip: Trip) => trip.stops.some((s) => s.cityZh === '成都' || s.city.toLowerCase() === 'chengdu');

function Entry({ e }: { e: GuideEntry }) {
  return (
    <article class="item">
      <strong class="item-title">{e.place.name}</strong>
      {e.place.nameZh && <div class="item-place" lang="zh">{e.place.nameZh}</div>}
      {e.place.addressZh && <div class="place-address" lang="zh">{e.place.addressZh}</div>}
      <p class="item-notes">{e.note}</p>
      <div class="item-actions">
        <a class="btn" href={amapUrl(e.place)} target="_blank" rel="noopener">{ms.day.openAmap}</a>
        <a class="guide-source" href={e.source.url} target="_blank" rel="noopener">
          {ms.guide.source}: {e.source.label} · {e.source.date}
        </a>
      </div>
    </article>
  );
}

export function Guide({ trip, entries = CHENGDU_GUIDE }: { trip: Trip; entries?: GuideEntry[]; path?: string }) {
  const [tab, setTab] = useState<Tab>('halal');
  const shown = inChengdu(trip) ? entries : [];
  return (
    <div>
      <header class="page-head"><h1 class="page-title">{ms.guide.title}</h1></header>
      <div class="view">
        <div class="tabs" role="tablist">
          {(['halal', 'places'] as const).map((t) => (
            <button key={t} type="button" role="tab" class="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
              {ms.guide.tabs[t]}
            </button>
          ))}
        </div>
        {tab === 'halal' && <p class="budget-rate">{ms.guide.halalCaveat}</p>}
        {shown.length === 0 && <div class="empty">{ms.guide.empty}</div>}
        {GROUPS[tab].map((kind) => {
          const rows = shown.filter((e) => e.kind === kind);
          if (rows.length === 0) return null;
          return (
            <section class="card-grid" key={kind}>
              <h2 class="stop-head">{ms.guide.kinds[kind]}</h2>
              {rows.map((e) => <Entry key={e.id} e={e} />)}
            </section>
          );
        })}
      </div>
    </div>
  );
}
