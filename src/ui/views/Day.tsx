import type { Item, Trip } from '../../model/types';
import { sortItems } from '../../time/today';
import { amapUrl } from '../../nav/amap';
import { ms } from '../../i18n/ms';
import { KindIcon } from '../icons';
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
      <header class="app-header">
        <h1>{formatDay(day.date)}{stop ? ` · ${stop.city} ${stop.cityZh ?? ''}` : ''}</h1>
      </header>
      <div class="view">
        {sortItems(day.items).map((it) => (
          <article class="item" key={it.id}>
            <div class="item-head">
              <KindIcon kind={it.kind} />
              {timeRange(it) && <span class="item-time">{timeRange(it)}</span>}
              <strong data-testid="item-title">{it.title}</strong>
            </div>
            {it.place && <PlaceLines place={it.place} />}
            {it.notes && <Notes text={it.notes} />}
            <div class="item-actions">
              {it.place && (
                <>
                  <a class="btn" href={amapUrl(it.place)} target="_blank" rel="noopener">{ms.day.openAmap}</a>
                  <a class="btn" href={`/teksi/${enc(day.date)}/${enc(it.id)}`}>{ms.day.taxi}</a>
                </>
              )}
              {it.bookingId && <a class="btn" href={`/tempahan#booking-${enc(it.bookingId)}`}>{ms.day.viewBooking}</a>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
