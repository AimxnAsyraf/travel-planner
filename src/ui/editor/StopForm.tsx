import { useState } from 'preact/hooks';
import type { Stop } from '../../model/types';
import { ms } from '../../i18n/ms';
import { Field, Form, setOpt } from './fields';

const f = ms.editor.f;

export function StopForm({ value, onSave, onCancel }: { value: Stop; onSave: (v: Stop) => void; onCancel: () => void }) {
  const [v, setV] = useState(value);
  return (
    <Form onSave={() => onSave(v)} onCancel={onCancel}>
      <Field label={f.city} value={v.city} onInput={(x) => setV({ ...v, city: x })} />
      <Field label={f.cityZh} value={v.cityZh ?? ''} onInput={(x) => setV(setOpt(v, 'cityZh', x))} />
      <Field label={f.from} type="date" value={v.from} onInput={(x) => setV({ ...v, from: x })} />
      <Field label={f.to} type="date" value={v.to} onInput={(x) => setV({ ...v, to: x })} />
    </Form>
  );
}
