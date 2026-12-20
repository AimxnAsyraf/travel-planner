import type { ComponentChildren } from 'preact';
import type { Place } from '../../model/types';
import { ms } from '../../i18n/ms';

const e = ms.editor;

export function Field({ label, value, onInput, type = 'text', multiline }: { label: string; value: string; onInput: (v: string) => void; type?: 'text' | 'password' | 'date' | 'time' | 'datetime-local' | 'url' | 'tel' | 'number'; multiline?: boolean }) {
  if (multiline) {
    return (
      <label class="field">
        <span>{label}</span>
        <textarea rows={4} value={value} onInput={(ev) => onInput((ev.target as HTMLTextAreaElement).value)} />
      </label>
    );
  }
  return (
    <label class="field">
      <span>{label}</span>
      <input type={type as 'text'} step={type === 'number' ? 'any' : undefined} value={value} onInput={(ev) => onInput((ev.target as HTMLInputElement).value)} />
    </label>
  );
}

export function Select({ label, value, options, onChange, optional }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void; optional?: boolean }) {
  return (
    <label class="field">
      <span>{label}</span>
      <select value={value} onChange={(ev) => onChange((ev.target as HTMLSelectElement).value)}>
        {optional && <option value="">{e.none}</option>}
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export function Form({ onSave, onCancel, error, children }: { onSave: () => void; onCancel: () => void; error?: string; children: ComponentChildren }) {
  return (
    <form class="editor-form" onSubmit={(ev) => { ev.preventDefault(); onSave(); }}>
      {children}
      {error && <p class="editor-error" role="alert">{error}</p>}
      <div class="item-actions">
        <button type="submit" class="btn btn-primary">{e.save}</button>
        <button type="button" class="btn" onClick={onCancel}>{e.cancel}</button>
      </div>
    </form>
  );
}

/** Set (or remove, when empty) an optional string key without mutating. */
export function setOpt<T extends object>(o: T, key: keyof T, v: string): T {
  const next = { ...o } as Record<string, unknown>;
  if (v === '') delete next[key as string]; else next[key as string] = v;
  return next as T;
}

const NUM_KEYS = ['lng', 'lat'] as const;
const STR_KEYS = ['name', 'nameZh', 'addressZh', 'city', 'cityZh'] as const;

export function PlaceFields({ value, onChange }: { value?: Place; onChange: (p: Place | undefined) => void }) {
  const set = (key: keyof Place, v: string) => {
    const base: Place = value ?? { name: '', city: '' };
    const next = { ...base } as Record<string, unknown>;
    const num = (NUM_KEYS as readonly string[]).includes(key);
    if (v === '' || (num && !Number.isFinite(Number(v)))) delete next[key];
    else next[key] = num ? Number(v) : v;
    if (key === 'name' || key === 'city') next[key] = v;
    const empty = !next.name && !next.city && Object.keys(next).length === 2;
    onChange(empty ? undefined : (next as unknown as Place));
  };
  return (
    <fieldset class="editor-place">
      <legend>{e.place}</legend>
      {STR_KEYS.map((k) => <Field key={k} label={e.f[k]} value={value?.[k] ?? ''} onInput={(v) => set(k, v)} />)}
      {NUM_KEYS.map((k) => <Field key={k} label={e.f[k]} type="number" value={value?.[k] === undefined ? '' : String(value[k])} onInput={(v) => set(k, v)} />)}
    </fieldset>
  );
}
