import type { Item, Trip } from '../../model/types';
import { sortItems } from '../../time/today';
import { amapUrl } from '../../nav/amap';
import { ms } from '../../i18n/ms';
import { BackArrow, KindIcon } from '../icons';
import { EditLink } from '../EditLink';
import { PlaceLines } from './PlaceLines';
import { Notes } from './Notes';
import { formatDay } from './Overview';

const enc = encodeURIComponent;

function timeRange(it: Item): string | null {
  if (!it.time && !it.endTime) return null;
  return it.endTime ? `${it.time ?? ''}–${it.endTime}` : it.time!;
}

export function Day({ trip, date }: { trip: Trip; date: string; path?: string }) {
  const day = trip.days.find((d) => d.date === date);
  if (!day) return <div class="view empty">{ms.day.notFound}</div>;
  const stop = trip.stops.find((s) => s.id === day.stopId);
  return (
    <div>
      <header class="page-head has-edit">
        <EditLink scope="perjalanan" />
        <a class="back" href="/"><BackArrow />{ms.day.allDays}</a>
        {stop && (
          <p class="kicker">{stop.city}{stop.cityZh && <> <span lang="zh">{stop.cityZh}</span></>}</p>
        )}
        <h1 class="page-title">{formatDay(day.date)}</h1>
      </header>
      <div class="day-layout">
      <div class="view timeline">
        {sortItems(day.items).map((it) => (
          <article class={`item tl tl-${it.kind}`} key={it.id}>
            <span class="tl-dot"><KindIcon kind={it.kind} /></span>
            <div class="tl-body">
              {timeRange(it) && <div class="item-time">{timeRange(it)}</div>}
              <strong class="item-title" data-testid="item-title">{it.title}</strong>
              {it.place && <div class="item-place"><PlaceLines place={it.place} /></div>}
              {it.notes && <Notes text={it.notes} />}
              {(it.place || it.bookingId) && (
                <div class="item-actions">
                  {it.place && (
                    <>
                      <a class="btn btn-primary" href={amapUrl(it.place)} target="_blank" rel="noopener">{ms.day.openAmap}</a>
                      <a class="btn" href={`/teksi/${enc(day.date)}/${enc(it.id)}`}>{ms.day.taxi}</a>
                    </>
                  )}
                  {it.bookingId && <a class="btn" href={`/tempahan#booking-${enc(it.bookingId)}`}>{ms.day.viewBooking}</a>}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
      {/* Laptop only: jump between days without going back to the overview. */}
      <nav class="day-jump" aria-label={ms.day.otherDays}>
        <p class="day-jump-title">{ms.day.otherDays}</p>
        {[...trip.days].sort((a, b) => a.date.localeCompare(b.date)).map((d) => (
          <a key={d.date} href={`/hari/${enc(d.date)}`} aria-current={d.date === day.date ? 'page' : undefined}>
            <b>{Number(d.date.slice(8, 10))}</b>
            <span>{formatDay(d.date)}</span>
          </a>
        ))}
      </nav>
      </div>
    </div>
  );
}
