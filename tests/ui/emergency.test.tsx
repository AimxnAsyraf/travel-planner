import { render, screen, cleanup } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { Emergency } from '../../src/ui/views/Emergency';
import { sampleTrip } from '../../src/model/sample';
import { amapUrl } from '../../src/nav/amap';
import { ms } from '../../src/i18n/ms';

afterEach(cleanup);

describe('Emergency', () => {
  it('renders built-in numbers first as tel links', () => {
    render(<Emergency trip={sampleTrip} />);
    expect(screen.getByText('110').getAttribute('href')).toBe('tel:110');
    expect(screen.getByText('119').getAttribute('href')).toBe('tel:119');
    expect(screen.getByText('120').getAttribute('href')).toBe('tel:120');
    expect(screen.getByText(ms.emergency.police)).toBeTruthy();
    expect(screen.getByText(ms.emergency.fire)).toBeTruthy();
    expect(screen.getByText(ms.emergency.ambulance)).toBeTruthy();
    const all = Array.from(document.querySelectorAll('a')).map((a) => a.textContent);
    expect(all.indexOf('110')).toBeLessThan(all.indexOf('+86 28 0000 0000'));
  });

  it('renders trip contacts grouped with spaces stripped from tel href', () => {
    const t = structuredClone(sampleTrip);
    t.emergency.push({ id: 'e2', kind: 'kedutaan', label: 'Kedutaan Malaysia', phone: '+86 10 1234 5678', address: 'Beijing Road 1' });
    render(<Emergency trip={t} />);
    expect(screen.getByText('+86 28 0000 0000').getAttribute('href')).toBe('tel:+862800000000');
    expect(screen.getByText(ms.emergency.kinds.hotel)).toBeTruthy();
    expect(screen.getByText(ms.emergency.kinds.kedutaan)).toBeTruthy();
    const link = screen.getByText(ms.day.openAmap);
    expect(link.classList.contains('btn')).toBe(true);
    expect(link.getAttribute('href')).toBe(amapUrl({ name: 'Beijing Road 1', city: '' }));
    expect(screen.getAllByText(ms.day.openAmap)).toHaveLength(1);
  });
});
