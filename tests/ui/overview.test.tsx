import { render, screen, within, cleanup, waitFor, fireEvent } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../src/ui/App';
import { Overview } from '../../src/ui/views/Overview';
import { sampleTrip } from '../../src/model/sample';
import { ms } from '../../src/i18n/ms';

afterEach(cleanup);

const store = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } };
};

describe('Overview', () => {
  it('lists stops by start date and days by date, without mutating the trip (I5)', () => {
    const t = structuredClone(sampleTrip);
    t.stops.reverse();
    t.days.reverse();
    const before = JSON.stringify(t);
    render(<Overview trip={t} now={new Date('2026-12-01T00:00:00Z')} />);
    const stops = Array.from(document.querySelectorAll('[data-testid^="stop-"]')).map((e) => e.getAttribute('data-testid'));
    expect(stops).toEqual(['stop-s1', 'stop-s2']);
    const hrefs = Array.from(document.querySelectorAll('a.day-row')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/hari/2027-01-10', '/hari/2027-01-11', '/hari/2027-01-13']);
    expect(JSON.stringify(t)).toBe(before);
  });


  it('groups days under each stop with city and cityZh', () => {
    render(<Overview trip={sampleTrip} now={new Date('2026-12-01T00:00:00Z')} />);
    const s1 = screen.getByTestId('stop-s1');
    const s2 = screen.getByTestId('stop-s2');
    expect(s1.textContent).toContain('Chengdu');
    expect(s1.textContent).toContain('成都');
    expect(s2.textContent).toContain('重庆');
    expect(within(s1).getAllByRole('link')).toHaveLength(2);
    expect(within(s2).getAllByRole('link')).toHaveLength(1);
    expect(within(s1).getAllByRole('link')[0].getAttribute('href')).toBe('/hari/2027-01-10');
  });

  it('highlights today when within the trip (Shanghai date)', () => {
    // 2027-01-10 17:00Z is already 2027-01-11 01:00 in Shanghai.
    render(<Overview trip={sampleTrip} now={new Date('2027-01-10T17:00:00Z')} />);
    expect(document.querySelectorAll('.day-row.today')).toHaveLength(1);
    expect(document.querySelector('.day-row.today')!.getAttribute('href')).toBe('/hari/2027-01-11');
  });

  it('summarises each day with its first item, time and count', () => {
    render(<Overview trip={sampleTrip} now={new Date('2026-12-01T00:00:00Z')} />);
    const row = document.querySelector('a.day-row[href="/hari/2027-01-10"]') as HTMLElement;
    expect(row.textContent).toContain('Daftar masuk hotel');
    expect(row.textContent).toContain('14:00');
    expect(row.textContent).toContain(ms.overview.items(2));
    expect(row.textContent).toContain('10');
  });

  it('counts down before the trip and numbers the day during it', () => {
    const { unmount } = render(<Overview trip={sampleTrip} now={new Date('2026-12-01T00:00:00Z')} />);
    expect(screen.getByText(ms.overview.before(40))).toBeTruthy();
    unmount();
    render(<Overview trip={sampleTrip} now={new Date('2027-01-11T04:00:00Z')} />);
    expect(screen.getByText(ms.overview.during(2, 4))).toBeTruthy();
    expect(document.querySelector('.day-row.today')!.textContent).toContain(ms.overview.today);
  });

  it('shows trip stats under the title', () => {
    render(<Overview trip={sampleTrip} now={new Date('2026-12-01T00:00:00Z')} />);
    expect(screen.getByText(ms.overview.stats(2, 3, 4))).toBeTruthy();
  });

  it('links to the editor from the home screen', () => {
    render(<Overview trip={sampleTrip} now={new Date('2026-12-01T00:00:00Z')} />);
    expect(screen.getByRole('link', { name: ms.overview.edit }).getAttribute('href')).toBe('/edit/perjalanan');
  });

  it('highlights nothing outside the trip', () => {
    render(<Overview trip={sampleTrip} now={new Date('2026-12-01T00:00:00Z')} />);
    expect(document.querySelectorAll('.today')).toHaveLength(0);
  });
});

const never = (() => new Promise<Response>(() => {})) as unknown as typeof fetch;
const json = (b: unknown) => new Response(JSON.stringify(b), { status: 200 });

describe('App editor stability', () => {
  it('keeps an open form and typed value when the snapshot arrives', async () => {
    const st = store();
    let resolve!: (r: Response) => void;
    const f = (() => new Promise<Response>((r) => { resolve = r; })) as unknown as typeof fetch;
    render(<App initial={{ trip: sampleTrip, stale: false }} fetchFn={f} storage={st} url="/edit/senarai" />);
    fireEvent.click(screen.getByRole('button', { name: `${ms.editor.add} ${ms.editor.sections.checklist}` }));
    fireEvent.input(screen.getByLabelText(ms.editor.f.text), { target: { value: 'separuh' } });
    resolve(json({ ...sampleTrip, version: 2 }));
    await waitFor(() => expect(st.getItem('trip')).toBeTruthy());
    expect((screen.getByLabelText(ms.editor.f.text) as HTMLInputElement).value).toBe('separuh');
  });
});

describe('App shell', () => {
  it('shows the stale banner', () => {
    render(<App initial={{ trip: sampleTrip, stale: true, cachedAt: '2026-12-16T10:00:00Z' }} fetchFn={never} storage={store()} url="/" />);
    expect(screen.getByRole('status').textContent).toContain('Kemas kini terakhir');
    expect(screen.getByRole('status').textContent).toContain('2026');
  });

  it('shows no banner when fresh and renders bottom nav', () => {
    render(<App initial={{ trip: sampleTrip, stale: false }} fetchFn={never} storage={store()} url="/" />);
    expect(screen.queryByRole('status')).toBeNull();
    const nav = screen.getByRole('navigation', { name: ms.nav.label });
    for (const l of ['Perjalanan', 'Tempahan', 'Bajet', 'Senarai', 'Panduan']) {
      expect(within(nav).getByText(l)).toBeTruthy();
    }
    expect(within(nav).queryByText('Edit')).toBeNull();
  });

  it('marks the current page in the bottom nav', () => {
    render(<App initial={{ trip: sampleTrip, stale: false }} fetchFn={never} storage={store()} url="/tempahan" />);
    const nav = screen.getByRole('navigation', { name: ms.nav.label });
    const current = nav.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0].textContent).toContain('Tempahan');
  });

  it('marks Perjalanan current on a day page', () => {
    render(<App initial={{ trip: sampleTrip, stale: false }} fetchFn={never} storage={store()} url="/hari/2027-01-10" />);
    expect(screen.getByRole('navigation', { name: ms.nav.label }).querySelector('[aria-current="page"]')!.textContent).toContain('Perjalanan');
  });

  it('shows an empty state when there is no trip', async () => {
    const notFound = (async () => new Response('', { status: 404 })) as unknown as typeof fetch;
    render(<App initial={{ trip: null, stale: false }} fetchFn={notFound} storage={store()} url="/" />);
    expect(await screen.findByText(ms.empty)).toBeTruthy();
  });

  it('renders a placeholder for unknown routes', () => {
    render(<App initial={{ trip: sampleTrip, stale: false }} fetchFn={never} storage={store()} url="/nope" />);
    expect(screen.getByText(ms.comingSoon)).toBeTruthy();
  });

  it('shows the cached trip immediately with no banner while fetch is pending', () => {
    render(<App initial={{ trip: sampleTrip, stale: false }} fetchFn={never} storage={store()} url="/" />);
    expect(screen.getByText(ms.overview.title)).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows the banner after a rejected fetch and keeps the trip', async () => {
    const f = (() => Promise.reject(new Error('offline'))) as unknown as typeof fetch;
    render(<App initial={{ trip: sampleTrip, stale: false }} fetchFn={f} storage={store()} url="/" />);
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Kemas kini terakhir'));
    expect(screen.getByText(ms.overview.title)).toBeTruthy();
  });

  it('updates the view when a newer trip arrives', async () => {
    const f = (async () => json({ ...sampleTrip, title: 'Tajuk Baharu' })) as unknown as typeof fetch;
    render(<App initial={{ trip: sampleTrip, stale: false }} fetchFn={f} storage={store()} url="/" />);
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Tajuk Baharu' })).toBeTruthy());
    expect(screen.queryByRole('status')).toBeNull();
  });
});
