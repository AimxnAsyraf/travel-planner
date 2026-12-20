import { useState } from 'preact/hooks';
import type { GuideEntry, GuideKind, GuideSource } from '../../model/types';
import { ms } from '../../i18n/ms';
import { Field, Form, PlaceFields, Select, setOpt } from './fields';

const f = ms.editor.f;
const KINDS = Object.entries(ms.guide.kinds) as [GuideKind, string][];
const URL_RE = /^https?:\/\//i;

export function GuideForm({ value, onSave, onCancel }: { value: GuideEntry; onSave: (v: GuideEntry) => void; onCancel: () => void }) {
  const [v, setV] = useState(value);
  const [src, setSrc] = useState({ label: value.source?.label ?? '', url: value.source?.url ?? '', date: value.source?.date ?? '' });
  const [error, setError] = useState<string>();

  const save = () => {
    if (!v.place.name.trim()) return setError(ms.editor.needName);
    const url = src.url.trim();
    if (url && !URL_RE.test(url)) return setError(ms.editor.badUrl);
    const { source: _s, ...rest } = v;
    if (!url) return onSave(rest);
    const source: GuideSource = { label: src.label.trim() || url, url };
    if (src.date.trim()) source.date = src.date.trim();
    onSave({ ...rest, source });
  };

  return (
    <Form onSave={save} onCancel={onCancel} error={error}>
      <Select label={f.kind} value={v.kind} options={KINDS} onChange={(x) => setV({ ...v, kind: x as GuideKind })} />
      <PlaceFields value={v.place} onChange={(p) => setV({ ...v, place: p ?? { name: '', city: '' } })} />
      <Field label={f.notes} multiline value={v.note ?? ''} onInput={(x) => setV(setOpt(v, 'note', x))} />
      <Field label={f.sourceLabel} value={src.label} onInput={(x) => setSrc({ ...src, label: x })} />
      <Field label={f.url} type="url" value={src.url} onInput={(x) => setSrc({ ...src, url: x })} />
      <Field label={f.sourceDate} value={src.date} onInput={(x) => setSrc({ ...src, date: x })} />
    </Form>
  );
}
