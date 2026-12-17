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
    await setup(fx(res(500)));
    clickPublish();
    await waitFor(() => expect(screen.getByText('500')).toBeTruthy());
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
