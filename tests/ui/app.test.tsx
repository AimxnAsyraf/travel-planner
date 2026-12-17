import { render, screen, cleanup, waitFor, fireEvent } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/ui/App';
import { ErrorBoundary } from '../../src/ui/ErrorBoundary';
import { sampleTrip } from '../../src/model/sample';
import { ms } from '../../src/i18n/ms';

afterEach(cleanup);

const store = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } };
};
const never = (() => new Promise<Response>(() => {})) as unknown as typeof fetch;

describe('ErrorBoundary (m2)', () => {
  it('renders the Malay fallback with a link home when a child throws', () => {
    const Boom = () => { throw new Error('boom'); };
    render(<ErrorBoundary><Boom /></ErrorBoundary>);
    expect(screen.getByText(ms.crash)).toBeTruthy();
    const home = screen.getByText(ms.crashHome);
    expect(home.getAttribute('href')).toBe('/');
    expect(home.classList.contains('btn')).toBe(true);
  });

  it('renders children when nothing throws', () => {
    render(<ErrorBoundary><p>ok</p></ErrorBoundary>);
    expect(screen.getByText('ok')).toBeTruthy();
  });

  it('catches a view crash inside the App instead of blanking the page', () => {
    const bad = { ...structuredClone(sampleTrip), stops: [{ ...sampleTrip.stops[0], from: '10/1/2027' }] };
    render(<App initial={{ trip: bad, stale: false }} fetchFn={never} storage={store()} url="/" />);
    expect(screen.getByText(ms.crash)).toBeTruthy();
  });
});

describe('First visit loading (m5)', () => {
  it('shows the loading message, not the empty message, while the first fetch runs', () => {
    render(<App initial={{ trip: null, stale: false }} fetchFn={never} storage={store()} url="/" />);
    expect(screen.getByText(ms.loading)).toBeTruthy();
    expect(screen.queryByText(ms.empty)).toBeNull();
  });

  it('after a failed first fetch shows the empty message and a retry that loads the trip', async () => {
    let calls = 0;
    const f = vi.fn(async () => {
      calls += 1;
      if (calls === 1) throw new Error('offline');
      return new Response(JSON.stringify(sampleTrip), { status: 200 });
    }) as unknown as typeof fetch;
    render(<App initial={{ trip: null, stale: false }} fetchFn={f} storage={store()} url="/" />);
    expect(await screen.findByText(ms.empty)).toBeTruthy();
    expect(screen.queryByText(ms.loading)).toBeNull();
    const retry = screen.getByRole('button', { name: ms.retry });
    expect(retry.classList.contains('btn')).toBe(true);
    fireEvent.click(retry);
    await waitFor(() => expect(screen.getByText(ms.overview.title)).toBeTruthy());
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('shows loading again while a retry is running', async () => {
    let calls = 0;
    const f = vi.fn(() => {
      calls += 1;
      return calls === 1 ? Promise.resolve(new Response('', { status: 404 })) : new Promise<Response>(() => {});
    }) as unknown as typeof fetch;
    render(<App initial={{ trip: null, stale: false }} fetchFn={f} storage={store()} url="/" />);
    fireEvent.click(await screen.findByRole('button', { name: ms.retry }));
    expect(await screen.findByText(ms.loading)).toBeTruthy();
  });

  it('does not show loading when a cached trip exists', () => {
    render(<App initial={{ trip: sampleTrip, stale: false }} fetchFn={never} storage={store()} url="/" />);
    expect(screen.queryByText(ms.loading)).toBeNull();
    expect(screen.getByText(ms.overview.title)).toBeTruthy();
  });

  it('keeps the editor reachable while loading', () => {
    const st = store();
    st.setItem('publishSecret', 'k');
    render(<App initial={{ trip: null, stale: false }} fetchFn={never} storage={st} url="/edit" />);
    expect(screen.getByText(ms.editor.noTrip)).toBeTruthy();
  });
});
