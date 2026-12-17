import { describe, expect, it } from 'vitest';
import { fenToText, parseCnyToFen } from '../../src/money/amount';

describe('parseCnyToFen', () => {
  it.each([
    ['100.01', 10001], ['5', 500], ['12.5', 1250], [' 0.05 ', 5], ['123.45', 12345], ['19.99', 1999],
  ])('parses %s', (t, fen) => expect(parseCnyToFen(t)).toBe(fen));
  it.each(['1.234', '0', '0.00', 'abc', '', '-5', '1,5', '1.', '.5', '1e3'])('rejects %j', (t) => expect(parseCnyToFen(t)).toBeNull());
});

describe('fenToText', () => {
  it('formats with two decimals', () => {
    expect(fenToText(10001)).toBe('100.01');
    expect(fenToText(5)).toBe('0.05');
    expect(fenToText(500)).toBe('5.00');
  });
});
