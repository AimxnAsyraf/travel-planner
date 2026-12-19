import type { EmergencyKind, Trip } from '../../model/types';
import { amapUrl } from '../../nav/amap';
import { ms } from '../../i18n/ms';

// Verified 2026-12-17: Beijing Municipal Government, https://english.beijing.gov.cn/travellinginbeijing/quickguideontravelservices/traveltips/202108/t20210811_2466839.html ; National Health Commission, https://en.nhc.gov.cn/2019-03/05/c_74520.htm
const BUILT_IN = [
  { label: ms.emergency.police, phone: '110' },
  { label: ms.emergency.fire, phone: '119' },
  { label: ms.emergency.ambulance, phone: '120' },
];

const KINDS: Exclude<EmergencyKind, 'personal'>[] = ['hotel', 'kedutaan', 'perkhidmatan'];
const tel = (p: string) => `tel:${p.replace(/\s+/g, '')}`;

export function Emergency({ trip }: { trip: Trip; path?: string }) {
  return (
    <div>
      <header class="page-head"><h1 class="page-title">{ms.emergency.title}</h1></header>
      <div class="view">
        <section class="card-grid">
          <h2 class="stop-head">{ms.emergency.builtin}</h2>
          {BUILT_IN.map((r) => (
            <article class="item contact" key={r.phone}>
              <strong>{r.label}</strong>{' '}
              <a class="btn btn-primary" href={tel(r.phone)}>{r.phone}</a>
            </article>
          ))}
        </section>
        {trip.emergency.length === 0 && <div class="empty">{ms.emergency.empty}</div>}
        {KINDS.map((kind) => {
          const rows = trip.emergency.filter((c) => c.kind === kind);
          if (rows.length === 0) return null;
          return (
            <section class="card-grid" key={kind}>
              <h2 class="stop-head">{ms.emergency.kinds[kind]}</h2>
              {rows.map((c) => (
                <article class="item contact" key={c.id}>
                  <strong>{c.label}</strong>{' '}
                  <a class="btn btn-primary" href={tel(c.phone)}>{c.phone}</a>
                  {c.address && (
                    <div>
                      <div>{c.address}</div>
                      <div class="item-actions">
                        <a class="btn" href={amapUrl({ name: c.address, city: '' })} target="_blank" rel="noopener">{ms.day.openAmap}</a>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
