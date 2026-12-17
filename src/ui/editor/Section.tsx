import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { ms } from '../../i18n/ms';

const e = ms.editor;

interface Props<T> {
  title: string;
  items: T[];
  label: (t: T) => string;
  blank: () => T;
  form: (value: T, save: (v: T) => void, cancel: () => void) => ComponentChildren;
  onChange: (items: T[]) => void;
  detail?: (item: T, set: (v: T) => void) => ComponentChildren;
}

/** List rows with Ubah / Padam and a Tambah button; forms open inline. */
export function Section<T>({ title, items, label, blank, form, onChange, detail }: Props<T>) {
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const close = () => setEditing(null);
  const replaceAt = (i: number, v: T) => onChange(items.map((x, j) => (j === i ? v : x)));
  const saveAt = (i: number | 'new') => (v: T) => {
    if (i === 'new') onChange([...items, v]); else replaceAt(i, v);
    close();
  };
  return (
    <section class="editor-section">
      <h2 class="stop-head">{title}</h2>
      {items.map((it, i) => (
        <div key={i} class="item">
          <div class="item-head">
            <strong style="flex:1">{label(it) || e.none}</strong>
            <button type="button" class="btn" aria-label={`${e.edit} ${label(it)}`} onClick={() => setEditing(i)}>{e.edit}</button>
            <button type="button" class="btn" aria-label={`${e.del} ${label(it)}`} onClick={() => onChange(items.filter((_, j) => j !== i))}>{e.del}</button>
          </div>
          {editing === i && form(it, saveAt(i), close)}
          {detail && <details><summary>{e.items}</summary>{detail(it, (v) => replaceAt(i, v))}</details>}
        </div>
      ))}
      {editing === 'new' ? form(blank(), saveAt('new'), close) : (
        <button type="button" class="btn" aria-label={`${e.add} ${title}`} onClick={() => setEditing('new')}>{e.add}</button>
      )}
    </section>
  );
}
