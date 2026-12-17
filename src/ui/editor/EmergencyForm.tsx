import { useState } from 'preact/hooks';
import type { EmergencyContact, EmergencyKind } from '../../model/types';
import { ms } from '../../i18n/ms';
import { Field, Form, Select, setOpt } from './fields';

const f = ms.editor.f;
const KINDS = Object.entries(ms.emergency.kinds) as [EmergencyKind, string][];

export function EmergencyForm({ value, onSave, onCancel }: { value: EmergencyContact; onSave: (v: EmergencyContact) => void; onCancel: () => void }) {
  const [v, setV] = useState(value);
  return (
    <Form onSave={() => onSave(v)} onCancel={onCancel}>
      <Select label={f.kind} value={v.kind} options={KINDS} onChange={(x) => setV({ ...v, kind: x as EmergencyKind })} />
      <Field label={f.label} value={v.label} onInput={(x) => setV({ ...v, label: x })} />
      <Field label={f.phone} type="tel" value={v.phone} onInput={(x) => setV({ ...v, phone: x })} />
      <Field label={f.address} value={v.address ?? ''} onInput={(x) => setV(setOpt(v, 'address', x))} />
    </Form>
  );
}
