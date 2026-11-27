import { describe, expect, it } from 'vitest';
import { allocateByWeight, computeShares, describeSplit, isSplitConsistent } from './split';
import type { Member } from '../types';

const members: Member[] = [
  { id: 'a', name: 'A' },
  { id: 'b', name: 'B' },
  { id: 'c', name: 'C' },
  { id: 'd', name: 'D' },
];

const sum = (shares: Record<string, number>) => Object.values(shares).reduce((total, value) => total + value, 0);

describe('equal split', () => {
  it('splits ₹100 between 3 as ₹33.34 + ₹33.33 + ₹33.33', () => {
    const shares = computeShares(10000, { type: 'equal', memberIds: ['a', 'b', 'c'] }, members);
    expect(shares).toEqual({ a: 3334, b: 3333, c: 3333 });
  });

  it('gives the extra paise to the first members in roster order, whatever order they were picked in', () => {
    const shares = computeShares(10001, { type: 'equal', memberIds: ['c', 'b', 'a'] }, members);
    expect(shares).toEqual({ a: 3334, b: 3334, c: 3333 });
  });

  it('never loses or invents a paisa', () => {
    for (let amount = 1; amount <= 500; amount += 1) {
      for (let count = 1; count <= members.length; count += 1) {
        const memberIds = members.slice(0, count).map((m) => m.id);
        const shares = computeShares(amount, { type: 'equal', memberIds }, members);
        expect(sum(shares)).toBe(amount);
        const values = Object.values(shares);
        expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('gives one member the whole amount', () => {
    expect(computeShares(12345, { type: 'equal', memberIds: ['b'] }, members)).toEqual({ b: 12345 });
  });
});

describe('percent split', () => {
  it('uses the same leftover-paisa rule as equal splits', () => {
    // ₹1,499.99 at 33.33 / 33.33 / 33.34 (the sample "Airport cab")
    const shares = computeShares(149999, { type: 'percent', shares: { a: 33.33, b: 33.33, c: 33.34 } }, members);
    expect(shares).toEqual({ a: 49995, b: 49995, c: 50009 });
    expect(sum(shares)).toBe(149999);
  });

  it('splits 60/40 exactly', () => {
    expect(computeShares(125050, { type: 'percent', shares: { a: 60, b: 40 } }, members)).toEqual({
      a: 75030,
      b: 50020,
    });
  });

  it('does not hand leftover paisa to a member at 0%', () => {
    const shares = computeShares(101, { type: 'percent', shares: { a: 0, b: 50, c: 50 } }, members);
    expect(shares['a']).toBe(0);
    expect(sum(shares)).toBe(101);
  });

  it('always adds up to the amount', () => {
    for (let amount = 1; amount <= 300; amount += 7) {
      const shares = computeShares(amount, { type: 'percent', shares: { a: 12.5, b: 37.25, c: 50.25 } }, members);
      expect(sum(shares)).toBe(amount);
    }
  });
});

describe('exact split', () => {
  it('returns the shares as given', () => {
    expect(computeShares(300, { type: 'exact', shares: { a: 100, b: 200 } }, members)).toEqual({ a: 100, b: 200 });
  });
});

describe('allocateByWeight', () => {
  it('returns zeros when there is nothing to weigh', () => {
    expect(allocateByWeight(100, [{ id: 'a', weight: 0 }])).toEqual({ a: 0 });
  });
});

describe('isSplitConsistent', () => {
  it('accepts splits that cover the amount exactly', () => {
    expect(isSplitConsistent(300, { type: 'exact', shares: { a: 100, b: 200 } }, members)).toBe(true);
    expect(isSplitConsistent(300, { type: 'percent', shares: { a: 33.33, b: 33.33, c: 33.34 } }, members)).toBe(true);
    expect(isSplitConsistent(300, { type: 'equal', memberIds: ['a'] }, members)).toBe(true);
  });

  it('rejects splits that do not', () => {
    expect(isSplitConsistent(300, { type: 'exact', shares: { a: 100, b: 100 } }, members)).toBe(false);
    expect(isSplitConsistent(300, { type: 'percent', shares: { a: 50, b: 49 } }, members)).toBe(false);
    expect(isSplitConsistent(300, { type: 'percent', shares: { a: 50, b: 50.005 } }, members)).toBe(false);
    expect(isSplitConsistent(300, { type: 'equal', memberIds: [] }, members)).toBe(false);
    expect(isSplitConsistent(300, { type: 'equal', memberIds: ['zzz'] }, members)).toBe(false);
  });
});

describe('describeSplit', () => {
  it('summarises each type', () => {
    expect(describeSplit({ type: 'equal', memberIds: ['a', 'b', 'c', 'd'] })).toBe('Equally, 4 people');
    expect(describeSplit({ type: 'equal', memberIds: ['a'] })).toBe('Equally, 1 person');
    expect(describeSplit({ type: 'exact', shares: { a: 1, b: 2 } })).toBe('Exact amounts, 2 people');
    expect(describeSplit({ type: 'percent', shares: { a: 100 } })).toBe('Percentages, 1 person');
  });
});
