import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateTrip } from '../../src/model/validate';

describe('data/trip.seed.json', () => {
  it('passes validateTrip', () => {
    const raw = JSON.parse(readFileSync('data/trip.seed.json', 'utf8'));
    const r = validateTrip(raw);
    expect(r.ok).toBe(true);
  });
});
