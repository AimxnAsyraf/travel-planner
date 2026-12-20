import type { Trip } from './types';

export type ValidationResult = { ok: true; trip: Trip } | { ok: false; errors: string[] };

const TIME_RE = /^\d{2}:\d{2}$/;
const ITEM_KINDS = ['aktiviti', 'makan', 'pengangkutan', 'penginapan'];
const BOOKING_KINDS = ['penerbangan', 'hotel', 'kereta-api', 'tiket', 'lain'];
const GUIDE_KINDS = ['masjid', 'halal', 'tempat', 'luar'];

type Rec = Record<string, unknown>;
const isRec = (x: unknown): x is Rec => typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string' && x.length > 0;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
/** "YYYY-MM-DD" that is a real calendar date (rejects 2027-02-30, 2027-13-01). */
export const isIsoDate = (x: unknown): x is string =>
  typeof x === 'string' && DATE_RE.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`)) &&
  new Date(`${x}T00:00:00Z`).toISOString().slice(0, 10) === x;

const URL_RE = /^https?:\/\//i;
// Amap (GCJ-02) coordinates for mainland China, with a margin.
const LNG_RANGE = [73, 135] as const;
const LAT_RANGE = [18, 54] as const;

function checkPlace(p: unknown, path: string, err: (m: string) => void): void {
  if (!isRec(p)) return err(`${path}: must be an object`);
  if (!isStr(p.name)) err(`${path}.name: must be a non-empty string`);
  if (typeof p.city !== 'string') err(`${path}.city: must be a string`);
  for (const k of ['nameZh', 'addressZh', 'cityZh'] as const) {
    if (p[k] !== undefined && typeof p[k] !== 'string') err(`${path}.${k}: must be a string`);
  }
  const hasLng = p.lng !== undefined;
  const hasLat = p.lat !== undefined;
  if (hasLng !== hasLat) return err(`${path}: give both lng and lat, or neither`);
  if (!hasLng) return;
  const coord = (k: 'lng' | 'lat', [lo, hi]: readonly [number, number]) => {
    const v = p[k];
    if (typeof v !== 'number' || !Number.isFinite(v)) err(`${path}.${k}: must be a finite number`);
    else if (v < lo || v > hi) err(`${path}.${k}: must be between ${lo} and ${hi} (China, Amap GCJ-02)`);
  };
  coord('lng', LNG_RANGE);
  coord('lat', LAT_RANGE);
}

/** Report every entry whose key repeats an earlier one. */
function checkUnique(entries: [unknown, string][], what: string, err: (m: string) => void): void {
  const seen = new Set<unknown>();
  for (const [k, path] of entries) {
    if (typeof k !== 'string' || k === '') continue;
    if (seen.has(k)) err(`${path}: duplicate ${what} "${k}"`);
    seen.add(k);
  }
}

export function validateTrip(x: unknown): ValidationResult {
  const errors: string[] = [];
  const err = (m: string) => errors.push(m);

  if (!isRec(x)) return { ok: false, errors: ['trip: must be an object'] };

  if (typeof x.version !== 'number') err('version: must be a number');
  if (!isStr(x.publishedAt)) err('publishedAt: must be a non-empty string');
  if (!isStr(x.title)) err('title: must be a non-empty string');

  const arr = (key: string): Rec[] => {
    const v = x[key];
    if (!Array.isArray(v)) {
      err(`${key}: must be an array`);
      return [];
    }
    return v.map((e, i) => {
      if (isRec(e)) return e;
      err(`${key}[${i}]: must be an object`);
      return {};
    });
  };

  const travellers = arr('travellers');
  const stops = arr('stops');
  const days = arr('days');
  const bookings = arr('bookings');
  const expenses = arr('expenses');
  const checklist = arr('checklist');
  const packing = arr('packing');

  if (Array.isArray(x.travellers) && travellers.length !== 5) {
    err(`travellers: must contain exactly 5 travellers, got ${travellers.length}`);
  }
  travellers.forEach((t, i) => {
    if (!isStr(t.id)) err(`travellers[${i}].id: must be a non-empty string`);
    if (!isStr(t.name)) err(`travellers[${i}].name: must be a non-empty string`);
  });
  const travellerIds = new Set(travellers.map((t) => t.id));

  stops.forEach((s, i) => {
    if (!isStr(s.id)) err(`stops[${i}].id: must be a non-empty string`);
    if (!isStr(s.city)) err(`stops[${i}].city: must be a non-empty string`);
    if (!isIsoDate(s.from)) err(`stops[${i}].from: must be a date YYYY-MM-DD`);
    if (!isIsoDate(s.to)) err(`stops[${i}].to: must be a date YYYY-MM-DD`);
    if (isIsoDate(s.from) && isIsoDate(s.to) && s.from > s.to) err(`stops[${i}]: from must not be after to`);
  });
  const stopIds = new Set(stops.map((s) => s.id));

  bookings.forEach((b, i) => {
    if (!isStr(b.id)) err(`bookings[${i}].id: must be a non-empty string`);
    if (!isStr(b.title)) err(`bookings[${i}].title: must be a non-empty string`);
    if (!BOOKING_KINDS.includes(b.kind as string)) err(`bookings[${i}].kind: must be one of ${BOOKING_KINDS.join(', ')}`);
    if (b.url !== undefined && !(typeof b.url === 'string' && URL_RE.test(b.url))) {
      err(`bookings[${i}].url: must start with http:// or https://`);
    }
    if (b.place !== undefined) checkPlace(b.place, `bookings[${i}].place`, err);
  });
  const bookingIds = new Set(bookings.map((b) => b.id));

  const itemKeys: [unknown, string][] = [];
  days.forEach((d, i) => {
    if (!isIsoDate(d.date)) err(`days[${i}].date: must be a date YYYY-MM-DD`);
    if (!stopIds.has(d.stopId)) err(`days[${i}].stopId: no matching stop for "${String(d.stopId)}"`);
    if (!Array.isArray(d.items)) {
      err(`days[${i}].items: must be an array`);
      return;
    }
    d.items.forEach((it: unknown, j: number) => {
      const p = `days[${i}].items[${j}]`;
      if (!isRec(it)) return err(`${p}: must be an object`);
      if (!isStr(it.id)) err(`${p}.id: must be a non-empty string`);
      if (!isStr(it.title)) err(`${p}.title: must be a non-empty string`);
      if (!ITEM_KINDS.includes(it.kind as string)) err(`${p}.kind: must be one of ${ITEM_KINDS.join(', ')}`);
      for (const f of ['time', 'endTime'] as const) {
        if (it[f] !== undefined && !(typeof it[f] === 'string' && TIME_RE.test(it[f] as string))) {
          err(`${p}.${f}: must match HH:MM`);
        }
      }
      if (it.bookingId !== undefined && !bookingIds.has(it.bookingId)) {
        err(`${p}.bookingId: no matching booking for "${String(it.bookingId)}"`);
      }
      if (it.place !== undefined) checkPlace(it.place, `${p}.place`, err);
      itemKeys.push([it.id, `${p}.id`]);
    });
  });

  expenses.forEach((e, i) => {
    if (!isStr(e.id)) err(`expenses[${i}].id: must be a non-empty string`);
    if (!isIsoDate(e.date)) err(`expenses[${i}].date: must be a date YYYY-MM-DD`);
    if (!isStr(e.title)) err(`expenses[${i}].title: must be a non-empty string`);
    if (!Number.isInteger(e.amountFen)) err(`expenses[${i}].amountFen: must be an integer (fen)`);
    if (!travellerIds.has(e.paidBy)) err(`expenses[${i}].paidBy: "${String(e.paidBy)}" is not a traveller`);
  });

  [['checklist', checklist], ['packing', packing]].forEach(([name, list]) => {
    (list as Rec[]).forEach((l, i) => {
      if (!isStr(l.id)) err(`${name}[${i}].id: must be a non-empty string`);
      if (!isStr(l.text)) err(`${name}[${i}].text: must be a non-empty string`);
    });
  });

  // guide is optional: older trips have none and fall back to the built-in guide.
  let guide: Rec[] = [];
  if (x.guide !== undefined) {
    guide = arr('guide');
    guide.forEach((g, i) => {
      const p = `guide[${i}]`;
      if (!isStr(g.id)) err(`${p}.id: must be a non-empty string`);
      if (!GUIDE_KINDS.includes(g.kind as string)) err(`${p}.kind: must be one of ${GUIDE_KINDS.join(', ')}`);
      checkPlace(g.place, `${p}.place`, err);
      if (g.note !== undefined && typeof g.note !== 'string') err(`${p}.note: must be a string`);
      if (g.source !== undefined) {
        const s = g.source;
        if (!isRec(s)) err(`${p}.source: must be an object`);
        else {
          if (!isStr(s.label)) err(`${p}.source.label: must be a non-empty string`);
          if (typeof s.url !== 'string' || !URL_RE.test(s.url)) err(`${p}.source.url: must start with http:// or https://`);
          if (s.date !== undefined && typeof s.date !== 'string') err(`${p}.source.date: must be a string`);
        }
      }
    });
  }

  const ids = (name: string, list: Rec[]) => checkUnique(list.map((r, i) => [r.id, `${name}[${i}].id`]), 'id', err);
  ids('travellers', travellers);
  ids('stops', stops);
  ids('bookings', bookings);
  checkUnique(itemKeys, 'id', err);
  ids('expenses', expenses);
  ids('checklist', checklist);
  ids('packing', packing);
  ids('guide', guide);
  checkUnique(days.map((d, i) => [d.date, `days[${i}].date`]), 'date', err);

  return errors.length ? { ok: false, errors } : { ok: true, trip: x as unknown as Trip };
}
