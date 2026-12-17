import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Editor } from '../../src/ui/views/Editor';
import { sampleTrip } from '../../src/model/sample';
import { getDraft, saveDraft } from '../../src/sync/store';
import { ms } from '../../src/i18n/ms';
import type { Trip } from '../../src/model/types';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const e = ms.editor;
const trip = (): Trip => structuredClone(sampleTrip);
const withSecret = () => localStorage.setItem('publishSecret', 'rahsia');
const res = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status });
const fx = (r: Response | Error) => vi.fn(async () => { if (r instanceof Error) throw r; return r; }) as unknown as typeof fetch;

async function addChecklist(text: string) {
  fireEvent.click(screen.getByRole('button', { name: `${e.add} ${e.sections.checklist}` }));
  fireEvent.input(screen.getByLabelText(e.f.text), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: e.save }));
}

describe('Editor gate and empty states', () => {
  it('asks for the publish secret and stores it trimmed', () => {
    render(<Editor trip={trip()} storage={localStorage} />);
    fireEvent.input(screen.getByLabelText(e.secretLabel), { target: { value: '  kunci  ' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    expect(localStorage.getItem('publishSecret')).toBe('kunci');
    expect(screen.queryByLabelText(e.secretLabel)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: e.changeSecret }));
    expect(localStorage.getItem('publishSecret')).toBeNull();
    expect(screen.getByLabelText(e.secretLabel)).toBeTruthy();
  });

  it('shows the no-trip message when nothing is published or drafted', () => {
    withSecret();
    render(<Editor trip={null} storage={localStorage} />);
    expect(screen.getByText(e.noTrip)).toBeTruthy();
  });

  it('edits an existing draft even with no published trip', () => {
    withSecret();
    saveDraft(localStorage, trip());
    render(<Editor trip={null} storage={localStorage} />);
    expect(screen.getByText(e.draftBar)).toBeTruthy();
  });
});

describe('Editor drafting', () => {
  it('adding a checklist item creates a draft and shows it', async () => {
    withSecret();
    render(<Editor trip={trip()} storage={localStorage} />);
    expect(getDraft(localStorage)).toBeNull();
    expect(screen.queryByText(e.draftBar)).toBeNull();
    await addChecklist('Beli eSIM');
    expect(screen.getByText('Beli eSIM')).toBeTruthy();
    expect(screen.getByText(e.draftBar)).toBeTruthy();
    expect(getDraft(localStorage)!.checklist.some((c) => c.text === 'Beli eSIM')).toBe(true);
  });

  it('adds a day item with a place through nested forms', () => {
    withSecret();
    render(<Editor trip={trip()} storage={localStorage} />);
    const day = screen.getByText('2027-01-10').closest('.item') as HTMLElement;
    fireEvent.click(within(day).getByRole('button', { name: `${e.add} ${e.items}` }));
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
    withSecret();
    render(<Editor trip={trip()} storage={localStorage} />);
    const day = screen.getByText('2027-01-10').closest('.item') as HTMLElement;
    fireEvent.click(within(day).getByRole('button', { name: `${e.add} ${e.items}` }));
    fireEvent.input(screen.getByLabelText(e.f.title), { target: { value: 'Laluan' } });
    const notes = screen.getByLabelText(e.f.notes);
    expect(notes.tagName).toBe('TEXTAREA');
    fireEvent.input(notes, { target: { value: 'Naik di: A\nTurun di: B' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    expect(getDraft(localStorage)!.days[0].items.at(-1)!.notes).toBe('Naik di: A\nTurun di: B');
  });

  it('rejects a bad expense amount and saves a good one', () => {
    withSecret();
    const t = trip();
    t.expenses = [{ id: 'x1', date: '2027-01-10', title: 'Makan malam', amountFen: 12050, paidBy: 't1' }];
    render(<Editor trip={t} storage={localStorage} />);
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

describe('Draft bar', () => {
  const setup = async (fetchFn: typeof fetch, onPublished = vi.fn()) => {
    withSecret();
    render(<Editor trip={trip()} storage={localStorage} fetchFn={fetchFn} onPublished={onPublished} />);
    await addChecklist('Beli eSIM');
    return onPublished;
  };
  const clickPublish = () => fireEvent.click(screen.getByRole('button', { name: e.publish }));

  it.each([
    ['auth', res(401), e.errors.auth],
    ['conflict', res(409, { version: 9 }), e.errors.conflict],
    ['offline', new Error('x'), e.errors.offline],
  ] as const)('maps %s and keeps the draft', async (_n, r, msg) => {
    await setup(fx(r));
    clickPublish();
    await waitFor(() => expect(screen.getByText(msg)).toBeTruthy());
    expect(getDraft(localStorage)).not.toBeNull();
  });

  it('lists server validation errors and keeps the draft', async () => {
    await setup(fx(res(422, { errors: ['days[0].date: bad'] })));
    clickPublish();
    await waitFor(() => expect(screen.getByText('days[0].date: bad')).toBeTruthy());
    expect(screen.getByText(e.invalid)).toBeTruthy();
    expect(getDraft(localStorage)).not.toBeNull();
  });

  it('shows the status for non-array invalid details', async () => {
    await setup(fx(res(400)));
    clickPublish();
    await waitFor(() => expect(screen.getByText('400')).toBeTruthy());
    expect(getDraft(localStorage)).not.toBeNull();
  });

  it('shows a server error (5xx) as the offline message (m4)', async () => {
    await setup(fx(res(500)));
    clickPublish();
    expect(await screen.findByText(e.errors.offline)).toBeTruthy();
    expect(screen.queryByText(e.invalid)).toBeNull();
    expect(getDraft(localStorage)).not.toBeNull();
  });

  it('fails local validation without a network call', async () => {
    const f = fx(res(200));
    await setup(f);
    await addChecklist('');
    clickPublish();
    expect(await screen.findByText(e.invalid)).toBeTruthy();
    expect((f as any).mock.calls).toHaveLength(0);
    expect(getDraft(localStorage)).not.toBeNull();
  });

  it('success hides the bar, clears the draft and notifies', async () => {
    const published = { ...trip(), version: 2, checklist: [{ id: 'z', text: 'Beli eSIM' }] };
    const onPublished = await setup(fx(res(200, published)));
    clickPublish();
    await waitFor(() => expect(onPublished).toHaveBeenCalledWith(published));
    expect(screen.queryByText(e.draftBar)).toBeNull();
    expect(getDraft(localStorage)).toBeNull();
    expect(screen.getByText(e.published)).toBeTruthy();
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
    clickPublish();
    fireEvent.click(await screen.findByRole('button', { name: e.rebase }));
    await waitFor(() => expect(screen.queryByText(e.errors.conflict)).toBeNull());
    expect(getDraft(localStorage)!.version).toBe(7);
    expect(getDraft(localStorage)!.checklist.some((c) => c.text === 'Beli eSIM')).toBe(true);
    clickPublish();
    await waitFor(() => expect(onPublished).toHaveBeenCalled());
    const puts = calls.filter((c) => c[1]?.method === 'PUT');
    expect(JSON.parse(puts[1][1].body).baseVersion).toBe(7);
  });

  it('shows the offline message when rebase cannot reach the server', async () => {
    const f = vi.fn(async (_u: any, init?: any) => { if (init?.method === 'PUT') return res(409, {}); throw new Error('x'); }) as unknown as typeof fetch;
    await setup(f);
    clickPublish();
    fireEvent.click(await screen.findByRole('button', { name: e.rebase }));
    expect(await screen.findByText(e.errors.offline)).toBeTruthy();
  });

  it('discard asks for confirmation first', async () => {
    await setup(fx(res(200)));
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    fireEvent.click(screen.getByRole('button', { name: e.discard }));
    expect(confirm).toHaveBeenCalledWith(e.confirmDiscard);
    expect(getDraft(localStorage)).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: e.discard }));
    expect(getDraft(localStorage)).toBeNull();
    expect(screen.queryByText(e.draftBar)).toBeNull();
    expect(screen.queryByText('Beli eSIM')).toBeNull();
    confirm.mockRestore();
  });
});

describe('Section row identity', () => {
  it('deleting a row above an open form does not corrupt the others', () => {
    withSecret();
    const t = trip();
    t.checklist = [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<Editor trip={t} storage={localStorage} />);
    fireEvent.click(screen.getByRole('button', { name: `${e.edit} B` }));
    fireEvent.input(screen.getByLabelText(e.f.text), { target: { value: 'B2' } });
    fireEvent.click(screen.getByRole('button', { name: `${e.del} A` }));
    expect(confirm).toHaveBeenCalledWith(e.confirmDelete);
    expect(screen.queryByLabelText(e.f.text)).toBeNull();
    expect(getDraft(localStorage)!.checklist.map((c) => c.text)).toEqual(['B', 'C']);
    confirm.mockRestore();
  });

  it('keeps the form on the right row when an earlier row is deleted without confirm', () => {
    withSecret();
    const t = trip();
    t.checklist = [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<Editor trip={t} storage={localStorage} />);
    fireEvent.click(screen.getByRole('button', { name: `${e.edit} B` }));
    fireEvent.click(screen.getByRole('button', { name: `${e.del} A` }));
    expect(getDraft(localStorage)).toBeNull();
    expect((screen.getByLabelText(e.f.text) as HTMLInputElement).value).toBe('B');
    confirm.mockRestore();
  });
});

describe('Day dates are unique (I2)', () => {
  it('refuses a date already used by another day, keeps editing its own date', () => {
    withSecret();
    render(<Editor trip={trip()} storage={localStorage} />);
    fireEvent.click(screen.getByRole('button', { name: `${e.edit} 2027-01-11` }));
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
    withSecret();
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
    withSecret();
    let resolve!: (r: Response) => void;
    const f = vi.fn(() => new Promise<Response>((r) => { resolve = r; })) as unknown as typeof fetch;
    render(<Editor trip={trip()} storage={localStorage} fetchFn={f} />);
    await addChecklist('Beli eSIM');
    fireEvent.click(screen.getByRole('button', { name: `${e.edit} Pasang eSIM` }));
    fireEvent.click(screen.getByRole('button', { name: e.publish }));
    await waitFor(() => expect((f as any).mock.calls).toHaveLength(1));
    const lockable = [
      screen.getByLabelText(e.f.text),
      screen.getByRole('button', { name: e.save }),
      screen.getByRole('button', { name: e.changeSecret }),
      screen.getByRole('button', { name: `${e.add} ${e.sections.stops}` }),
      screen.getByRole('button', { name: `${e.del} Beli eSIM` }),
    ];
    for (const el of lockable) expect(el.matches(':disabled'), el.outerHTML).toBe(true);
    expect(screen.getByRole('button', { name: e.publish }).matches(':disabled')).toBe(true);
    resolve(res(401));
    await screen.findByText(e.errors.auth);
    for (const el of lockable) expect(el.matches(':disabled'), el.outerHTML).toBe(false);
  });
});
