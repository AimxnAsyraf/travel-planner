import { useEffect, useState } from 'preact/hooks';
import type { Trip } from '../../model/types';
import { discardDraft, getDraft, loadTrip, publish, saveDraft, type KV } from '../../sync/store';
import { validateTrip } from '../../model/validate';
import { ms } from '../../i18n/ms';
import { SyncBar, type SyncStatus } from '../editor/SyncBar';
import { BookingForm } from '../editor/BookingForm';
import { DaysSection } from '../editor/DaysSection';
import { ExpenseForm } from '../editor/ExpenseForm';
import { ListItemForm } from '../editor/ListItemForm';
import { Section } from '../editor/Section';
import { StopForm } from '../editor/StopForm';
import { TripForm } from '../editor/TripForm';
import { GuideForm } from '../editor/GuideForm';
import { guideFor } from '../../guide/chengdu';
import { SCOPE_PAGE, toScope } from '../editScope';
import { BackArrow } from '../icons';
import { todayInChina } from '../../time/today';
import { fenToText } from '../../money/amount';

const shortDate = new Intl.DateTimeFormat('ms-MY', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtDate = (iso: string) => (/^\d{4}-\d{2}-\d{2}/.test(iso) ? shortDate.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`)) : iso);
const joinMeta = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join(' · ') || undefined;

const e = ms.editor;
/** How long the "Saved" notice stays before it fades away. */
export const PUBLISHED_NOTICE_MS = 2500;

interface Props { trip: Trip | null; scope?: string; storage?: KV; fetchFn?: typeof fetch; onPublished?: (t: Trip) => void; path?: string }

export function Editor({ trip, scope: rawScope, storage = localStorage, fetchFn = fetch, onPublished }: Props) {
  // A draft only exists when a change could not be published yet (offline, conflict, refused).
  const [draft, setDraft] = useState<Trip | null>(() => getDraft(storage));
  const [status, setStatus] = useState<SyncStatus>({ kind: 'idle' });
  const busy = status.kind === 'saving';
  const work = draft ?? trip;

  useEffect(() => {
    if (status.kind !== 'saved') return;
    const t = setTimeout(() => setStatus({ kind: 'idle' }), PUBLISHED_NOTICE_MS);
    return () => clearTimeout(t);
  }, [status]);

  const fail = (message: string, errors: string[] = [], conflict = false) => setStatus({ kind: 'error', message, errors, conflict });

  /** Publish straight away; on failure the change stays on this phone as a draft to retry. */
  const send = async (t: Trip) => {
    const v = validateTrip(t);
    if (!v.ok) return fail(e.invalid, v.errors);
    setStatus({ kind: 'saving' });
    const r = await publish(fetchFn, storage, t);
    if (r.ok) {
      setDraft(null);
      setStatus({ kind: 'saved' });
      onPublished?.(r.trip);
      return;
    }
    if (r.reason === 'invalid') return fail(e.invalid, Array.isArray(r.detail) ? r.detail.map(String) : [String(r.detail ?? '')].filter(Boolean));
    fail(e.errors[r.reason], [], r.reason === 'conflict');
  };

  const change = (t: Trip) => { saveDraft(storage, t); setDraft(t); void send(t); };
  const set = <K extends keyof Trip>(k: K) => (v: Trip[K]) => work && change({ ...work, [k]: v });

  const retry = () => { if (draft) void send(draft); };
  const discard = () => {
    if (!window.confirm(e.confirmDiscard)) return;
    discardDraft(storage);
    setDraft(null);
    setStatus({ kind: 'idle' });
  };
  /** Someone published first: take their version number and publish this change on top. */
  const rebase = async () => {
    if (!draft) return;
    setStatus({ kind: 'saving' });
    const r = await loadTrip(fetchFn, storage);
    if (!r.trip || r.stale) return fail(e.errors.offline);
    change({ ...draft, version: r.trip.version });
  };

  const scope = toScope(rawScope);
  const page = SCOPE_PAGE[scope];
  const header = (
    <header class="page-head">
      <a class="back" href={page.href}><BackArrow />{page.label}</a>
      <h1 class="page-title">{e.titleFor(page.label)}</h1>
      <p class="editor-hint">{e.hint}</p>
    </header>
  );
  if (!work) return <div>{header}<div class="view empty">{e.noTrip}</div></div>;

  const s = e.sections;
  const nid = () => crypto.randomUUID();

  return (
    <div>
      {header}
      <SyncBar status={status} unsent={!!draft} onRetry={retry} onDiscard={discard} onRebase={rebase} />
      <div class="view">
        {/* Locked while publishing/rebasing so no edit is made to a draft that is about to be replaced. */}
        <fieldset class="editor-lock" disabled={busy}>
        {scope === 'perjalanan' && <>
          <TripForm trip={work} onChange={change} />
          <Section title={s.stops} items={work.stops} label={(x) => x.city} keyOf={(x) => x.id} onChange={set('stops')}
            meta={(x) => joinMeta(x.cityZh, `${fmtDate(x.from)} – ${fmtDate(x.to)}`)}
            blank={() => ({ id: nid(), city: '', from: todayInChina(new Date()), to: todayInChina(new Date()) })}
            form={(v, save, cancel) => <StopForm value={v} onSave={save} onCancel={cancel} />} />
          <DaysSection trip={work} onChange={set('days')} />
        </>}
        {scope === 'tempahan' && (
          <Section title={s.bookings} items={work.bookings} label={(x) => x.title} keyOf={(x) => x.id} onChange={set('bookings')}
            meta={(x) => joinMeta(ms.bookings.kinds[x.kind], x.at && fmtDate(x.at), x.ref)}
            blank={() => ({ id: nid(), kind: 'lain' as const, title: '' })}
            form={(v, save, cancel) => <BookingForm value={v} onSave={save} onCancel={cancel} />} />
        )}
        {scope === 'bajet' && (
          <Section title={s.expenses} items={work.expenses} label={(x) => x.title} keyOf={(x) => x.id} onChange={set('expenses')}
            meta={(x) => joinMeta(`CNY ${fenToText(x.amountFen)}`, work.travellers.find((t) => t.id === x.paidBy)?.name, fmtDate(x.date))}
            blank={() => ({ id: nid(), date: todayInChina(new Date()), title: '', amountFen: 0, paidBy: work.travellers[0]?.id ?? '' })}
            form={(v, save, cancel) => <ExpenseForm value={v} travellers={work.travellers} onSave={save} onCancel={cancel} />} />
        )}
        {scope === 'senarai' && (['checklist', 'packing'] as const).map((k) => (
          <Section key={k} title={s[k]} items={work[k]} label={(x) => x.text} keyOf={(x) => x.id} onChange={set(k)}
            meta={(x) => x.group}
            blank={() => ({ id: nid(), text: '' })}
            form={(v, save, cancel) => <ListItemForm value={v} onSave={save} onCancel={cancel} />} />
        ))}
        {scope === 'panduan' && (
          // Editing starts from what the page shows, built-in entries included; the first save stores them in the trip.
          <Section title={s.guide} items={guideFor(work)} label={(x) => x.place.name} keyOf={(x) => x.id} onChange={set('guide')}
            meta={(x) => joinMeta(ms.guide.kinds[x.kind], x.place.nameZh)}
            blank={() => ({ id: nid(), kind: 'halal' as const, place: { name: '', city: work.stops[0]?.city ?? '', cityZh: work.stops[0]?.cityZh } })}
            form={(v, save, cancel) => <GuideForm value={v} onSave={save} onCancel={cancel} />} />
        )}
        </fieldset>
      </div>
    </div>
  );
}
