import { useState } from 'preact/hooks';
import type { Booking, Item, ItemKind } from '../../model/types';
import { ms } from '../../i18n/ms';
import { Field, Form, PlaceFields, Select, setOpt } from './fields';

const f = ms.editor.f;
const KINDS = Object.entries(ms.editor.itemKinds) as [ItemKind, string][];

export function ItemForm({ value, bookings, onSave, onCancel }: { value: Item; bookings: Booking[]; onSave: (v: Item) => void; onCancel: () => void }) {
  const [v, setV] = useState(value);
  return (
    <Form onSave={() => onSave(v)} onCancel={onCancel}>
      <Field label={f.time} type="time" value={v.time ?? ''} onInput={(x) => setV(setOpt(v, 'time', x))} />
      <Field label={f.endTime} type="time" value={v.endTime ?? ''} onInput={(x) => setV(setOpt(v, 'endTime', x))} />
      <Select label={f.kind} value={v.kind} options={KINDS} onChange={(x) => setV({ ...v, kind: x as ItemKind })} />
      <Field label={f.title} value={v.title} onInput={(x) => setV({ ...v, title: x })} />
      <Field label={f.notes} multiline value={v.notes ?? ''} onInput={(x) => setV(setOpt(v, 'notes', x))} />
      <Select label={f.booking} optional value={v.bookingId ?? ''} options={bookings.map((b) => [b.id, b.title])} onChange={(x) => setV(setOpt(v, 'bookingId', x))} />
      <PlaceFields value={v.place} onChange={(p) => { const { place: _p, ...rest } = v; setV(p ? { ...rest, place: p } : rest); }} />
    </Form>
  );
}
