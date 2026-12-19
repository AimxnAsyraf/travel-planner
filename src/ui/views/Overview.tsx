import type { Day, Trip } from '../../model/types';
import { sortItems, todayInChina, tripPhase, type TripPhase } from '../../time/today';
import { ms } from '../../i18n/ms';
import { Chevron, Pencil } from '../icons';

const dayFmt = new Intl.DateTimeFormat('ms-MY', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Shanghai' });
const weekdayFmt = new Intl.DateTimeFormat('ms-MY', { weekday: 'short', timeZone: 'Asia/Shanghai' });
const rangeFmt = new Intl.DateTimeFormat('ms-MY', { day: 'numeric', month: 'short', timeZone: 'Asia/Shanghai' });
// Dates are ISO calendar dates; parse at Shanghai noon so the formatter never shifts the day.
const at = (iso: string) => new Date(`${iso}T12:00:00+08:00`);
export const formatDay = (iso: string) => dayFmt.format(at(iso));
export const formatRange = (from: string, to: string) =>
  from === to ? rangeFmt.format(at(from)) : `${rangeFmt.format(at(from))} – ${rangeFmt.format(at(to))}`;

function phaseText(p: TripPhase): string {
  if (p.kind === 'before') return ms.overview.before(p.days);
  if (p.kind === 'during') return ms.overview.during(p.day, p.of);
  return ms.overview.after;
}

function DayRow({ day, today }: { day: Day; today: boolean }) {
  const first = sortItems(day.items)[0];
  return (
    <a class={`day-row${today ? ' today' : ''}`} href={`/hari/${encodeURIComponent(day.date)}`}>
      <span class="sr-only">{formatDay(day.date)}</span>
      <span class="day-date" aria-hidden="true">
        <b>{Number(day.date.slice(8, 10))}</b>
        <small>{weekdayFmt.format(at(day.date))}</small>
      </span>
      <span class="day-body">
        <span class="day-title">
          <span class="day-title-text">{first?.title ?? formatDay(day.date)}</span>
          {today && <span class="pill">{ms.overview.today}</span>}
        </span>
        <span class="day-meta">{[first?.time, ms.overview.items(day.items.length)].filter(Boolean).join(' · ')}</span>
      </span>
      <Chevron />
    </a>
  );
}

export function Overview({ trip, now = new Date() }: { trip: Trip; now?: Date; path?: string }) {
  const today = todayInChina(now);
  // ISO dates sort as strings. Copy first: the trip is shared state.
  const stops = [...trip.stops].sort((a, b) => a.from.localeCompare(b.from));
  const days = [...trip.days].sort((a, b) => a.date.localeCompare(b.date));
  const phase = tripPhase(today, days.map((d) => d.date));
  const itemCount = days.reduce((n, d) => n + d.items.length, 0);
  const cityZh = stops.find((s) => s.cityZh)?.cityZh;
  return (
    <div>
      <header class="hero">
        {cityZh && <div class="hero-mark" lang="zh" aria-hidden="true">{cityZh}</div>}
        <a class="edit-link" href="/edit"><Pencil />{ms.overview.edit}</a>
        <p class="kicker"><span>{ms.overview.title}</span> · <span>{ms.overview.people(trip.travellers.length)}</span></p>
        <h1 class="hero-title">{trip.title}</h1>
        <p class="hero-sub">{ms.overview.stats(stops.length, days.length, itemCount)}</p>
        {phase && <p class="chips"><span class="chip">{phaseText(phase)}</span></p>}
      </header>
      <div class="view">
        {stops.map((s) => (
          <section class="stop" data-testid={`stop-${s.id}`} key={s.id}>
            <h2 class="stop-head">
              <span class="stop-name">{s.city}{s.cityZh && <> <span class="zh" lang="zh">{s.cityZh}</span></>}</span>
              <span class="stop-range">{formatRange(s.from, s.to)}</span>
            </h2>
            <div class="stop-days">
              {days.filter((d) => d.stopId === s.id).map((d) => <DayRow key={d.date} day={d} today={d.date === today} />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
