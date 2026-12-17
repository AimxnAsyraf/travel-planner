import { useState } from 'preact/hooks';
import type { Booking, BookingKind } from '../../model/types';
import { ms } from '../../i18n/ms';
import { Field, Form, PlaceFields, Select, setOpt } from './fields';

const f = ms.editor.f;
const KINDS = Object.entries(ms.bookings.kinds) as [BookingKind, string][];

export function BookingForm({ value, onSave, onCancel }: { value: Booking; onSave: (v: Booking) => void; onCancel: () => void }) {
  const [v, setV] = useState(value);
  return (
    <Form onSave={() => onSave(v)} onCancel={onCancel}>
      <Select label={f.kind} value={v.kind} options={KINDS} onChange={(x) => setV({ ...v, kind: x as BookingKind })} />
      <Field label={f.title} value={v.title} onInput={(x) => setV({ ...v, title: x })} />
      <Field label={f.ref} value={v.ref ?? ''} onInput={(x) => setV(setOpt(v, 'ref', x))} />
      <Field label={f.at} type="datetime-local" value={v.at ?? ''} onInput={(x) => setV(setOpt(v, 'at', x))} />
      <Field label={f.url} type="url" value={v.url ?? ''} onInput={(x) => setV(setOpt(v, 'url', x))} />
      <Field label={f.notes} multiline value={v.notes ?? ''} onInput={(x) => setV(setOpt(v, 'notes', x))} />
      <PlaceFields value={v.place} onChange={(p) => { const { place: _p, ...rest } = v; setV(p ? { ...rest, place: p } : rest); }} />
    </Form>
  );
}
