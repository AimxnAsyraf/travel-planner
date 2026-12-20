import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Editor, PUBLISHED_NOTICE_MS } from '../../src/ui/views/Editor';
import { sampleTrip } from '../../src/model/sample';
import { getDraft, saveDraft } from '../../src/sync/store';
import { ms } from '../../src/i18n/ms';
import { formatDay } from '../../src/ui/views/Overview';
import type { Trip } from '../../src/model/types';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const e = ms.editor;
const trip = (): Trip => structuredClone(sampleTrip);
const res = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status });
const fx = (r: Response | Error) => vi.fn(async () => { if (r instanceof Error) throw r; return r; }) as unknown as typeof fetch;

async function addChecklist(text: string) {
  fireEvent.click(screen.getByRole('button', { name: `${e.add} ${e.sections.checklist}` }));
  fireEvent.input(screen.getByLabelText(e.f.text), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: e.save }));
}

describe('Editor gate and empty states', () => {
  it('opens straight into editing with no key prompt', () => {
    render(<Editor trip={trip()} storage={localStorage} />);
    expect(screen.queryByLabelText(/kunci/i)).toBeNull();
    expect(screen.getByRole('button', { name: `${e.add} ${e.sections.stops}` })).toBeTruthy();
  });

  it('shows the no-trip message when nothing is published or drafted', () => {
    render(<Editor trip={null} storage={localStorage} />);
    expect(screen.getByText(e.noTrip)).toBeTruthy();
  });

  it('edits an existing draft even with no published trip', () => {
    saveDraft(localStorage, trip());
    render(<Editor trip={null} storage={localStorage} />);
    expect(screen.getByText(e.unsent)).toBeTruthy();
  });
});

describe('Editor drafting', () => {
  it('saving a checklist item publishes it straight away', async () => {
    const published = { ...trip(), version: 2 };
    const f = fx(res(200, published));
    const onPublished = vi.fn();
    render(<Editor scope="senarai" trip={trip()} storage={localStorage} fetchFn={f} onPublished={onPublished} />);
    expect(screen.queryByText(e.unsent)).toBeNull();
    await addChecklist('Beli eSIM');
    expect(screen.getByText('Beli eSIM')).toBeTruthy();
    await waitFor(() => expect(onPublished).toHaveBeenCalledWith(published));
    const put = (f as any).mock.calls.find((c: any[]) => c[1]?.method === 'PUT');
    expect(JSON.parse(put[1].body).trip.checklist.some((c: any) => c.text === 'Beli eSIM')).toBe(true);
    expect(getDraft(localStorage)).toBeNull();
    expect(screen.queryByText(e.unsent)).toBeNull();
  });

  it('adds a day item with a place through nested forms', () => {
    render(<Editor trip={trip()} storage={localStorage} />);
    const day = screen.getByText(formatDay('2027-01-10')).closest('.editor-row') as HTMLElement;
    fireEvent.click(within(day).getByRole('button', { name: `${e.add} ${e.sections.items}` }));
    fireEvent.input(screen.getByLabelText(e.f.title), { target: { value: 'Panda' } });
    fireEvent.input(screen.getByLabelText(e.f.nameZh), { target: { value: '熊猫基地' } });
    fireEvent.input(screen.getByLabelText(e.f.lng), { target: { value: '104.1' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    const added = getDraft(localStorage)!.days[0].items.at(-1)!;
    expect(added.title).toBe('Panda');
    expect(added.place?.nameZh).toBe('熊猫基地');
    expect(added.place?.lng).toBe(104.1);
  });

  it('edits notes in a multi-line field that keeps line breaks', () => {
    render(<Editor trip={trip()} storage={localStorage} />);
    const day = screen.getByText(formatDay('2027-01-10')).closest('.editor-row') as HTMLElement;
    fireEvent.click(within(day).getByRole('button', { name: `${e.add} ${e.sections.items}` }));
    fireEvent.input(screen.getByLabelText(e.f.title), { target: { value: 'Laluan' } });
    const notes = screen.getByLabelText(e.f.notes);
    expect(notes.tagName).toBe('TEXTAREA');
    fireEvent.input(notes, { target: { value: 'Naik di: A\nTurun di: B' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    expect(getDraft(localStorage)!.days[0].items.at(-1)!.notes).toBe('Naik di: A\nTurun di: B');
  });

  it('rejects a bad expense amount and saves a good one', () => {
    const t = trip();
    t.expenses = [{ id: 'x1', date: '2027-01-10', title: 'Makan malam', amountFen: 12050, paidBy: 't1' }];
    render(<Editor scope="bajet" trip={t} storage={localStorage} />);
    fireEvent.click(screen.getByRole('button', { name: `${e.edit} Makan malam` }));
    expect((screen.getByLabelText(e.f.amount) as HTMLInputElement).value).toBe('120.50');
    fireEvent.input(screen.getByLabelText(e.f.amount), { target: { value: '1.234' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    expect(screen.getByText(e.badAmount)).toBeTruthy();
    expect(getDraft(localStorage)).toBeNull();
    fireEvent.input(screen.getByLabelText(e.f.amount), { target: { value: '100.01' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    expect(getDraft(localStorage)!.expenses[0].amountFen).toBe(10001);
  });
});

describe('Save publishes immediately', () => {
  const setup = async (fetchFn: typeof fetch, onPublished = vi.fn()) => {
    render(<Editor scope="senarai" trip={trip()} storage={localStorage} fetchFn={fetchFn} onPublished={onPublished} />);
    await addChecklist('Beli eSIM');
    return onPublished;
  };

  it.each([
    ['auth', res(401), e.errors.auth],
    ['conflict', res(409, { version: 9 }), e.errors.conflict],
    ['offline', new Error('x'), e.errors.offline],
  ] as const)('maps %s and keeps the draft', async (_n, r, msg) => {
    await setup(fx(r));
    await waitFor(() => expect(screen.getByText(msg)).toBeTruthy());
    expect(getDraft(localStorage)).not.toBeNull();
  });

  it('lists server validation errors and keeps the draft', async () => {
    await setup(fx(res(422, { errors: ['days[0].date: bad'] })));
    await waitFor(() => expect(screen.getByText('days[0].date: bad')).toBeTruthy());
    expect(screen.getByText(e.invalid)).toBeTruthy();
    expect(getDraft(localStorage)).not.toBeNull();
  });

  it('shows the status for non-array invalid details', async () => {
    await setup(fx(res(400)));
    await waitFor(() => expect(screen.getByText('400')).toBeTruthy());
    expect(getDraft(localStorage)).not.toBeNull();
  });

  it('shows a server error (5xx) as the offline message (m4)', async () => {
    await setup(fx(res(500)));
    expect(await screen.findByText(e.errors.offline)).toBeTruthy();
    expect(screen.queryByText(e.invalid)).toBeNull();
    expect(getDraft(localStorage)).not.toBeNull();
  });

  it('fails local validation without a network call', async () => {
    const f = fx(res(500));
    await setup(f);
    await waitFor(() => expect(screen.queryByText(e.saving)).toBeNull());
    const before = (f as any).mock.calls.length;
    await addChecklist('');
    expect(await screen.findByText(e.invalid)).toBeTruthy();
    expect((f as any).mock.calls).toHaveLength(before);
    expect(getDraft(localStorage)).not.toBeNull();
  });

  it('success clears the draft, notifies and says Saved', async () => {
    const published = { ...trip(), version: 2, checklist: [{ id: 'z', text: 'Beli eSIM' }] };
    const onPublished = await setup(fx(res(200, published)));
    await waitFor(() => expect(onPublished).toHaveBeenCalledWith(published));
    expect(screen.queryByText(e.unsent)).toBeNull();
    expect(getDraft(localStorage)).toBeNull();
    expect(screen.getByText(e.saved, { exact: false })).toBeTruthy();
  });

  it('the saved notice goes away on its own', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await setup(fx(res(200, { ...trip(), version: 2 })));
        await screen.findByText(e.saved, { exact: false });
      await vi.advanceTimersByTimeAsync(PUBLISHED_NOTICE_MS - 100);
      expect(screen.getByText(e.saved, { exact: false })).toBeTruthy();
      await vi.advanceTimersByTimeAsync(200);
      expect(screen.queryByText(e.saved, { exact: false })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('rebases a conflicting draft onto the latest version, then publishes', async () => {
    const latest = { ...trip(), version: 7 };
    const calls: any[] = [];
    const f = vi.fn(async (url: any, init?: any) => {
      calls.push([url, init]);
      if (init?.method !== 'PUT') return res(200, latest);
      return calls.filter((c) => c[1]?.method === 'PUT').length === 1 ? res(409, { version: 7 }) : res(200, { ...latest, version: 8 });
    }) as unknown as typeof fetch;
    const onPublished = await setup(f);
    fireEvent.click(await screen.findByRole('button', { name: e.rebase }));
    await waitFor(() => expect(onPublished).toHaveBeenCalled());
    expect(screen.queryByText(e.errors.conflict)).toBeNull();
    const puts = calls.filter((c) => c[1]?.method === 'PUT');
    const body = JSON.parse(puts[1][1].body);
    expect(body.baseVersion).toBe(7);
    expect(body.trip.checklist.some((c: any) => c.text === 'Beli eSIM')).toBe(true);
    expect(getDraft(localStorage)).toBeNull();
  });

  it('shows the offline message when rebase cannot reach the server', async () => {
    const f = vi.fn(async (_u: any, init?: any) => { if (init?.method === 'PUT') return res(409, {}); throw new Error('x'); }) as unknown as typeof fetch;
    await setup(f);
    fireEvent.click(await screen.findByRole('button', { name: e.rebase }));
    expect(await screen.findByText(e.errors.offline)).toBeTruthy();
  });

  it('discard asks for confirmation first', async () => {
    await setup(fx(res(401)));
    await screen.findByText(e.errors.auth);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    fireEvent.click(screen.getByRole('button', { name: e.discard }));
    expect(confirm).toHaveBeenCalledWith(e.confirmDiscard);
    expect(getDraft(localStorage)).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: e.discard }));
    expect(getDraft(localStorage)).toBeNull();
    expect(screen.queryByText(e.unsent)).toBeNull();
    expect(screen.queryByText('Beli eSIM')).toBeNull();
    confirm.mockRestore();
  });
});

describe('Section row identity', () => {
  it('deleting a row above an open form does not corrupt the others', () => {
    const t = trip();
    t.checklist = [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<Editor scope="senarai" trip={t} storage={localStorage} />);
    fireEvent.click(screen.getByRole('button', { name: `${e.edit} B` }));
    fireEvent.input(screen.getByLabelText(e.f.text), { target: { value: 'B2' } });
    fireEvent.click(screen.getByRole('button', { name: `${e.del} A` }));
    expect(confirm).toHaveBeenCalledWith(e.confirmDelete);
    expect(screen.queryByLabelText(e.f.text)).toBeNull();
    expect(getDraft(localStorage)!.checklist.map((c) => c.text)).toEqual(['B', 'C']);
    confirm.mockRestore();
  });

  it('keeps the form on the right row when an earlier row is deleted without confirm', () => {
    const t = trip();
    t.checklist = [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<Editor scope="senarai" trip={t} storage={localStorage} />);
    fireEvent.click(screen.getByRole('button', { name: `${e.edit} B` }));
    fireEvent.click(screen.getByRole('button', { name: `${e.del} A` }));
    expect(getDraft(localStorage)).toBeNull();
    expect((screen.getByLabelText(e.f.text) as HTMLInputElement).value).toBe('B');
    confirm.mockRestore();
  });
});

describe('Day dates are unique (I2)', () => {
  it('refuses a date already used by another day, keeps editing its own date', () => {
    render(<Editor trip={trip()} storage={localStorage} />);
    fireEvent.click(screen.getByRole('button', { name: `${e.edit} ${formatDay('2027-01-11')}` }));
    fireEvent.input(screen.getByLabelText(e.f.date), { target: { value: '2027-01-10' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    expect(screen.getByText(e.dupDate)).toBeTruthy();
    expect(getDraft(localStorage)).toBeNull();
    fireEvent.input(screen.getByLabelText(e.f.date), { target: { value: '2027-01-11' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    expect(screen.queryByText(e.dupDate)).toBeNull();
    expect(getDraft(localStorage)!.days.map((d) => d.date)).toEqual(['2027-01-10', '2027-01-11', '2027-01-13']);
  });

  it('refuses a new day on an existing date', () => {
    render(<Editor trip={trip()} storage={localStorage} />);
    fireEvent.click(screen.getByRole('button', { name: `${e.add} ${e.sections.days}` }));
    fireEvent.input(screen.getByLabelText(e.f.date), { target: { value: '2027-01-13' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    expect(screen.getByText(e.dupDate)).toBeTruthy();
    expect(getDraft(localStorage)).toBeNull();
    fireEvent.input(screen.getByLabelText(e.f.date), { target: { value: '2027-01-12' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    expect(getDraft(localStorage)!.days.map((d) => d.date)).toContain('2027-01-12');
  });
});

describe('Editing is locked while publishing (I3)', () => {
  it('disables every form control until the publish settles, then re-enables', async () => {
    let resolve!: (r: Response) => void;
    const f = vi.fn(() => new Promise<Response>((r) => { resolve = r; })) as unknown as typeof fetch;
    render(<Editor scope="senarai" trip={trip()} storage={localStorage} fetchFn={f} />);
    await addChecklist('Beli eSIM');
    await waitFor(() => expect((f as any).mock.calls).toHaveLength(1));
    expect(screen.getByText(e.saving)).toBeTruthy();
    const lockable = [
      screen.getByRole('button', { name: `${e.edit} Beli eSIM` }),
      screen.getByRole('button', { name: `${e.add} ${e.sections.packing}` }),
      screen.getByRole('button', { name: `${e.del} Beli eSIM` }),
    ];
    for (const el of lockable) expect(el.matches(':disabled'), el.outerHTML).toBe(true);
    resolve(res(401));
    await screen.findByText(e.errors.auth);
    for (const el of lockable) expect(el.matches(':disabled'), el.outerHTML).toBe(false);
    expect(screen.getByRole('button', { name: e.retry })).toBeTruthy();
  });
});
