import type { Trip } from '../../model/types';
import { sortItems } from '../../time/today';
import { amapUrl } from '../../nav/amap';
import { ms } from '../../i18n/ms';
import { KindIcon } from '../icons';
import { formatDay } from './Overview';

export function Day({ trip, date }: { trip: Trip; date: string; path?: string }) {
  const day = trip.days.find((d) => d.date === date);
  if (!day) return <div class="view empty">{ms.day.notFound}</div>;
  const stop = trip.stops.find((s) => s.id === day.stopId);
  return (
    <div>
      <header class="app-header">
        <h1>{formatDay(day.date)}{stop ? ` · ${stop.city} ${stop.cityZh ?? ''}` : ''}</h1>
      </header>
      <div class="view">
        {sortItems(day.items).map((it) => (
          <article class="item" key={it.id}>
            <div class="item-head">
              <KindIcon kind={it.kind} />
              {it.time && <span class="item-time">{it.time}</span>}
              <strong data-testid="item-title">{it.title}</strong>
            </div>
            {it.place && (
              <div>{it.place.name}{it.place.nameZh && <> <span>{it.place.nameZh}</span></>}</div>
            )}
            {it.notes && <p class="item-notes">{it.notes}</p>}
            <div class="item-actions">
              {it.place && (
                <>
                  <a class="btn" href={amapUrl(it.place)} target="_blank" rel="noopener">{ms.day.openAmap}</a>
                  <a class="btn" href={`/teksi/${day.date}/${it.id}`}>{ms.day.taxi}</a>
                </>
              )}
              {it.bookingId && <a class="btn" href={`/tempahan#booking-${it.bookingId}`}>{ms.day.viewBooking}</a>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
