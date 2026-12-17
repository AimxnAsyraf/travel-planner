import { render, screen, within, cleanup } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../src/ui/App';
import { Overview } from '../../src/ui/views/Overview';
import { sampleTrip } from '../../src/model/sample';
import { ms } from '../../src/i18n/ms';

afterEach(cleanup);

describe('Overview', () => {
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

  it('highlights nothing outside the trip', () => {
    render(<Overview trip={sampleTrip} now={new Date('2026-12-01T00:00:00Z')} />);
    expect(document.querySelectorAll('.today')).toHaveLength(0);
  });
});

describe('App shell', () => {
  it('shows the stale banner', () => {
    render(<App initial={{ trip: sampleTrip, stale: true, cachedAt: '2026-12-16T10:00:00Z' }} url="/" />);
    expect(screen.getByRole('status').textContent).toContain('Kemas kini terakhir');
    expect(screen.getByRole('status').textContent).toContain('2026');
  });

  it('shows no banner when fresh and renders bottom nav', () => {
    render(<App initial={{ trip: sampleTrip, stale: false }} url="/" />);
    expect(screen.queryByRole('status')).toBeNull();
    const nav = screen.getByRole('navigation');
    for (const l of ['Perjalanan', 'Tempahan', 'Bajet', 'Senarai', 'Kecemasan']) {
      expect(within(nav).getByText(l)).toBeTruthy();
    }
    expect(within(nav).queryByText('Edit')).toBeNull();
  });

  it('shows an empty state when there is no trip', () => {
    render(<App initial={{ trip: null, stale: false }} url="/" />);
    expect(screen.getByText(ms.empty)).toBeTruthy();
  });

  it('renders a placeholder for not-yet-built routes', () => {
    render(<App initial={{ trip: sampleTrip, stale: false }} url="/senarai" />);
    expect(screen.getByText(ms.comingSoon)).toBeTruthy();
  });
});
