import type { Trip } from './types';

export type ValidationResult = { ok: true; trip: Trip } | { ok: false; errors: string[] };

const TIME_RE = /^\d{2}:\d{2}$/;
const ITEM_KINDS = ['aktiviti', 'makan', 'pengangkutan', 'penginapan'];
const BOOKING_KINDS = ['penerbangan', 'hotel', 'kereta-api', 'tiket', 'lain'];
const EMERGENCY_KINDS = ['hotel', 'kedutaan', 'perkhidmatan'];

type Rec = Record<string, unknown>;
const isRec = (x: unknown): x is Rec => typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string' && x.length > 0;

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
  const emergency = arr('emergency');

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
    if (!isStr(s.from)) err(`stops[${i}].from: must be a non-empty string`);
    if (!isStr(s.to)) err(`stops[${i}].to: must be a non-empty string`);
  });
  const stopIds = new Set(stops.map((s) => s.id));

  bookings.forEach((b, i) => {
    if (!isStr(b.id)) err(`bookings[${i}].id: must be a non-empty string`);
    if (!isStr(b.title)) err(`bookings[${i}].title: must be a non-empty string`);
    if (!BOOKING_KINDS.includes(b.kind as string)) err(`bookings[${i}].kind: must be one of ${BOOKING_KINDS.join(', ')}`);
  });
  const bookingIds = new Set(bookings.map((b) => b.id));

  days.forEach((d, i) => {
    if (!isStr(d.date)) err(`days[${i}].date: must be a non-empty string`);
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
    });
  });

  expenses.forEach((e, i) => {
    if (!isStr(e.id)) err(`expenses[${i}].id: must be a non-empty string`);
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

  emergency.forEach((c, i) => {
    if (c.kind === 'personal') {
      err(`emergency[${i}].kind: "personal" contacts are not allowed in trip data`);
    } else if (!EMERGENCY_KINDS.includes(c.kind as string)) {
      err(`emergency[${i}].kind: must be one of ${EMERGENCY_KINDS.join(', ')}`);
    }
    if (!isStr(c.id)) err(`emergency[${i}].id: must be a non-empty string`);
    if (!isStr(c.label)) err(`emergency[${i}].label: must be a non-empty string`);
    if (!isStr(c.phone)) err(`emergency[${i}].phone: must be a non-empty string`);
  });

  return errors.length ? { ok: false, errors } : { ok: true, trip: x as unknown as Trip };
}
