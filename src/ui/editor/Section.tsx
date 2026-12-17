import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { ms } from '../../i18n/ms';

const e = ms.editor;

interface Props<T> {
  title: string;
  items: T[];
  label: (t: T) => string;
  keyOf: (t: T) => string;
  blank: () => T;
  form: (value: T, save: (v: T) => void, cancel: () => void) => ComponentChildren;
  onChange: (items: T[]) => void;
  detail?: (item: T, set: (v: T) => void) => ComponentChildren;
}

/** List rows with Ubah / Padam and a Tambah button; forms open inline. */
export function Section<T>({ title, items, label, keyOf, blank, form, onChange, detail }: Props<T>) {
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const close = () => setEditing(null);
  const replaceAt = (k: string, v: T) => onChange(items.map((x) => (keyOf(x) === k ? v : x)));
  const saveAt = (k: string) => (v: T) => {
    if (k === 'new') onChange([...items, v]); else replaceAt(k, v);
    close();
  };
  const remove = (k: string) => {
    if (!window.confirm(e.confirmDelete)) return;
    setEditing(null);
    onChange(items.filter((x) => keyOf(x) !== k));
  };
  return (
    <section class="editor-section">
      <h2 class="stop-head">{title}</h2>
      {items.map((it) => {
        const k = keyOf(it);
        return (
        <div key={k} class="item">
          <div class="item-head">
            <strong style="flex:1">{label(it) || e.none}</strong>
            <button type="button" class="btn" aria-label={`${e.edit} ${label(it)}`} onClick={() => setEditing(k)}>{e.edit}</button>
            <button type="button" class="btn" aria-label={`${e.del} ${label(it)}`} onClick={() => remove(k)}>{e.del}</button>
          </div>
          {editing === k && form(it, saveAt(k), close)}
          {detail && <details><summary>{e.items}</summary>{detail(it, (v) => replaceAt(k, v))}</details>}
        </div>
        );
      })}
      {editing === 'new' ? form(blank(), saveAt('new'), close) : (
        <button type="button" class="btn" aria-label={`${e.add} ${title}`} onClick={() => setEditing('new')}>{e.add}</button>
      )}
    </section>
  );
}
