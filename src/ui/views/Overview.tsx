import type { Trip } from '../../model/types';
import { todayInChina } from '../../time/today';
import { ms } from '../../i18n/ms';
import { Panda } from '../icons';

const dayFmt = new Intl.DateTimeFormat('ms-MY', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Shanghai' });
const rangeFmt = new Intl.DateTimeFormat('ms-MY', { day: 'numeric', month: 'short', timeZone: 'Asia/Shanghai' });
// Dates are ISO calendar dates; parse at Shanghai noon so the formatter never shifts the day.
const at = (iso: string) => new Date(`${iso}T12:00:00+08:00`);
export const formatDay = (iso: string) => dayFmt.format(at(iso));
export const formatRange = (from: string, to: string) => `${rangeFmt.format(at(from))} – ${rangeFmt.format(at(to))}`;

export function Overview({ trip, now = new Date() }: { trip: Trip; now?: Date; path?: string }) {
  const today = todayInChina(now);
  // ISO dates sort as strings. Copy first: the trip is shared state.
  const stops = [...trip.stops].sort((a, b) => a.from.localeCompare(b.from));
  const days = [...trip.days].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div>
      <header class="app-header">
        <Panda />
        <h1>{ms.overview.title}</h1>
      </header>
      <div class="view">
        <h2>{trip.title}</h2>
        {stops.map((s) => (
          <section class="stop" data-testid={`stop-${s.id}`} key={s.id}>
            <h3 class="stop-head">
              {s.city} {s.cityZh} <span class="stop-range">{formatRange(s.from, s.to)}</span>
            </h3>
            {days.filter((d) => d.stopId === s.id).map((d) => (
              <a key={d.date} class={`day-row${d.date === today ? ' today' : ''}`} href={`/hari/${encodeURIComponent(d.date)}`}>
                <span>{formatDay(d.date)}</span>
                <span>{ms.overview.items(d.items.length)}</span>
              </a>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
