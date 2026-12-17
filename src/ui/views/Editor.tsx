import { useState } from 'preact/hooks';
import type { Trip } from '../../model/types';
import { discardDraft, getDraft, saveDraft, type KV } from '../../sync/store';
import { ms } from '../../i18n/ms';
import { DraftBar } from '../editor/DraftBar';
import { BookingForm } from '../editor/BookingForm';
import { DaysSection } from '../editor/DaysSection';
import { EmergencyForm } from '../editor/EmergencyForm';
import { ExpenseForm } from '../editor/ExpenseForm';
import { Field } from '../editor/fields';
import { ListItemForm } from '../editor/ListItemForm';
import { Section } from '../editor/Section';
import { StopForm } from '../editor/StopForm';
import { TripForm } from '../editor/TripForm';
import { todayInChina } from '../../time/today';

const e = ms.editor;
const SECRET_KEY = 'publishSecret';

interface Props { trip: Trip | null; storage?: KV; fetchFn?: typeof fetch; onPublished?: (t: Trip) => void; path?: string }

function SecretGate({ onSave }: { onSave: (s: string) => void }) {
  const [v, setV] = useState('');
  return (
    <form class="editor-form" onSubmit={(ev) => { ev.preventDefault(); if (v.trim()) onSave(v.trim()); }}>
      <Field label={e.secretLabel} type="password" value={v} onInput={setV} />
      <button type="submit" class="btn">{e.save}</button>
    </form>
  );
}

export function Editor({ trip, storage = localStorage, fetchFn = fetch, onPublished }: Props) {
  const [secret, setSecret] = useState(() => storage.getItem(SECRET_KEY) ?? '');
  const [draft, setDraft] = useState<Trip | null>(() => getDraft(storage));
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const work = draft ?? trip;

  const change = (t: Trip) => { saveDraft(storage, t); setDraft(t); setDone(false); };
  const set = <K extends keyof Trip>(k: K) => (v: Trip[K]) => work && change({ ...work, [k]: v });
  const storeSecret = (s: string) => { storage.setItem(SECRET_KEY, s); setSecret(s); };

  const header = <header class="page-head"><h1 class="page-title">{e.title}</h1></header>;
  if (!secret) return <div>{header}<div class="view"><SecretGate onSave={storeSecret} /></div></div>;
  if (!work) return <div>{header}<div class="view empty">{e.noTrip}</div></div>;

  const published = (t: Trip) => { setDraft(null); setDone(true); onPublished?.(t); };
  const discarded = () => { discardDraft(storage); setDraft(null); };
  const s = e.sections;
  const nid = () => crypto.randomUUID();

  return (
    <div>
      {header}
      {draft && <DraftBar draft={draft} secret={secret} storage={storage} fetchFn={fetchFn} busy={busy} setBusy={setBusy} onPublished={published} onDiscarded={discarded} onRebased={change} />}
      {done && !draft && <div class="banner" role="status">{e.published}</div>}
      <div class="view">
        {/* Locked while publishing/rebasing so no edit is made to a draft that is about to be replaced. */}
        <fieldset class="editor-lock" disabled={busy}>
        <button type="button" class="btn" onClick={() => { storage.removeItem(SECRET_KEY); setSecret(''); }}>{e.changeSecret}</button>
        <TripForm trip={work} onChange={change} />
        <Section title={s.stops} items={work.stops} label={(x) => x.city} keyOf={(x) => x.id} onChange={set('stops')}
          blank={() => ({ id: nid(), city: '', from: todayInChina(new Date()), to: todayInChina(new Date()) })}
          form={(v, save, cancel) => <StopForm value={v} onSave={save} onCancel={cancel} />} />
        <DaysSection trip={work} onChange={set('days')} />
        <Section title={s.bookings} items={work.bookings} label={(x) => x.title} keyOf={(x) => x.id} onChange={set('bookings')}
          blank={() => ({ id: nid(), kind: 'lain' as const, title: '' })}
          form={(v, save, cancel) => <BookingForm value={v} onSave={save} onCancel={cancel} />} />
        <Section title={s.expenses} items={work.expenses} label={(x) => x.title} keyOf={(x) => x.id} onChange={set('expenses')}
          blank={() => ({ id: nid(), date: todayInChina(new Date()), title: '', amountFen: 0, paidBy: work.travellers[0]?.id ?? '' })}
          form={(v, save, cancel) => <ExpenseForm value={v} travellers={work.travellers} onSave={save} onCancel={cancel} />} />
        {(['checklist', 'packing'] as const).map((k) => (
          <Section key={k} title={s[k]} items={work[k]} label={(x) => x.text} keyOf={(x) => x.id} onChange={set(k)}
            blank={() => ({ id: nid(), text: '' })}
            form={(v, save, cancel) => <ListItemForm value={v} onSave={save} onCancel={cancel} />} />
        ))}
        <Section title={s.emergency} items={work.emergency} label={(x) => x.label} keyOf={(x) => x.id} onChange={set('emergency')}
          blank={() => ({ id: nid(), kind: 'hotel' as const, label: '', phone: '' })}
          form={(v, save, cancel) => <EmergencyForm value={v} onSave={save} onCancel={cancel} />} />
        </fieldset>
      </div>
    </div>
  );
}
