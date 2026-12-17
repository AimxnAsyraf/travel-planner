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

describe('validateTrip dates (C1)', () => {
  const bad = ['10/1/2027', '2027-01-5', '2027-02-30', '2027-13-01', '2027-1-05', '2027-01-05T00:00', ''];
  for (const v of bad) {
    it(`rejects stop.from "${v}"`, () => {
      const t = clone();
      t.stops[0].from = v;
      expect(errorsOf(t).join('\n')).toContain('stops[0].from');
    });
  }
  it('rejects a bad stop.to', () => {
    const t = clone();
    t.stops[1].to = '2027-01-5';
    expect(errorsOf(t).join('\n')).toContain('stops[1].to');
  });
  it('rejects a bad day.date', () => {
    const t = clone();
    t.days[1].date = '10/1/2027';
    expect(errorsOf(t).join('\n')).toContain('days[1].date');
  });
  it('rejects a bad expense.date', () => {
    const t = clone();
    t.expenses[0].date = '2027-02-29';
    expect(errorsOf(t).join('\n')).toContain('expenses[0].date');
  });
  it('rejects a stop whose from is after its to', () => {
    const t = clone();
    t.stops[0].from = '2027-01-13';
    t.stops[0].to = '2027-01-12';
    expect(errorsOf(t).join('\n')).toContain('stops[0]: from must not be after to');
  });
  it('accepts a one-day stop and a leap day', () => {
    const t = clone();
    t.stops[0].from = '2028-02-29';
    t.stops[0].to = '2028-02-29';
    expect(validateTrip(t).ok).toBe(true);
  });
});

describe('validateTrip places (I1)', () => {
  const itemPlace = (t: any) => t.days[0].items[0].place;
  it('rejects null coordinates', () => {
    const t = clone();
    itemPlace(t).lng = null;
    itemPlace(t).lat = null;
    const msg = errorsOf(t).join('\n');
    expect(msg).toContain('days[0].items[0].place.lng');
    expect(msg).toContain('days[0].items[0].place.lat');
  });
  it('rejects a place given as a plain string', () => {
    const t = clone();
    t.days[0].items[0].place = 'Chengdu Hotel';
    expect(errorsOf(t).join('\n')).toContain('days[0].items[0].place: must be an object');
  });
  it('rejects an empty or missing name and a non-string city', () => {
    const t = clone();
    itemPlace(t).name = '';
    itemPlace(t).city = 5;
    const msg = errorsOf(t).join('\n');
    expect(msg).toContain('place.name');
    expect(msg).toContain('place.city');
  });
  it('rejects non-string optional Chinese fields', () => {
    const t = clone();
    itemPlace(t).nameZh = 1;
    itemPlace(t).addressZh = null;
    itemPlace(t).cityZh = {};
    const msg = errorsOf(t).join('\n');
    for (const k of ['nameZh', 'addressZh', 'cityZh']) expect(msg).toContain(`place.${k}`);
  });
  it('allows empty optional Chinese strings', () => {
    const t = clone();
    itemPlace(t).nameZh = '';
    expect(validateTrip(t).ok).toBe(true);
  });
  it('requires both coordinates or neither', () => {
    const t = clone();
    delete itemPlace(t).lat;
    expect(errorsOf(t).join('\n')).toContain('both lng and lat');
  });
  it('rejects non-finite and out-of-China coordinates', () => {
    for (const [lng, lat] of [[NaN, 30], [104, Infinity], [-122.4, 37.8], [104, 60], [72.9, 30], [104, 17.9], ['104', '30']]) {
      const t = clone();
      itemPlace(t).lng = lng;
      itemPlace(t).lat = lat;
      expect(validateTrip(t).ok, `${lng},${lat}`).toBe(false);
    }
  });
  it('validates booking places too', () => {
    const t = clone();
    t.bookings[0].place = { name: 'Hotel', city: 'Chengdu', lng: null, lat: 30 };
    expect(errorsOf(t).join('\n')).toContain('bookings[0].place.lng');
  });
});

describe('validateTrip unique keys (I2)', () => {
  const cases: [string, (t: any) => void, string][] = [
    ['travellers', (t) => { t.travellers[1].id = 't1'; }, 'travellers[1].id: duplicate'],
    ['stops', (t) => { t.stops[1].id = 's1'; }, 'stops[1].id: duplicate'],
    ['bookings', (t) => { t.bookings.push({ ...t.bookings[0] }); }, 'bookings[1].id: duplicate'],
    ['items across days', (t) => { t.days[2].items[0].id = 'i1'; }, 'days[2].items[0].id: duplicate'],
    ['expenses', (t) => { t.expenses[1].id = 'x1'; }, 'expenses[1].id: duplicate'],
    ['checklist', (t) => { t.checklist.push({ id: 'c1', text: 'X' }); }, 'checklist[1].id: duplicate'],
    ['packing', (t) => { t.packing.push({ id: 'p1', text: 'X' }); }, 'packing[1].id: duplicate'],
    ['emergency', (t) => { t.emergency.push({ ...t.emergency[0] }); }, 'emergency[1].id: duplicate'],
    ['day dates', (t) => { t.days[1].date = '2027-01-10'; }, 'days[1].date: duplicate'],
  ];
  for (const [name, mutate, expected] of cases) {
    it(`rejects duplicate ${name}`, () => {
      const t = clone();
      mutate(t);
      expect(errorsOf(t).join('\n')).toContain(expected);
    });
  }
});

describe('validateTrip booking url (m1)', () => {
  it('rejects javascript: and other non-http urls', () => {
    for (const url of ['javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'ftp://x', 'example.com', '', 5]) {
      const t = clone();
      t.bookings[0].url = url;
      expect(errorsOf(t).join('\n')).toContain('bookings[0].url');
    }
  });
  it('accepts http and https urls', () => {
    for (const url of ['http://example.com', 'https://example.com/a?b=1', 'HTTPS://EXAMPLE.COM']) {
      const t = clone();
      t.bookings[0].url = url;
      expect(validateTrip(t).ok).toBe(true);
    }
  });
});
