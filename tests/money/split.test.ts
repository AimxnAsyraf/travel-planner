import { describe, it, expect } from 'vitest';
import { balances, settleUp } from '../../src/money/split';
import type { Expense, Traveller } from '../../src/model/types';

const trav: Traveller[] = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id.toUpperCase() }));
const exp = (paidBy: string, amountFen: number, id = 'x'): Expense => ({ id, date: '2027-01-05', title: 't', amountFen, paidBy });
const sum = (r: Record<string, number>) => Object.values(r).reduce((s, n) => s + n, 0);

describe('balances', () => {
  it('even split', () => {
    expect(balances([exp('a', 50000)], trav)).toEqual({ a: 40000, b: -10000, c: -10000, d: -10000, e: -10000 });
  });
  it('indivisible split gives extra fen to index 0', () => {
    const b = balances([exp('a', 10001)], trav);
    // shares 2001,2000,2000,2000,2000; A paid 10001
    expect(b).toEqual({ a: 8000, b: -2000, c: -2000, d: -2000, e: -2000 });
    expect(sum(b)).toBe(0);
  });
  it('extra fen goes to index 0 even when someone else paid', () => {
    const b = balances([exp('c', 10001)], trav);
    expect(b.a).toBe(-2001);
    expect(b.c).toBe(10001 - 2000);
    expect(sum(b)).toBe(0);
  });
  it('empty expenses give zeros', () => {
    expect(balances([], trav)).toEqual({ a: 0, b: 0, c: 0, d: 0, e: 0 });
  });
});

describe('settleUp', () => {
  it('zeroes everyone with at most 4 transfers', () => {
    const b = balances([exp('a', 10001), exp('b', 7777), exp('c', 123), exp('a', 99999)], trav);
    const transfers = settleUp(b);
    expect(transfers.length).toBeLessThanOrEqual(4);
    const after = { ...b };
    for (const t of transfers) {
      expect(t.amountFen).toBeGreaterThan(0);
      after[t.from] += t.amountFen;
      after[t.to] -= t.amountFen;
    }
    expect(Object.values(after).every((n) => n === 0)).toBe(true);
  });
  it('no transfers when settled', () => {
    expect(settleUp({ a: 0, b: 0 })).toEqual([]);
  });
});
