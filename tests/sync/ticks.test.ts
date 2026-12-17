import { describe, it, expect, beforeEach } from 'vitest';
import { getTicks, toggleTick } from '../../src/sync/ticks';

beforeEach(() => localStorage.clear());

describe('ticks', () => {
  it('starts empty and toggles on/off', () => {
    expect(getTicks(localStorage, 'checklist').size).toBe(0);
    expect([...toggleTick(localStorage, 'checklist', 'a')]).toEqual(['a']);
    expect(toggleTick(localStorage, 'checklist', 'a').size).toBe(0);
  });
  it('persists per list', () => {
    toggleTick(localStorage, 'checklist', 'a');
    toggleTick(localStorage, 'packing', 'b');
    expect([...getTicks(localStorage, 'checklist')]).toEqual(['a']);
    expect([...getTicks(localStorage, 'packing')]).toEqual(['b']);
    expect(JSON.parse(localStorage.getItem('ticks:packing')!)).toEqual(['b']);
  });
  it('treats unparseable value as empty', () => {
    localStorage.setItem('ticks:checklist', '{not json');
    expect(getTicks(localStorage, 'checklist').size).toBe(0);
    localStorage.setItem('ticks:checklist', '{"a":1}');
    expect(getTicks(localStorage, 'checklist').size).toBe(0);
  });
});
