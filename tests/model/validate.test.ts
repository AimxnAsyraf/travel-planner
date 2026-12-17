import { describe, it, expect } from 'vitest';
import { validateTrip } from '../../src/model/validate';
import { sampleTrip } from '../../src/model/sample';

const clone = () => structuredClone(sampleTrip) as any;

function errorsOf(x: unknown): string[] {
  const r = validateTrip(x);
  if (r.ok) throw new Error('expected validation failure');
  return r.errors;
}

describe('validateTrip', () => {
  it('accepts sampleTrip', () => {
    const r = validateTrip(sampleTrip);
    expect(r.ok).toBe(true);
  });

  it('rejects travellers.length !== 5', () => {
    const t = clone();
    t.travellers.pop();
    expect(errorsOf(t).join('\n')).toContain('travellers');
  });

  it('rejects non-integer amountFen', () => {
    const t = clone();
    t.expenses[0].amountFen = 100.5;
    expect(errorsOf(t).join('\n')).toContain('amountFen');
  });

  it('rejects paidBy not in travellers', () => {
    const t = clone();
    t.expenses[0].paidBy = 'nobody';
    expect(errorsOf(t).join('\n')).toContain('paidBy');
  });

  it("rejects emergency kind 'personal'", () => {
    const t = clone();
    t.emergency.push({ id: 'e9', kind: 'personal', label: 'Ali', phone: '+60123' });
    expect(errorsOf(t).join('\n')).toContain('personal');
  });

  it('rejects day.stopId with no matching stop', () => {
    const t = clone();
    t.days[0].stopId = 'missing';
    expect(errorsOf(t).join('\n')).toContain('stopId');
  });

  it('rejects item.bookingId with no matching booking', () => {
    const t = clone();
    t.days[0].items[0].bookingId = 'missing';
    expect(errorsOf(t).join('\n')).toContain('bookingId');
  });

  it('rejects time not matching /^\\d{2}:\\d{2}$/', () => {
    const t = clone();
    t.days[0].items[0].time = '9am';
    expect(errorsOf(t).join('\n')).toContain('time');
  });

  it('collects all errors instead of stopping at the first', () => {
    const t = clone();
    t.travellers.pop();
    t.expenses[0].amountFen = 1.5;
    expect(errorsOf(t).length).toBeGreaterThanOrEqual(2);
  });

  it('rejects non-object input', () => {
    expect(errorsOf(null).length).toBeGreaterThan(0);
  });
});
