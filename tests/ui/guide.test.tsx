import { render, screen, cleanup, fireEvent } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { Guide } from '../../src/ui/views/Guide';
import { CHENGDU_GUIDE } from '../../src/guide/chengdu';
import { sampleTrip } from '../../src/model/sample';
import { amapUrl } from '../../src/nav/amap';
import { ms } from '../../src/i18n/ms';

afterEach(cleanup);

describe('Guide', () => {
  it('opens on halal food, mosque first, with Amap links and dated sources', () => {
    render(<Guide trip={sampleTrip} />);
    expect(screen.getByText(ms.guide.halalCaveat)).toBeTruthy();
    const heads = Array.from(document.querySelectorAll('h2')).map((h) => h.textContent);
    expect(heads).toEqual([ms.guide.kinds.masjid, ms.guide.kinds.halal]);
    const mosque = CHENGDU_GUIDE.find((e) => e.kind === 'masjid')!;
    expect(screen.getByText(mosque.place.name)).toBeTruthy();
    const amap = screen.getAllByText(ms.day.openAmap)[0];
    expect(amap.getAttribute('href')).toBe(amapUrl(mosque.place));
    const src = document.querySelector('.guide-source')!;
    expect(src.getAttribute('href')).toBe(mosque.source!.url);
    expect(src.textContent).toContain(mosque.source!.date);
  });

  it('switches to places to visit', () => {
    render(<Guide trip={sampleTrip} />);
    fireEvent.click(screen.getByText(ms.guide.tabs.places));
    expect(screen.queryByText(ms.guide.halalCaveat)).toBeNull();
    expect(screen.getByText(ms.guide.kinds.tempat)).toBeTruthy();
    expect(screen.getByText(ms.guide.kinds.luar)).toBeTruthy();
  });

  it('every entry has a source link and a date', () => {
    for (const e of CHENGDU_GUIDE) {
      expect(e.source!.url).toMatch(/^https:\/\//);
      expect(e.source!.date!.length).toBeGreaterThan(0);
    }
  });

  it('shows the empty message when the trip does not stop in Chengdu', () => {
    const t = structuredClone(sampleTrip);
    t.stops = t.stops.map((s) => ({ ...s, city: 'Kunming', cityZh: '昆明' }));
    render(<Guide trip={t} />);
    expect(screen.getByText(ms.guide.empty)).toBeTruthy();
  });
});
