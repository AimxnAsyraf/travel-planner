import { useState } from 'preact/hooks';
import type { Trip } from '../../model/types';
import { ms } from '../../i18n/ms';
import { Field } from './fields';

const f = ms.editor.f;

/** Title and the five fixed traveller names; saved on each change. */
export function TripForm({ trip, onChange }: { trip: Trip; onChange: (t: Trip) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <section class="editor-section">
      <h2 class="stop-head">{ms.editor.sections.trip}</h2>
      <div class="item-head">
        <strong style="flex:1">{trip.title}</strong>
        <button type="button" class="btn" aria-label={`${ms.editor.edit} ${ms.editor.sections.trip}`} onClick={() => setOpen(!open)}>{ms.editor.edit}</button>
      </div>
      {open && (
        <div class="editor-form">
          <Field label={f.title} value={trip.title} onInput={(x) => onChange({ ...trip, title: x })} />
          {trip.travellers.map((t, i) => (
            <Field key={t.id} label={`${f.traveller} ${i + 1}`} value={t.name}
              onInput={(x) => onChange({ ...trip, travellers: trip.travellers.map((o, j) => (j === i ? { ...o, name: x } : o)) })} />
          ))}
        </div>
      )}
    </section>
  );
}
