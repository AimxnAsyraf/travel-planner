import Router from 'preact-router';
import { useEffect, useRef, useState } from 'preact/hooks';
import { loadTrip, type KV, type LoadResult } from '../sync/store';
import type { Trip } from '../model/types';
import { ms } from '../i18n/ms';
import { Overview } from './views/Overview';
import { Day } from './views/Day';
import { BookingTaxiCard, TaxiCard } from './views/TaxiCard';
import { Bookings } from './views/Bookings';
import { Guide } from './views/Guide';
import { Budget } from './views/Budget';
import { Lists } from './views/Lists';
import { Placeholder } from './views/Placeholder';
import { Editor } from './views/Editor';
import { ErrorBoundary } from './ErrorBoundary';
import { NavIcon, type NavIconName } from './icons';
import { SCOPE_PAGE, toScope } from './editScope';

const NAV: { href: string; label: string; icon: NavIconName }[] = [
  { href: '/', label: ms.nav.trip, icon: 'trip' },
  { href: '/tempahan', label: ms.nav.bookings, icon: 'bookings' },
  { href: '/bajet', label: ms.nav.budget, icon: 'budget' },
  { href: '/senarai', label: ms.nav.lists, icon: 'lists' },
  { href: '/panduan', label: ms.nav.guide, icon: 'guide' },
];

/** Which nav entry a path belongs to: day and taxi pages sit under Perjalanan, booking taxi cards under Tempahan. */
export function navFor(path: string): string | null {
  const p = path.split(/[?#]/)[0];
  if (p === '/' || p.startsWith('/hari/') || p.startsWith('/teksi/')) return '/';
  if (p.startsWith('/kad-teksi/')) return '/tempahan';
  if (p === '/edit' || p.startsWith('/edit/')) return SCOPE_PAGE[toScope(p.split('/')[2])].href;
  return NAV.find((n) => n.href !== '/' && (p === n.href || p.startsWith(`${n.href}/`)))?.href ?? null;
}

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
  const [path, setPath] = useState(url ?? (typeof location !== 'undefined' ? location.pathname : '/'));
  const onRoute = (e: { url: string }) => setPath(e.url);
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
  const cityZh = trip?.stops.find((s) => s.cityZh)?.cityZh;
  const editor = <Editor path="/edit/:scope?" trip={trip} storage={storage} fetchFn={fetchFn} onPublished={onPublished} />;

  return (
    <div class="app">
      <main class="main">
      {stale && (
        <div class="banner" role="status">
          {ms.offline.banner} {cachedAt ? new Date(cachedAt).toLocaleString('ms-MY', { timeZone: 'Asia/Shanghai' }) : '—'}
        </div>
      )}
      {trip ? (
        <Router url={url} onChange={onRoute}>
          <Overview path="/" trip={trip} />
          <Day path="/hari/:date" trip={trip} date="" />
          <TaxiCard path="/teksi/:date/:itemId" trip={trip} date="" itemId="" />
          <BookingTaxiCard path="/kad-teksi/:bookingId" trip={trip} bookingId="" />
          <Bookings path="/tempahan" trip={trip} />
          <Budget path="/bajet" trip={trip} />
          <Lists path="/senarai" trip={trip} />
          <Guide path="/panduan" trip={trip} />
          {editor}
          <Placeholder default />
        </Router>
      ) : (
        <Router url={url} onChange={onRoute}>
          {editor}
          <Empty default loading={loading} onRetry={refresh} />
        </Router>
      )}
      </main>
      <nav class="bottom-nav" aria-label={ms.nav.label}>
        {/* Shown only in the laptop sidebar; on phones the overview hero carries the title. */}
        {trip && (
          <a class="nav-brand" href="/" aria-hidden="true" tabIndex={-1}>
            {/* A name chop: one character per line, like a seal stamp. */}
            {cityZh && <span class="nav-seal" lang="zh">{[...cityZh].map((ch, i) => <i key={i}>{ch}</i>)}</span>}
            <span class="nav-trip">{trip.title}</span>
          </a>
        )}
        {NAV.map((n) => (
          <a key={n.href} href={n.href} aria-current={navFor(path) === n.href ? 'page' : undefined}>
            <NavIcon name={n.icon} />
            <span>{n.label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}
