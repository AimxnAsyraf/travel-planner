import { describe, it, expect } from 'vitest';
import { todayInChina, sortItems } from '../../src/time/today';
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
