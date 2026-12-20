import { useEffect, useState } from 'preact/hooks';
import type { Booking, BookingKind, Trip } from '../../model/types';
import { amapUrl } from '../../nav/amap';
import { EditLink } from '../EditLink';
import { ms } from '../../i18n/ms';
import { PlaceLines } from './PlaceLines';
import { Notes } from './Notes';

const ORDER: BookingKind[] = ['penerbangan', 'kereta-api', 'hotel', 'tiket', 'lain'];
const fmt = new Intl.DateTimeFormat('ms-MY', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Shanghai' });

// Unparseable values (e.g. "TBC" from a spreadsheet import) count as undated.
const ts = (b: Booking): number => (b.at ? Date.parse(b.at) : NaN);

function byAt(a: Booking, b: Booking): number {
  const x = ts(a);
  const y = ts(b);
  if (!Number.isNaN(x) && !Number.isNaN(y)) return x - y;
  if (!Number.isNaN(x)) return -1;
  if (!Number.isNaN(y)) return 1;
  return 0;
}

const formatAt = (b: Booking): string => (Number.isNaN(ts(b)) ? (b.at as string) : fmt.format(new Date(b.at as string)));

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
    } catch {
      /* clipboard unavailable: leave label unchanged */
    }
  };
  return <button type="button" class="btn" onClick={copy}>{done ? ms.bookings.copied : ms.bookings.copy}</button>;
}

export function Bookings({ trip }: { trip: Trip; path?: string }) {
  useEffect(() => {
    const m = /^#booking-(.+)$/.exec(location.hash);
    if (!m) return;
    let id: string;
    try { id = decodeURIComponent(m[1]); } catch { return; }
    const el = document.getElementById(`booking-${id}`);
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView();
  }, []);

  const groups = ORDER
    .map((kind) => ({ kind, items: trip.bookings.filter((b) => b.kind === kind).sort(byAt) }))
    .filter((g) => g.items.length > 0);

  return (
    <div>
      <header class="page-head has-edit"><EditLink scope="tempahan" /><h1 class="page-title">{ms.bookings.title}</h1></header>
      <div class="view">
        {groups.length === 0 && <div class="empty">{ms.bookings.empty}</div>}
        {groups.map((g) => (
          <section class="card-grid" key={g.kind}>
            <h2 class="stop-head">{ms.bookings.kinds[g.kind]}</h2>
            {g.items.map((b) => (
              <article class="item" id={`booking-${b.id}`} key={b.id}>
                <strong>{b.title}</strong>
                {b.at && <div>{formatAt(b)}</div>}
                {b.ref && (
                  <div class="item-actions">
                    <code class="booking-ref" style="font-family:monospace">{b.ref}</code>
                    <CopyButton text={b.ref} />
                  </div>
                )}
                {b.place && <PlaceLines place={b.place} />}
                {(b.place || b.url) && (
                  <div class="item-actions">
                    {b.place && <a class="btn" href={amapUrl(b.place)} target="_blank" rel="noopener">{ms.day.openAmap}</a>}
                    {b.place && <a class="btn" href={`/kad-teksi/${encodeURIComponent(b.id)}`}>{ms.day.taxi}</a>}
                    {b.url && <a class="btn" href={b.url} target="_blank" rel="noopener">{ms.bookings.openLink}</a>}
                  </div>
                )}
                {b.notes && <Notes text={b.notes} />}
              </article>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
