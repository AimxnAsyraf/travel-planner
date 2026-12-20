import { render, screen, cleanup, fireEvent } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Editor } from '../../src/ui/views/Editor';
import { Bookings } from '../../src/ui/views/Bookings';
import { Lists } from '../../src/ui/views/Lists';
import { Guide } from '../../src/ui/views/Guide';
import { Day } from '../../src/ui/views/Day';
import { navFor } from '../../src/ui/App';
import { CHENGDU_GUIDE } from '../../src/guide/chengdu';
import { sampleTrip } from '../../src/model/sample';
import { getDraft } from '../../src/sync/store';
import { validateTrip } from '../../src/model/validate';
import { ms } from '../../src/i18n/ms';
import type { Trip } from '../../src/model/types';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const e = ms.editor;
const s = e.sections;
const trip = (): Trip => structuredClone(sampleTrip);
const addButtons = () => screen.queryAllByRole('button', { name: new RegExp(`^${e.add} `) }).map((b) => b.getAttribute('aria-label')).filter((l) => l !== `${e.add} ${e.sections.items}`);

describe('Editor scopes', () => {
  it.each([
    ['perjalanan', [s.stops, s.days]],
    ['tempahan', [s.bookings]],
    ['bajet', [s.expenses]],
    ['senarai', [s.checklist, s.packing]],
    ['panduan', [s.guide]],
  ] as const)('%s shows only its own sections', (scope, sections) => {
    render(<Editor scope={scope} trip={trip()} storage={localStorage} />);
    expect(addButtons()).toEqual(sections.map((x) => `${e.add} ${x}`));
  });

  it('only the trip scope edits the title and travellers', () => {
    render(<Editor scope="tempahan" trip={trip()} storage={localStorage} />);
    expect(screen.queryByRole('button', { name: `${e.edit} ${s.trip}` })).toBeNull();
    cleanup();
    render(<Editor scope="perjalanan" trip={trip()} storage={localStorage} />);
    expect(screen.getByRole('button', { name: `${e.edit} ${s.trip}` })).toBeTruthy();
  });

  it('names the page and links back to it; unknown scopes open the trip editor', () => {
    render(<Editor scope="tempahan" trip={trip()} storage={localStorage} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(e.titleFor(ms.nav.bookings));
    expect(screen.getByRole('link', { name: ms.nav.bookings }).getAttribute('href')).toBe('/tempahan');
    cleanup();
    render(<Editor scope="nope" trip={trip()} storage={localStorage} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(e.titleFor(ms.nav.trip));
  });

  it('keeps the page tab highlighted while editing it', () => {
    expect(navFor('/edit/tempahan')).toBe('/tempahan');
    expect(navFor('/edit/panduan')).toBe('/panduan');
    expect(navFor('/edit')).toBe('/');
  });
});

describe('Sunting button on every page', () => {
  const href = () => screen.getByRole('link', { name: ms.overview.edit }).getAttribute('href');
  it('links each page to its own editor', () => {
    render(<Bookings trip={trip()} />); expect(href()).toBe('/edit/tempahan'); cleanup();
    render(<Lists trip={trip()} storage={localStorage} />); expect(href()).toBe('/edit/senarai'); cleanup();
    render(<Guide trip={trip()} />); expect(href()).toBe('/edit/panduan'); cleanup();
    render(<Day trip={trip()} date="2027-01-10" />); expect(href()).toBe('/edit/perjalanan');
  });
});

describe('Guide editing', () => {
  it('starts from the built-in guide and stores it in the trip on the first change', () => {
    render(<Editor scope="panduan" trip={trip()} storage={localStorage} />);
    expect(screen.getByText(CHENGDU_GUIDE[0].place.name)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: `${e.add} ${s.guide}` }));
    fireEvent.input(screen.getByLabelText(e.f.name), { target: { value: 'Kedai Mi Lembu' } });
    fireEvent.input(screen.getByLabelText(e.f.url), { target: { value: 'ftp://x' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    expect(screen.getByText(e.badUrl)).toBeTruthy();
    fireEvent.input(screen.getByLabelText(e.f.url), { target: { value: 'https://example.com/mi' } });
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    const guide = getDraft(localStorage)!.guide!;
    expect(guide).toHaveLength(CHENGDU_GUIDE.length + 1);
    expect(guide.at(-1)).toMatchObject({ kind: 'halal', place: { name: 'Kedai Mi Lembu', city: 'Chengdu' }, source: { label: 'https://example.com/mi', url: 'https://example.com/mi' } });
    expect(validateTrip(getDraft(localStorage)).ok).toBe(true);
  });

  it('requires a place name', () => {
    render(<Editor scope="panduan" trip={trip()} storage={localStorage} />);
    fireEvent.click(screen.getByRole('button', { name: `${e.add} ${s.guide}` }));
    fireEvent.click(screen.getByRole('button', { name: e.save }));
    expect(screen.getByText(e.needName)).toBeTruthy();
    expect(getDraft(localStorage)).toBeNull();
  });

  it('the page shows the edited guide instead of the built-in one', () => {
    const t = trip();
    t.guide = [{ id: 'g1', kind: 'tempat', place: { name: 'Taman Kecil', city: 'Chengdu' } }];
    render(<Guide trip={t} />);
    fireEvent.click(screen.getByText(ms.guide.tabs.places));
    expect(screen.getByText('Taman Kecil')).toBeTruthy();
    expect(screen.queryByText(CHENGDU_GUIDE.find((g) => g.kind === 'tempat')!.place.name)).toBeNull();
    expect(document.querySelector('.guide-source')).toBeNull();
  });
});

describe('guide validation', () => {
  const errs = (t: unknown) => { const r = validateTrip(t); return r.ok ? [] : r.errors; };
  it('accepts a trip without a guide and rejects bad entries', () => {
    expect(errs(trip())).toEqual([]);
    const t = trip() as any;
    t.guide = [
      { id: 'g1', kind: 'pasar', place: { name: 'X', city: 'C' } },
      { id: 'g1', kind: 'halal', place: { name: '', city: 'C' }, source: { label: 'S', url: 'nope' } },
    ];
    const out = errs(t).join('\n');
    expect(out).toContain('guide[0].kind');
    expect(out).toContain('guide[1].place.name');
    expect(out).toContain('guide[1].source.url');
    expect(out).toContain('guide[1].id: duplicate');
  });
});
