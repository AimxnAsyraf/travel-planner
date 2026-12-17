import { describe, it, expect } from 'vitest';
import { todayInChina, sortItems, tripPhase } from '../../src/time/today';
import type { Item } from '../../src/model/types';

const it_ = (id: string, time?: string): Item => ({ id, time, kind: 'lain' as Item['kind'], title: id });

describe('todayInChina', () => {
  it('rolls over to next day at UTC+8', () => {
    expect(todayInChina(new Date('2027-01-04T17:30:00Z'))).toBe('2027-01-05');
    expect(todayInChina(new Date('2027-01-04T15:59:00Z'))).toBe('2027-01-04');
  });
});

describe('sortItems', () => {
  it('timed ascending then untimed in original order, without mutating', () => {
    const input = [it_('u1'), it_('b', '10:00'), it_('u2'), it_('a', '08:30')];
    const out = sortItems(input);
    expect(out.map((i) => i.id)).toEqual(['a', 'b', 'u1', 'u2']);
    expect(input.map((i) => i.id)).toEqual(['u1', 'b', 'u2', 'a']);
  });
});

describe('tripPhase', () => {
  const dates = ['2027-01-17', '2027-01-18', '2027-01-24'];
  it('counts whole days before the first day', () => {
    expect(tripPhase('2026-12-17', dates)).toEqual({ kind: 'before', days: 31 });
    expect(tripPhase('2027-01-16', dates)).toEqual({ kind: 'before', days: 1 });
  });
  it('numbers the day within the trip span, inclusive', () => {
    expect(tripPhase('2027-01-17', dates)).toEqual({ kind: 'during', day: 1, of: 8 });
    expect(tripPhase('2027-01-24', dates)).toEqual({ kind: 'during', day: 8, of: 8 });
  });
  it('reports after the last day, and none without days', () => {
    expect(tripPhase('2027-01-25', dates)).toEqual({ kind: 'after' });
    expect(tripPhase('2027-01-01', [])).toBeNull();
  });
  it('does not depend on input order', () => {
    expect(tripPhase('2027-01-20', ['2027-01-24', '2027-01-17'])).toEqual({ kind: 'during', day: 4, of: 8 });
  });
});
