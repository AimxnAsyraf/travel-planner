import { useEffect, useState } from 'preact/hooks';
import type { Trip } from '../../model/types';
import { balances, settleUp } from '../../money/split';
import { formatCny, formatMyr, resolveRate, type Rate } from '../../money/fx';
import { EditLink } from '../EditLink';
import { fill, ms } from '../../i18n/ms';

interface Props {
  trip: Trip;
  fetchLive?: () => Promise<unknown>;
  storage?: Storage;
  now?: Date;
  path?: string;
}

const defaultFetch = (): Promise<unknown> =>
  fetch('/api/fx', { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));

export function Budget({ trip, fetchLive = defaultFetch, storage = localStorage, now = new Date() }: Props) {
  const [rate, setRate] = useState<Rate | null>(null);
  useEffect(() => {
    let live = true;
    resolveRate(fetchLive, storage, now).then((r) => { if (live) setRate(r); });
    return () => { live = false; };
  }, []);

  const name = (id: string) => trip.travellers.find((t) => t.id === id)?.name ?? id;
  const money = (fen: number) => formatCny(fen) + (rate ? ` (${formatMyr(fen, rate)})` : '');
  const total = trip.expenses.reduce((s, e) => s + e.amountFen, 0);
  const bal = balances(trip.expenses, trip.travellers);
  const transfers = settleUp(bal);
  const newest = trip.expenses
    .map((e, i) => ({ e, i }))
    .sort((a, b) => (a.e.date === b.e.date ? b.i - a.i : a.e.date < b.e.date ? 1 : -1))
    .map((x) => x.e);

  return (
    <div>
      <header class="page-head has-edit"><EditLink scope="bajet" /><h1 class="page-title">{ms.budget.title}</h1></header>
      <div class="view">
        {trip.expenses.length === 0 && <div class="empty">{ms.budget.empty}</div>}
        <section>
          <h2 class="stop-head">{ms.budget.total}</h2>
          <strong class="budget-total">{money(total)}</strong>
          {rate && (
            <div class="budget-rate">
              {rate.source === 'live' ? ms.budget.live : fill(ms.budget.cache, { date: rate.date })}
              {` · ¥1 = RM ${rate.cnyToMyr.toFixed(4)}`}
            </div>
          )}
        </section>
        <section class="card-grid">
          <h2 class="stop-head">{ms.budget.balances}</h2>
          {trip.travellers.map((t) => (
            <div class="item" key={t.id}>
              {`${t.name}: ${bal[t.id] >= 0 ? ms.budget.owed : ms.budget.owes} ${money(Math.abs(bal[t.id]))}`}
            </div>
          ))}
        </section>
        {transfers.length > 0 && (
          <section class="card-grid">
            <h2 class="stop-head">{ms.budget.settle}</h2>
            {transfers.map((t) => (
              <div class="item" key={`${t.from}-${t.to}`}>
                {`${name(t.from)} ${ms.budget.pays} ${name(t.to)} ${money(t.amountFen)}`}
              </div>
            ))}
          </section>
        )}
        {newest.length > 0 && (
          <section class="card-grid">
            <h2 class="stop-head">{ms.budget.expenses}</h2>
            {newest.map((e) => (
              <article class="item expense" key={e.id}>
                <div>{e.date}</div>
                <strong>{e.title}</strong>
                <div>{`${name(e.paidBy)} · ${money(e.amountFen)}`}</div>
              </article>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
