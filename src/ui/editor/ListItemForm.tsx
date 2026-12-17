import { useState } from 'preact/hooks';
import type { ListItem } from '../../model/types';
import { ms } from '../../i18n/ms';
import { Field, Form, setOpt } from './fields';

const f = ms.editor.f;

export function ListItemForm({ value, onSave, onCancel }: { value: ListItem; onSave: (v: ListItem) => void; onCancel: () => void }) {
  const [v, setV] = useState(value);
  return (
    <Form onSave={() => onSave(v)} onCancel={onCancel}>
      <Field label={f.text} value={v.text} onInput={(x) => setV({ ...v, text: x })} />
      <Field label={f.group} value={v.group ?? ''} onInput={(x) => setV(setOpt(v, 'group', x))} />
    </Form>
  );
}
