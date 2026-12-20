import { ms } from '../../i18n/ms';

const e = ms.editor;

export type SyncStatus =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved' }
  | { kind: 'error'; message: string; errors: string[]; conflict: boolean };

interface Props {
  status: SyncStatus;
  /** True when a change is kept on this phone but not yet published. */
  unsent: boolean;
  onRetry: () => void; onDiscard: () => void; onRebase: () => void;
}

/** One status line for the editor: saving, saved, or what went wrong and how to recover. */
export function SyncBar({ status, unsent, onRetry, onDiscard, onRebase }: Props) {
  if (status.kind === 'saving') return <div class="sync-bar" role="status">{e.saving}</div>;
  if (status.kind === 'saved') return <div class="sync-bar sync-ok" role="status">✓ {e.saved}</div>;
  if (status.kind === 'idle' && !unsent) return null;
  const err = status.kind === 'error' ? status : null;
  return (
    <div class="sync-bar sync-error" role="alert">
      <strong>{err?.message ?? e.unsent}</strong>
      {err && err.errors.length > 0 && <ul>{err.errors.map((m, i) => <li key={i}>{m}</li>)}</ul>}
      <div class="item-actions">
        {err?.conflict
          ? <button type="button" class="btn btn-small btn-primary" onClick={onRebase}>{e.rebase}</button>
          : <button type="button" class="btn btn-small btn-primary" onClick={onRetry}>{e.retry}</button>}
        <button type="button" class="btn btn-small" onClick={onDiscard}>{e.discard}</button>
      </div>
    </div>
  );
}
