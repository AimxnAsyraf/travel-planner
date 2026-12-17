import Router from 'preact-router';
import { useEffect, useState } from 'preact/hooks';
import { loadTrip, type KV, type LoadResult } from '../sync/store';
import type { Trip } from '../model/types';
import { ms } from '../i18n/ms';
import { Overview } from './views/Overview';
import { Day } from './views/Day';
import { BookingTaxiCard, TaxiCard } from './views/TaxiCard';
import { Bookings } from './views/Bookings';
import { Emergency } from './views/Emergency';
import { Budget } from './views/Budget';
import { Lists } from './views/Lists';
import { Placeholder } from './views/Placeholder';
import { Editor } from './views/Editor';

const NAV = [
  { href: '/', label: ms.nav.trip },
  { href: '/tempahan', label: ms.nav.bookings },
  { href: '/bajet', label: ms.nav.budget },
  { href: '/senarai', label: ms.nav.lists },
  { href: '/kecemasan', label: ms.nav.emergency },
];

interface AppProps { initial: LoadResult; url?: string; fetchFn?: typeof fetch; storage?: KV }

const Empty = (_: { default?: boolean }) => <div class="view empty">{ms.empty}</div>;

export function App({ initial, url, fetchFn = fetch, storage = localStorage }: AppProps) {
  const [state, setState] = useState<LoadResult>(initial);
  const { trip, stale, cachedAt } = state;

  useEffect(() => {
    let live = true;
    loadTrip(fetchFn, storage).then((r) => {
      if (live) setState((s) => (r.trip ? r : { ...s, stale: r.stale }));
    });
    return () => { live = false; };
  }, []);

  const onPublished = (t: Trip) => setState({ trip: t, stale: false, cachedAt: new Date().toISOString() });
  const editor = <Editor path="/edit" trip={trip} storage={storage} fetchFn={fetchFn} onPublished={onPublished} />;

  return (
    <div class="app">
      {stale && (
        <div class="banner" role="status">
          {ms.offline.banner} {cachedAt ? new Date(cachedAt).toLocaleString('ms-MY', { timeZone: 'Asia/Shanghai' }) : '—'}
        </div>
      )}
      {trip ? (
        <Router url={url}>
          <Overview path="/" trip={trip} />
          <Day path="/hari/:date" trip={trip} date="" />
          <TaxiCard path="/teksi/:date/:itemId" trip={trip} date="" itemId="" />
          <BookingTaxiCard path="/kad-teksi/:bookingId" trip={trip} bookingId="" />
          <Bookings path="/tempahan" trip={trip} />
          <Budget path="/bajet" trip={trip} />
          <Lists path="/senarai" trip={trip} />
          <Emergency path="/kecemasan" trip={trip} />
          {editor}
          <Placeholder default />
        </Router>
      ) : (
        <Router url={url}>
          {editor}
          <Empty default />
        </Router>
      )}
      <nav class="bottom-nav" aria-label={ms.nav.label}>
        {NAV.map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
      </nav>
    </div>
  );
}
