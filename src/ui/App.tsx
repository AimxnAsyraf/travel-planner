import Router, { Route } from 'preact-router';
import type { LoadResult } from '../sync/store';
import { ms } from '../i18n/ms';
import { Overview } from './views/Overview';
import { Day } from './views/Day';
import { TaxiCard } from './views/TaxiCard';
import { Bookings } from './views/Bookings';
import { Emergency } from './views/Emergency';
import { Budget } from './views/Budget';
import { Lists } from './views/Lists';
import { Placeholder } from './views/Placeholder';

const NAV = [
  { href: '/', label: ms.nav.trip },
  { href: '/tempahan', label: ms.nav.bookings },
  { href: '/bajet', label: ms.nav.budget },
  { href: '/senarai', label: ms.nav.lists },
  { href: '/kecemasan', label: ms.nav.emergency },
];

export function App({ initial, url }: { initial: LoadResult; url?: string }) {
  const { trip, stale, cachedAt } = initial;
  return (
    <div class="app">
      {stale && (
        <div class="banner" role="status">
          {ms.offline.banner} {cachedAt ? new Date(cachedAt).toLocaleString('ms-MY', { timeZone: 'Asia/Shanghai' }) : '—'}
        </div>
      )}
      {trip ? (
        <Router url={url}>
          <Route path="/" component={() => <Overview trip={trip} />} />
          <Route path="/hari/:date" component={(p: { date: string }) => <Day trip={trip} date={p.date} />} />
          <Route path="/teksi/:date/:itemId" component={(p: { date: string; itemId: string }) => <TaxiCard trip={trip} date={p.date} itemId={p.itemId} />} />
          <Route path="/tempahan" component={() => <Bookings trip={trip} />} />
          <Route path="/bajet" component={() => <Budget trip={trip} />} />
          <Route path="/senarai" component={() => <Lists trip={trip} />} />
          <Route path="/kecemasan" component={() => <Emergency trip={trip} />} />
          <Route path="/edit" component={Placeholder} />
          <Route default component={Placeholder} />
        </Router>
      ) : (
        <div class="view empty">{ms.empty}</div>
      )}
      <nav class="bottom-nav" aria-label={ms.nav.label}>
        {NAV.map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
      </nav>
    </div>
  );
}
