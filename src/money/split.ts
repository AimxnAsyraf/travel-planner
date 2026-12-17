import type { Expense, Traveller, TravellerId } from '../model/types';

export interface Transfer { from: TravellerId; to: TravellerId; amountFen: number }

/** Fen balances: positive = is owed, negative = owes. Always sums to 0. */
export function balances(expenses: Expense[], travellers: Traveller[]): Record<TravellerId, number> {
  const n = travellers.length;
  const bal: Record<TravellerId, number> = {};
  for (const t of travellers) bal[t.id] = 0;
  for (const e of expenses) {
    const base = Math.floor(e.amountFen / n);
    const extra = e.amountFen - base * n;
    travellers.forEach((t, i) => {
      bal[t.id] -= base + (i < extra ? 1 : 0);
    });
    bal[e.paidBy] += e.amountFen;
  }
  return bal;
}

/** Greedy: largest debtor pays largest creditor until everyone is zero. */
export function settleUp(bal: Record<TravellerId, number>): Transfer[] {
  const rest = { ...bal };
  const out: Transfer[] = [];
  for (;;) {
    const ids = Object.keys(rest);
    const creditor = ids.reduce((m, id) => (rest[id] > rest[m] ? id : m), ids[0]);
    const debtor = ids.reduce((m, id) => (rest[id] < rest[m] ? id : m), ids[0]);
    if (!creditor || rest[creditor] <= 0 || rest[debtor] >= 0) return out;
    const amountFen = Math.min(rest[creditor], -rest[debtor]);
    out.push({ from: debtor, to: creditor, amountFen });
    rest[creditor] -= amountFen;
    rest[debtor] += amountFen;
  }
}
