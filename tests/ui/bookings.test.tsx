import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Bookings } from '../../src/ui/views/Bookings';
import { sampleTrip } from '../../src/model/sample';
import { amapUrl } from '../../src/nav/amap';
import { ms } from '../../src/i18n/ms';
import type { Trip } from '../../src/model/types';

const origScroll = Element.prototype.scrollIntoView;
beforeEach(() => { Element.prototype.scrollIntoView = origScroll; });
afterEach(() => { cleanup(); Element.prototype.scrollIntoView = origScroll; location.hash = ''; vi.restoreAllMocks(); });

const trip = (): Trip => {
  const t = structuredClone(sampleTrip);
  t.bookings = [
    { id: 'h2', kind: 'hotel', title: 'Hotel B', at: '2027-01-12T14:00:00+08:00' },
    { id: 'h0', kind: 'hotel', title: 'Hotel Undated' },
    { id: 'h1', kind: 'hotel', title: 'Hotel A', ref: 'ABC123', at: '2027-01-10T14:00:00+08:00',
      place: { name: 'Hotel A', nameZh: '成都酒店', city: 'Chengdu' }, url: 'https://example.com/b', notes: 'Bawa pasport' },
    { id: 'f1', kind: 'penerbangan', title: 'KUL-CTU', at: '2027-01-09T08:00:00+08:00' },
    { id: 'k1', kind: 'tiket', title: 'Panda' },
  ];
  return t;
};

describe('Bookings', () => {
  it('groups by kind in order and sorts by at, undated last', () => {
    render(<Bookings trip={trip()} />);
    const heads = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(heads).toEqual([ms.bookings.kinds.penerbangan, ms.bookings.kinds.hotel, ms.bookings.kinds.tiket]);
    const titles = Array.from(document.querySelectorAll('article strong')).map((e) => e.textContent);
    expect(titles).toEqual(['KUL-CTU', 'Hotel A', 'Hotel B', 'Hotel Undated', 'Panda']);
  });

  it('shows details, amap and external links, with article ids', () => {
    render(<Bookings trip={trip()} />);
    expect(document.getElementById('booking-h1')).toBeTruthy();
    expect(screen.getByText('ABC123').style.fontFamily).toContain('monospace');
    expect(screen.getByText('Bawa pasport')).toBeTruthy();
    expect(screen.getByText('成都酒店')).toBeTruthy();
    const amap = screen.getByText(ms.day.openAmap);
    expect(amap.getAttribute('href')).toBe(amapUrl(trip().bookings[2].place!));
    const ext = screen.getByText(ms.bookings.openLink);
    expect(ext.getAttribute('href')).toBe('https://example.com/b');
    expect(ext.classList.contains('btn')).toBe(true);
    expect(amap.classList.contains('btn')).toBe(true);
    expect(ext.getAttribute('target')).toBe('_blank');
    expect(ext.getAttribute('rel')).toBe('noopener');
    const expected = new Intl.DateTimeFormat('ms-MY', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Shanghai' })
      .format(new Date('2027-01-10T14:00:00+08:00'));
    expect(screen.getByText(expected)).toBeTruthy();
  });

  it('copies the ref and shows Disalin', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Bookings trip={trip()} />);
    fireEvent.click(screen.getByText(ms.bookings.copy));
    expect(writeText).toHaveBeenCalledWith('ABC123');
    await waitFor(() => expect(screen.getByText(ms.bookings.copied)).toBeTruthy());
  });

  it('scrolls to the booking in the hash', () => {
    const spy = vi.fn();
    Element.prototype.scrollIntoView = spy;
    location.hash = '#booking-h1';
    render(<Bookings trip={trip()} />);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.contexts[0]).toBe(document.getElementById('booking-h1'));
  });

  it('renders an unparseable at as raw text and sorts it after dated bookings', () => {
    const t = trip();
    t.bookings = [
      { id: 'x1', kind: 'hotel', title: 'Hotel TBC', at: 'TBC' },
      { id: 'x2', kind: 'hotel', title: 'Hotel Dated', at: '2027-01-12T14:00:00+08:00' },
    ];
    render(<Bookings trip={t} />);
    expect(screen.getByText('TBC')).toBeTruthy();
    const titles = Array.from(document.querySelectorAll('article strong')).map((e) => e.textContent);
    expect(titles).toEqual(['Hotel Dated', 'Hotel TBC']);
  });

  it('shows empty state', () => {
    const t = trip(); t.bookings = [];
    render(<Bookings trip={t} />);
    expect(screen.getByText(ms.bookings.empty)).toBeTruthy();
  });
});
