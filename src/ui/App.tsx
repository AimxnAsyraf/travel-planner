import Router from 'preact-router';
import { useEffect, useRef, useState } from 'preact/hooks';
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
import { ErrorBoundary } from './ErrorBoundary';

const NAV = [
  { href: '/', label: ms.nav.trip },
  { href: '/tempahan', label: ms.nav.bookings },
  { href: '/bajet', label: ms.nav.budget },
  { href: '/senarai', label: ms.nav.lists },
  { href: '/kecemasan', label: ms.nav.emergency },
];

interface AppProps { initial: LoadResult; url?: string; fetchFn?: typeof fetch; storage?: KV }

function Empty({ loading, onRetry }: { loading: boolean; onRetry: () => void; default?: boolean }) {
  if (loading) return <div class="view empty" role="status">{ms.loading}</div>;
  return (
    <div class="view empty">
      <p>{ms.empty}</p>
      <button type="button" class="btn" onClick={onRetry}>{ms.retry}</button>
    </div>
  );
}

export function App(props: AppProps) {
  return <ErrorBoundary><AppContent {...props} /></ErrorBoundary>;
}

function AppContent({ initial, url, fetchFn = fetch, storage = localStorage }: AppProps) {
  const [state, setState] = useState<LoadResult>(initial);
  const [loading, setLoading] = useState(true);
  const live = useRef(true);
  const { trip, stale, cachedAt } = state;

  const refresh = () => {
    setLoading(true);
    loadTrip(fetchFn, storage).then((r) => {
      if (!live.current) return;
      setState((s) => (r.trip ? r : { ...s, stale: r.stale }));
      setLoading(false);
    });
  };

  useEffect(() => {
    live.current = true;
    refresh();
    return () => { live.current = false; };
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
          <Empty default loading={loading} onRetry={refresh} />
        </Router>
      )}
      <nav class="bottom-nav" aria-label={ms.nav.label}>
        {NAV.map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
      </nav>
    </div>
  );
}
