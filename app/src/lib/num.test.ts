import { expect, it } from 'vitest';
import { toClamped, toNum } from './num';

it('parses numbers without producing NaN', () => {
  expect(toNum('')).toBeUndefined();
  expect(toNum('abc')).toBeUndefined();
  expect(toNum('22,5')).toBe(22.5);
  expect(toClamped('', 0, 10, 5)).toBe(5);
  expect(toClamped('99', 0, 10, 5)).toBe(10);
});
