import { render, screen, cleanup, fireEvent } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { Lists } from '../../src/ui/views/Lists';
import { sampleTrip } from '../../src/model/sample';
import { ms } from '../../src/i18n/ms';
import type { Trip } from '../../src/model/types';

afterEach(cleanup);

const store = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } };
};
const trip = (): Trip => ({
  ...structuredClone(sampleTrip),
  checklist: [
    { id: 'c1', text: 'Pasang eSIM' },
    { id: 'c2', text: 'Tukar wang', group: 'Wang' },
    { id: 'c3', text: 'Visa', group: 'Dokumen' },
    { id: 'c4', text: 'Kad bank', group: 'Wang' },
  ],
  packing: [{ id: 'p1', text: 'Pasport', group: 'Dokumen' }, { id: 'p2', text: 'Penyesuai' }],
});

describe('Lists', () => {
  it('shows checklist by default with counter and tabs', () => {
    render(<Lists trip={trip()} storage={store()} />);
    expect(screen.getByRole('tab', { name: ms.lists.checklist }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('0/4')).toBeTruthy();
    expect(screen.getByText(ms.lists.deviceOnly)).toBeTruthy();
  });

  it('groups in first-appearance order with ungrouped last', () => {
    render(<Lists trip={trip()} storage={store()} />);
    const heads = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(heads).toEqual(['Wang', 'Dokumen', ms.lists.ungrouped]);
  });

  it('persists ticks across unmount with same storage', () => {
    const s = store();
    const { unmount } = render(<Lists trip={trip()} storage={s} />);
    fireEvent.click(screen.getByLabelText('Visa'));
    expect(screen.getByText('1/4')).toBeTruthy();
    unmount();
    render(<Lists trip={trip()} storage={s} />);
    expect((screen.getByLabelText('Visa') as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText('1/4')).toBeTruthy();
  });

  it('ignores stale tick ids in the counter', () => {
    const s = store();
    s.setItem('ticks:checklist', JSON.stringify(['gone', 'c1']));
    render(<Lists trip={trip()} storage={s} />);
    expect(screen.getByText('1/4')).toBeTruthy();
  });

  it('switches tabs with their own counter', () => {
    const s = store();
    s.setItem('ticks:packing', JSON.stringify(['p1']));
    render(<Lists trip={trip()} storage={s} />);
    fireEvent.click(screen.getByRole('tab', { name: ms.lists.packing }));
    expect(screen.getByText('1/2')).toBeTruthy();
    expect(screen.getByLabelText('Pasport')).toBeTruthy();
    expect(screen.queryByLabelText('Visa')).toBeNull();
  });

  it('shows an empty state per tab', () => {
    const t = { ...trip(), checklist: [], packing: [] };
    render(<Lists trip={t} storage={store()} />);
    expect(screen.getByText(ms.lists.emptyChecklist)).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: ms.lists.packing }));
    expect(screen.getByText(ms.lists.emptyPacking)).toBeTruthy();
  });
});
