import { useState } from 'preact/hooks';
import type { GuideEntry, GuideKind, Trip } from '../../model/types';
import { guideFor } from '../../guide/chengdu';
import { amapUrl } from '../../nav/amap';
import { EditLink } from '../EditLink';
import { ms } from '../../i18n/ms';

type Tab = 'halal' | 'places';
const GROUPS: Record<Tab, GuideKind[]> = { halal: ['masjid', 'halal'], places: ['tempat', 'luar'] };

function Entry({ e }: { e: GuideEntry }) {
  return (
    <article class="item">
      <strong class="item-title">{e.place.name}</strong>
      {e.place.nameZh && <div class="item-place" lang="zh">{e.place.nameZh}</div>}
      {e.place.addressZh && <div class="place-address" lang="zh">{e.place.addressZh}</div>}
      {e.note && <p class="item-notes">{e.note}</p>}
      <div class="item-actions">
        <a class="btn" href={amapUrl(e.place)} target="_blank" rel="noopener">{ms.day.openAmap}</a>
        {e.source && (
          <a class="guide-source" href={e.source.url} target="_blank" rel="noopener">
            {ms.guide.source}: {e.source.label}{e.source.date && ` · ${e.source.date}`}
          </a>
        )}
      </div>
    </article>
  );
}

export function Guide({ trip }: { trip: Trip; path?: string }) {
  const [tab, setTab] = useState<Tab>('halal');
  const shown = guideFor(trip);
  return (
    <div>
      <header class="page-head has-edit"><EditLink scope="panduan" /><h1 class="page-title">{ms.guide.title}</h1></header>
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
