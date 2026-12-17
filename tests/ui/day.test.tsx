import { render, screen, cleanup } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { Day } from '../../src/ui/views/Day';
import { TaxiCard } from '../../src/ui/views/TaxiCard';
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

  it('links booking items to the bookings page', () => {
    render(<Day trip={sampleTrip} date="2027-01-10" />);
    const l = screen.getByText(ms.day.viewBooking);
    expect(l.getAttribute('href')).toBe('/tempahan#booking-b1');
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
