import { useEffect, useState } from 'preact/hooks';
import type { Booking, BookingKind, Trip } from '../../model/types';
import { amapUrl } from '../../nav/amap';
import { ms } from '../../i18n/ms';

const ORDER: BookingKind[] = ['penerbangan', 'kereta-api', 'hotel', 'tiket', 'lain'];
const fmt = new Intl.DateTimeFormat('ms-MY', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Shanghai' });

function byAt(a: Booking, b: Booking): number {
  if (a.at && b.at) return Date.parse(a.at) - Date.parse(b.at);
  if (a.at) return -1;
  if (b.at) return 1;
  return 0;
}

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
    const m = /^#(booking-.+)$/.exec(location.hash);
    if (!m) return;
    const el = document.getElementById(m[1]);
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView();
  }, []);

  const groups = ORDER
    .map((kind) => ({ kind, items: trip.bookings.filter((b) => b.kind === kind).sort(byAt) }))
    .filter((g) => g.items.length > 0);

  return (
    <div>
      <header class="app-header"><h1>{ms.bookings.title}</h1></header>
      <div class="view">
        {groups.length === 0 && <div class="empty">{ms.bookings.empty}</div>}
        {groups.map((g) => (
          <section key={g.kind}>
            <h2 class="stop-head">{ms.bookings.kinds[g.kind]}</h2>
            {g.items.map((b) => (
              <article class="item" id={`booking-${b.id}`} key={b.id}>
                <strong>{b.title}</strong>
                {b.at && <div>{fmt.format(new Date(b.at))}</div>}
                {b.ref && (
                  <div class="item-actions">
                    <code class="booking-ref" style="font-family:monospace">{b.ref}</code>
                    <CopyButton text={b.ref} />
                  </div>
                )}
                {b.place && (
                  <div>
                    {b.place.name}{b.place.nameZh && <> <span>{b.place.nameZh}</span></>}
                    {' '}<a href={amapUrl(b.place)} target="_blank" rel="noopener">{ms.day.openAmap}</a>
                  </div>
                )}
                {b.url && <a href={b.url} target="_blank" rel="noopener">{ms.bookings.openLink}</a>}
                {b.notes && <p class="item-notes">{b.notes}</p>}
              </article>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
