import { useState } from 'preact/hooks';
import type { Trip } from '../../model/types';
import { ms } from '../../i18n/ms';
import { Field, Form } from './fields';

const e = ms.editor;
const f = e.f;

/** Title and the five fixed traveller names, edited together and saved with one press. */
export function TripForm({ trip, onChange }: { trip: Trip; onChange: (t: Trip) => void }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ title: trip.title, names: trip.travellers.map((t) => t.name) });
  const start = () => { setV({ title: trip.title, names: trip.travellers.map((t) => t.name) }); setOpen(true); };
  const save = () => {
    onChange({ ...trip, title: v.title, travellers: trip.travellers.map((t, i) => ({ ...t, name: v.names[i] })) });
    setOpen(false);
  };
  return (
    <section class="editor-section">
      <header class="editor-section-head">
        <h2 class="editor-section-title">{e.sections.trip}</h2>
      </header>
      <div class={`editor-row${open ? ' editing' : ''}`}>
        <div class="editor-row-head">
          <div class="editor-row-text">
            <strong>{trip.title}</strong>
            <span class="editor-meta">{trip.travellers.map((t) => t.name).join(' · ')}</span>
          </div>
          {!open && (
            <div class="editor-row-actions">
              <button type="button" class="btn btn-small" aria-label={`${e.edit} ${e.sections.trip}`} onClick={start}>{e.edit}</button>
            </div>
          )}
        </div>
        {open && (
          <Form onSave={save} onCancel={() => setOpen(false)}>
            <Field label={f.title} value={v.title} onInput={(x) => setV({ ...v, title: x })} />
            {v.names.map((n, i) => (
              <Field key={i} label={`${f.traveller} ${i + 1}`} value={n}
                onInput={(x) => setV({ ...v, names: v.names.map((o, j) => (j === i ? x : o)) })} />
            ))}
          </Form>
        )}
      </div>
    </section>
  );
}
