import { render, screen, cleanup } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { Day } from '../../src/ui/views/Day';
import { BookingTaxiCard, TaxiCard } from '../../src/ui/views/TaxiCard';
import { App } from '../../src/ui/App';
import type { Trip } from '../../src/model/types';
import { sampleTrip } from '../../src/model/sample';
import { amapUrl } from '../../src/nav/amap';
import { ms } from '../../src/i18n/ms';

afterEach(cleanup);

describe('Day', () => {
  it('lists items in sortItems order with amap and taxi links', () => {
    const trip = structuredClone(sampleTrip);
    trip.days[0].items.reverse(); // 18:30 first in data; must render 14:00 first
    render(<Day trip={trip} date="2027-01-10" />);
    const titles = screen.getAllByTestId('item-title').map((e) => e.textContent);
    expect(titles).toEqual(['Daftar masuk hotel', 'Makan malam hotpot']);
    const amap = screen.getAllByText(ms.day.openAmap) as HTMLAnchorElement[];
    expect(amap[0].getAttribute('href')).toBe(amapUrl(sampleTrip.days[0].items[0].place!));
    expect(amap[0].getAttribute('target')).toBe('_blank');
    expect(amap[0].getAttribute('rel')).toBe('noopener');
    const taxi = screen.getAllByText(ms.day.taxi) as HTMLAnchorElement[];
    expect(taxi[0].getAttribute('href')).toBe('/teksi/2027-01-10/i1');
    expect(screen.getByText('成都酒店')).toBeTruthy();
  });

  it('has a back link to all days and the date as the page heading', () => {
    render(<Day trip={sampleTrip} date="2027-01-10" />);
    expect(screen.getByRole('link', { name: ms.day.allDays }).getAttribute('href')).toBe('/');
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toContain('10');
    expect(document.querySelector('.page-head .kicker')!.textContent).toBe('Chengdu 成都');
  });

  it('keeps line breaks in notes', () => {
    const trip = structuredClone(sampleTrip);
    trip.days[0].items[0].notes = 'Naik di: A\nTurun di: B';
    const { container } = render(<Day trip={trip} date="2027-01-10" />);
    const notes = container.querySelector('.item-notes') as HTMLElement;
    expect(notes.querySelectorAll('br').length).toBe(1);
    expect(notes.textContent).toBe('Naik di: ATurun di: B');
  });

  it('links booking items to the bookings page', () => {
    render(<Day trip={sampleTrip} date="2027-01-10" />);
    const l = screen.getByText(ms.day.viewBooking);
    expect(l.getAttribute('href')).toBe('/tempahan#booking-b1');
  });

  it('lists every day for jumping between them, marking the current one', () => {
    render(<Day trip={sampleTrip} date="2027-01-10" />);
    const jump = screen.getByRole('navigation', { name: ms.day.otherDays });
    const links = [...jump.querySelectorAll('a')];
    expect(links.map((l) => l.getAttribute('href'))).toEqual(
      [...sampleTrip.days].map((d) => d.date).sort().map((d) => `/hari/${d}`),
    );
    expect(jump.querySelector('[aria-current="page"]')!.getAttribute('href')).toBe('/hari/2027-01-10');
  });

  it('shows not-found for unknown date', () => {
    render(<Day trip={sampleTrip} date="2030-01-01" />);
    expect(screen.getByText(ms.day.notFound)).toBeTruthy();
  });
});

describe('TaxiCard', () => {
  it('shows big Chinese text at >= 48px with address beneath', () => {
    render(<TaxiCard trip={sampleTrip} date="2027-01-10" itemId="i1" />);
    const big = screen.getByTestId('taxi-big');
    expect(big.textContent).toBe('成都酒店');
    expect(parseFloat(big.style.fontSize)).toBeGreaterThanOrEqual(3); // rem
    expect(parseFloat(big.style.fontSize) * 16).toBeGreaterThanOrEqual(48);
    expect(screen.getByText('成都市锦江区春熙路1号')).toBeTruthy();
    expect(screen.queryByText(ms.noChineseName)).toBeNull();
    expect(screen.getByText(ms.taxi.back).getAttribute('href')).toBe('/hari/2027-01-10');
  });

  it('warns when the place has no Chinese name', () => {
    render(<TaxiCard trip={sampleTrip} date="2027-01-10" itemId="i2" />);
    expect(screen.getByTestId('taxi-big').textContent).toBe('Local hotpot place');
    expect(screen.getByText(ms.noChineseName)).toBeTruthy();
  });

  it('shows not-found for unknown item', () => {
    render(<TaxiCard trip={sampleTrip} date="2027-01-10" itemId="zzz" />);
    expect(screen.getByText(ms.day.notFound)).toBeTruthy();
  });
});

describe('Day place details (I4, m8)', () => {
  it('shows the Chinese address under the place name', () => {
    render(<Day trip={sampleTrip} date="2027-01-10" />);
    expect(screen.getByText('成都市锦江区春熙路1号')).toBeTruthy();
  });

  it('shows the time range when an end time is set', () => {
    render(<Day trip={sampleTrip} date="2027-01-11" />);
    expect(screen.getByText('09:00–12:00')).toBeTruthy();
  });

  it('shows a lone time when there is no end time', () => {
    render(<Day trip={sampleTrip} date="2027-01-10" />);
    expect(screen.getByText('14:00')).toBeTruthy();
  });
});

const spaced = (): Trip => {
  const t = structuredClone(sampleTrip);
  t.bookings[0].id = 'b 1';
  t.bookings[0].place = { name: 'Chengdu Hotel', nameZh: '成都酒店', addressZh: '成都市锦江区春熙路1号', city: 'Chengdu' };
  t.days[0].items[0].id = 'i 1';
  t.days[0].items[0].bookingId = 'b 1';
  return t;
};
const never = (() => new Promise<Response>(() => {})) as unknown as typeof fetch;
const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } };
};

describe('ids in URLs are encoded (m3)', () => {
  it('Day encodes item and booking ids in links', () => {
    render(<Day trip={spaced()} date="2027-01-10" />);
    expect(screen.getAllByText(ms.day.taxi)[0].getAttribute('href')).toBe('/teksi/2027-01-10/i%201');
    expect(screen.getByText(ms.day.viewBooking).getAttribute('href')).toBe('/tempahan#booking-b%201');
  });

  it('the router decodes an encoded item id once for the taxi card', () => {
    render(<App initial={{ trip: spaced(), stale: false }} fetchFn={never} storage={mem()} url="/teksi/2027-01-10/i%201" />);
    expect(screen.getByTestId('taxi-big').textContent).toBe('成都酒店');
  });

  it('the router decodes an encoded booking id for the booking taxi card', () => {
    render(<App initial={{ trip: spaced(), stale: false }} fetchFn={never} storage={mem()} url="/kad-teksi/b%201" />);
    expect(screen.getByTestId('taxi-big').textContent).toBe('成都酒店');
  });
});

describe('BookingTaxiCard (I4)', () => {
  it('shows the booking place in big Chinese with its address and a way back', () => {
    render(<BookingTaxiCard trip={spaced()} bookingId="b 1" />);
    expect(screen.getByTestId('taxi-big').textContent).toBe('成都酒店');
    expect(screen.getByText('成都市锦江区春熙路1号')).toBeTruthy();
    const back = screen.getByText(ms.taxi.backBookings);
    expect(back.getAttribute('href')).toBe('/tempahan#booking-b%201');
    expect(back.classList.contains('btn')).toBe(true);
  });

  it('warns when the booking place has no Chinese name', () => {
    const t = spaced();
    t.bookings[0].place = { name: 'Some Hostel', city: 'Chengdu' };
    render(<BookingTaxiCard trip={t} bookingId="b 1" />);
    expect(screen.getByTestId('taxi-big').textContent).toBe('Some Hostel');
    expect(screen.getByText(ms.noChineseName)).toBeTruthy();
  });

  it('shows not-found for an unknown booking or one without a place', () => {
    render(<BookingTaxiCard trip={sampleTrip} bookingId="b1" />);
    expect(screen.getByText(ms.day.notFound)).toBeTruthy();
    cleanup();
    render(<BookingTaxiCard trip={sampleTrip} bookingId="zzz" />);
    expect(screen.getByText(ms.day.notFound)).toBeTruthy();
  });
});
