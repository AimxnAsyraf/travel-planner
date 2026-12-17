import { render, screen, cleanup, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { Budget } from '../../src/ui/views/Budget';
import { sampleTrip } from '../../src/model/sample';
import { settleUp, balances } from '../../src/money/split';
import { formatCny, formatMyr } from '../../src/money/fx';
import { ms } from '../../src/i18n/ms';
import type { Trip } from '../../src/model/types';

afterEach(cleanup);

const live = () => Promise.resolve({ rates: { MYR: 0.6229 }, date: '2027-01-10' });
const fail = () => Promise.reject(new Error('x'));
const store = (v?: unknown): Storage => {
  const m = new Map<string, string>();
  if (v) m.set('fx', JSON.stringify(v));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, s) => { m.set(k, s); }, removeItem: (k) => { m.delete(k); }, clear: () => m.clear(), key: () => null, length: 0 } as Storage;
};
const trip = (): Trip => structuredClone(sampleTrip);
const now = new Date('2027-01-10T00:00:00Z');

describe('Budget', () => {
  it('shows CNY immediately, then MYR and live label', async () => {
    render(<Budget trip={trip()} fetchLive={live} storage={store()} now={now} />);
    expect(screen.getAllByText(/¥350\.01/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain('RM');
    expect(await screen.findByText(new RegExp(ms.budget.live))).toBeTruthy();
    expect(screen.getByText(/¥1 = RM 0\.6229/)).toBeTruthy();
    expect(screen.getByText(`${formatCny(35001)} (${formatMyr(35001, { cnyToMyr: 0.6229, date: '', source: 'live' })})`)).toBeTruthy();
  });

  it('shows CNY before a never-resolving rate arrives', () => {
    render(<Budget trip={trip()} fetchLive={() => new Promise(() => {})} storage={store()} now={now} />);
    expect(screen.getByText('¥350.01')).toBeTruthy();
    expect(document.body.textContent).not.toContain('RM');
  });

  it('uses cache label with date when live fails', async () => {
    render(<Budget trip={trip()} fetchLive={fail} storage={store({ cnyToMyr: 0.6, date: '2027-01-05' })} now={now} />);
    expect(await screen.findByText(/Kadar tersimpan \(2027-01-05\)/)).toBeTruthy();
  });

  it('shows no RM anywhere when no rate exists', async () => {
    const { container } = render(<Budget trip={trip()} fetchLive={fail} storage={store()} now={now} />);
    await waitFor(() => expect(screen.getByText('¥350.01')).toBeTruthy());
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByText(/RM/)).toBeNull();
    expect(container.textContent).not.toContain('RM');
  });

  it('renders balances and exact settle-up rows', async () => {
    const t = trip();
    const [tr] = settleUp(balances(t.expenses, t.travellers));
    const n = (id: string) => t.travellers.find((x) => x.id === id)!.name;
    const rate = { cnyToMyr: 0.6229, date: '', source: 'live' as const };
    render(<Budget trip={t} fetchLive={live} storage={store()} now={now} />);
    expect(await screen.findByText(`${n(tr.from)} bayar ${n(tr.to)} ${formatCny(tr.amountFen)} (${formatMyr(tr.amountFen, rate)})`)).toBeTruthy();
    expect(screen.getAllByText(new RegExp(ms.budget.owed)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(new RegExp(ms.budget.owes)).length).toBeGreaterThan(0);
  });

  it('drops the RM part of settle-up without a rate', async () => {
    const t = trip();
    const [tr] = settleUp(balances(t.expenses, t.travellers));
    const n = (id: string) => t.travellers.find((x) => x.id === id)!.name;
    render(<Budget trip={t} fetchLive={fail} storage={store()} now={now} />);
    expect(screen.getByText(`${n(tr.from)} bayar ${n(tr.to)} ${formatCny(tr.amountFen)}`)).toBeTruthy();
  });

  it('lists expenses newest first, same date reversed', () => {
    const t = trip();
    t.expenses = [
      { id: 'a', date: '2027-01-10', title: 'A', amountFen: 100, paidBy: 't1' },
      { id: 'b', date: '2027-01-12', title: 'B', amountFen: 100, paidBy: 't1' },
      { id: 'c', date: '2027-01-10', title: 'C', amountFen: 100, paidBy: 't1' },
    ];
    render(<Budget trip={t} fetchLive={fail} storage={store()} now={now} />);
    const titles = Array.from(document.querySelectorAll('article strong')).map((e) => e.textContent);
    expect(titles).toEqual(['B', 'C', 'A']);
  });

  it('shows empty state', () => {
    const t = trip(); t.expenses = [];
    render(<Budget trip={t} fetchLive={fail} storage={store()} now={now} />);
    expect(screen.getByText(ms.budget.empty)).toBeTruthy();
  });
});
