import { describe, expect, it } from 'vitest';
import { formatINR, formatPercent, parseDecimal } from './money';

describe('parseDecimal', () => {
  it.each([
    ['1250.50', 125050],
    ['1250.5', 125050],
    ['0.07', 7],
    ['.5', 50],
    ['5.', 500],
    ['  42 ', 4200],
    ['-5', -500],
  ])('parses %s to %i', (input, expected) => {
    expect(parseDecimal(input)).toEqual({ kind: 'ok', value: expected });
  });

  it('never goes through floating point (19.99 stays 1999)', () => {
    expect(parseDecimal('19.99')).toEqual({ kind: 'ok', value: 1999 });
    expect(parseDecimal('0.1')).toEqual({ kind: 'ok', value: 10 });
  });

  it('reports the kind of problem', () => {
    expect(parseDecimal('')).toEqual({ kind: 'empty' });
    expect(parseDecimal('   ')).toEqual({ kind: 'empty' });
    expect(parseDecimal('abc')).toEqual({ kind: 'invalid' });
    expect(parseDecimal('1e5')).toEqual({ kind: 'invalid' });
    expect(parseDecimal('-')).toEqual({ kind: 'invalid' });
    expect(parseDecimal('12.345')).toEqual({ kind: 'too-many-decimals', negative: false });
    expect(parseDecimal('-12.345')).toEqual({ kind: 'too-many-decimals', negative: true });
  });

  it('normalises negative zero', () => {
    expect(parseDecimal('-0')).toEqual({ kind: 'ok', value: 0 });
  });
});

describe('formatINR', () => {
  it.each([
    [0, '₹0.00'],
    [5, '₹0.05'],
    [99999, '₹999.99'],
    [100000, '₹1,000.00'],
    [10000000, '₹1,00,000.00'],
    [100000000, '₹10,00,000.00'],
    [123456789, '₹12,34,567.89'],
    [-125050, '-₹1,250.50'],
  ])('formats %i paise as %s', (paise, expected) => {
    expect(formatINR(paise)).toBe(expected);
  });
});

describe('formatPercent', () => {
  it('trims trailing zeros', () => {
    expect(formatPercent(10000)).toBe('100%');
    expect(formatPercent(1250)).toBe('12.5%');
    expect(formatPercent(3333)).toBe('33.33%');
    expect(formatPercent(0)).toBe('0%');
  });
});
