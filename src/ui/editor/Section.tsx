import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { ms } from '../../i18n/ms';

const e = ms.editor;

interface Props<T> {
  title: string;
  items: T[];
  label: (t: T) => string;
  /** A second, quieter line under the label: dates, type, amount and so on. */
  meta?: (t: T) => string | undefined;
  keyOf: (t: T) => string;
  blank: () => T;
  form: (value: T, save: (v: T) => void, cancel: () => void) => ComponentChildren;
  onChange: (items: T[]) => void;
  /** Nested list shown under a row, e.g. a day's activities. */
  detail?: (item: T, set: (v: T) => void) => ComponentChildren;
  detailLabel?: (item: T) => string;
}

/** A card listing one kind of trip item, with Add at the top and Edit / Delete on each row; forms open inline. */
export function Section<T>({ title, items, label, meta, keyOf, blank, form, onChange, detail, detailLabel }: Props<T>) {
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
      <header class="editor-section-head">
        <h2 class="editor-section-title">{title} <span class="editor-count">{items.length}</span></h2>
        {editing !== 'new' && (
          <button type="button" class="btn btn-small" aria-label={`${e.add} ${title}`} onClick={() => setEditing('new')}>+ {e.add}</button>
        )}
      </header>
      {editing === 'new' && <div class="editor-row editing">{form(blank(), saveAt('new'), close)}</div>}
      {items.length === 0 && editing !== 'new' && <p class="editor-empty">{e.empty}</p>}
      {items.map((it) => {
        const k = keyOf(it);
        const sub = meta?.(it);
        return (
          <div key={k} class={`editor-row${editing === k ? ' editing' : ''}`}>
            <div class="editor-row-head">
              <div class="editor-row-text">
                <strong>{label(it) || e.none}</strong>
                {sub && <span class="editor-meta">{sub}</span>}
              </div>
              {editing !== k && (
                <div class="editor-row-actions">
                  <button type="button" class="btn btn-small" aria-label={`${e.edit} ${label(it)}`} onClick={() => setEditing(k)}>{e.edit}</button>
                  <button type="button" class="btn btn-small btn-danger" aria-label={`${e.del} ${label(it)}`} onClick={() => remove(k)}>{e.del}</button>
                </div>
              )}
            </div>
            {editing === k && form(it, saveAt(k), close)}
            {detail && (
              <details class="editor-detail">
                <summary>{detailLabel?.(it) ?? title}</summary>
                {detail(it, (v) => replaceAt(k, v))}
              </details>
            )}
          </div>
        );
      })}
    </section>
  );
}
