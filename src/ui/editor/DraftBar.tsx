import { useState } from 'preact/hooks';
import type { Trip } from '../../model/types';
import { validateTrip } from '../../model/validate';
import { discardDraft, publish, type KV } from '../../sync/store';
import { ms } from '../../i18n/ms';

const e = ms.editor;

interface Props { draft: Trip; secret: string; storage: KV; fetchFn: typeof fetch; onPublished: (t: Trip) => void; onDiscarded: () => void }

export function DraftBar({ draft, secret, storage, fetchFn, onPublished, onDiscarded }: Props) {
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const fail = (msg: string | null, list: string[] = []) => { setMessage(msg); setErrors(list); };

  const doPublish = async () => {
    const v = validateTrip(draft);
    if (!v.ok) return fail(e.invalid, v.errors);
    setBusy(true);
    const r = await publish(fetchFn, storage, draft, secret);
    setBusy(false);
    if (r.ok) return onPublished(r.trip);
    if (r.reason === 'invalid') {
      return fail(e.invalid, Array.isArray(r.detail) ? r.detail.map(String) : [String(r.detail ?? '')].filter(Boolean));
    }
    fail(e.errors[r.reason]);
  };

  const doDiscard = () => {
    if (!window.confirm(e.confirmDiscard)) return;
    discardDraft(storage);
    onDiscarded();
  };

  return (
    <div class="draft-bar">
      <strong>{e.draftBar}</strong>
      <div class="item-actions">
        <button type="button" class="btn" disabled={busy} onClick={doPublish}>{e.publish}</button>
        <button type="button" class="btn" disabled={busy} onClick={doDiscard}>{e.discard}</button>
      </div>
      {message && <div role="alert"><strong>{message}</strong>{errors.length > 0 && <ul>{errors.map((m, i) => <li key={i}>{m}</li>)}</ul>}</div>}
    </div>
  );
}
