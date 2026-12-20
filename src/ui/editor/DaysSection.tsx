import { useState } from 'preact/hooks';
import type { Day, Trip } from '../../model/types';
import { ms } from '../../i18n/ms';
import { todayInChina } from '../../time/today';
import { Field, Form, Select } from './fields';
import { ItemForm } from './ItemForm';
import { Section } from './Section';
import { formatDay } from '../views/Overview';

const f = ms.editor.f;

function DayForm({ value, trip, onSave, onCancel }: { value: Day; trip: Trip; onSave: (v: Day) => void; onCancel: () => void }) {
  const [v, setV] = useState(value);
  const [error, setError] = useState<string | undefined>();
  // `value` is the row's own object when editing and a fresh blank when adding, so identity tells "other days" apart.
  const save = () => {
    if (trip.days.some((d) => d !== value && d.date === v.date)) return setError(ms.editor.dupDate);
    onSave(v);
  };
  return (
    <Form onSave={save} onCancel={onCancel} error={error}>
      <Field label={f.date} type="date" value={v.date} onInput={(x) => setV({ ...v, date: x })} />
      <Select label={f.stop} value={v.stopId} options={trip.stops.map((s) => [s.id, s.city])} onChange={(x) => setV({ ...v, stopId: x })} />
    </Form>
  );
}

export function DaysSection({ trip, onChange }: { trip: Trip; onChange: (days: Day[]) => void }) {
  return (
    <Section<Day>
      title={ms.editor.sections.days} items={[...trip.days].sort((a, b) => a.date.localeCompare(b.date))} label={(d) => formatDay(d.date)} keyOf={(d) => d.date} onChange={onChange}
      meta={(d) => [trip.stops.find((s) => s.id === d.stopId)?.city, ms.overview.items(d.items.length)].filter(Boolean).join(' · ')}
      detailLabel={(d) => `${ms.editor.sections.items} (${d.items.length})`}
      blank={() => ({ date: todayInChina(new Date()), stopId: trip.stops[0]?.id ?? '', items: [] })}
      form={(v, save, cancel) => <DayForm value={v} trip={trip} onSave={save} onCancel={cancel} />}
      detail={(day, setDay) => (
        <Section
          title={ms.editor.sections.items} items={day.items} label={(i) => i.title} keyOf={(i) => i.id}
          meta={(i) => [i.time && (i.endTime ? `${i.time}–${i.endTime}` : i.time), ms.editor.itemKinds[i.kind]].filter(Boolean).join(' · ')} onChange={(items) => setDay({ ...day, items })}
          blank={() => ({ id: crypto.randomUUID(), kind: 'aktiviti' as const, title: '' })}
          form={(v, save, cancel) => <ItemForm value={v} bookings={trip.bookings} onSave={save} onCancel={cancel} />}
        />
      )}
    />
  );
}
