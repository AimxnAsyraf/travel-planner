import { describe, it, expect, beforeEach } from 'vitest';
import { resolveRate, formatCny, formatMyr } from '../../src/money/fx';

const now = new Date('2027-01-05T00:00:00Z');
beforeEach(() => localStorage.clear());

describe('resolveRate', () => {
  it('live', async () => {
    const r = await resolveRate(async () => ({ rates: { MYR: 0.62 }, date: '2027-01-05' }), localStorage, now);
    expect(r).toEqual({ cnyToMyr: 0.62, date: '2027-01-05', source: 'live' });
    expect(JSON.parse(localStorage.getItem('fx')!)).toEqual({ cnyToMyr: 0.62, date: '2027-01-05' });
  });
  it('fetch throws with cache', async () => {
    localStorage.setItem('fx', JSON.stringify({ cnyToMyr: 0.6, date: '2027-01-01' }));
    const r = await resolveRate(async () => { throw new Error('offline'); }, localStorage, now);
    expect(r).toEqual({ cnyToMyr: 0.6, date: '2027-01-01', source: 'cache' });
  });
  it.each([
    [{ rates: { MYR: 'x' }, date: '2027-01-05' }],
    [{ rates: { MYR: 0 }, date: '2027-01-05' }],
    [{ rates: { MYR: NaN }, date: '2027-01-05' }],
    [{ rates: { MYR: 0.6 } }],
    [0], [null], [undefined],
  ])('garbage %j is a failure', async (g) => {
    localStorage.setItem('fx', JSON.stringify({ cnyToMyr: 0.6, date: '2027-01-01' }));
    const r = await resolveRate(async () => g, localStorage, now);
    expect(r?.source).toBe('cache');
    expect(JSON.parse(localStorage.getItem('fx')!).date).toBe('2027-01-01');
  });
  it('nothing', async () => {
    expect(await resolveRate(async () => { throw new Error('x'); }, localStorage, now)).toBeNull();
    expect(await resolveRate(async () => 0, localStorage, now)).toBeNull();
  });
  it('corrupt or invalid cache counts as none', async () => {
    localStorage.setItem('fx', '{not json');
    expect(await resolveRate(async () => { throw new Error('x'); }, localStorage, now)).toBeNull();
    localStorage.setItem('fx', JSON.stringify({ cnyToMyr: 'a', date: 1 }));
    expect(await resolveRate(async () => { throw new Error('x'); }, localStorage, now)).toBeNull();
  });
});

describe('format', () => {
  it('formatCny', () => {
    expect(formatCny(123456)).toBe('¥1,234.56');
    expect(formatCny(5)).toBe('¥0.05');
    expect(formatCny(-1200)).toBe('-¥12.00');
    expect(formatCny(0)).toBe('¥0.00');
  });
  it('formatMyr', () => {
    const rate = { cnyToMyr: 0.62, date: '2027-01-05', source: 'live' as const };
    expect(formatMyr(100000, rate)).toBe('RM 620.00');
    expect(formatMyr(-1200, rate)).toBe('-RM 7.44');
    expect(formatMyr(123456789, { ...rate, cnyToMyr: 0.5 })).toBe('RM 617,283.95');
  });
});
