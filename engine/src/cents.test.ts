import { describe, expect, it } from 'vitest';
import { formatEuros, parseEuros, subtractCents } from './cents.ts';

describe('subtractCents', () => {
  it.each([
    [150_000n, 100_000n, 50_000n],
    [100_000n, 150_000n, -50_000n],
    [30n, 10n, 20n],
    [9_007_199_254_740_993n, 1n, 9_007_199_254_740_992n],
  ])('%s - %s = %s', (amount, deduction, expected) => {
    expect(subtractCents(amount, deduction)).toBe(expected);
  });
});

describe('parseEuros', () => {
  it.each([
    ['0', 0n],
    ['1500', 150_000n],
    ['0.29', 29n],
    ['12.5', 1_250n],
    ['1,234.56', 123_456n],
    ['1,234,567', 123_456_700n],
    ['€1,234.56', 123_456n],
    ['  42.00 ', 4_200n],
    ['90071992547409.93', 9_007_199_254_740_993n],
  ])('reads %j', (text, cents) => {
    expect(parseEuros(text)).toEqual({ ok: true, value: cents });
  });

  it.each([
    ['', 'missing'],
    ['   ', 'missing'],
    ['€', 'not-an-amount'],
    ['abc', 'not-an-amount'],
    ['1e3', 'not-an-amount'],
    ['.', 'not-an-amount'],
    ['1.', 'not-an-amount'],
    ['12,34', 'not-an-amount'],
    ['1.234,56', 'not-an-amount'],
    ['1 000', 'not-an-amount'],
    ['-5', 'negative'],
    ['-€5.00', 'negative'],
    ['1.005', 'too-many-decimals'],
  ])('refuses %j as %s', (text, problem) => {
    expect(parseEuros(text)).toEqual({ ok: false, problem });
  });
});

describe('formatEuros', () => {
  it.each([
    [0n, '€0.00'],
    [5n, '€0.05'],
    [123_456n, '€1,234.56'],
    [123_456_789_012n, '€1,234,567,890.12'],
    [-5n, '-€0.05'],
    [-50_000n, '-€500.00'],
  ])('writes %s cents as %s', (cents, text) => {
    expect(formatEuros(cents)).toBe(text);
  });
});
