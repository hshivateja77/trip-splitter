import { describe, expect, it } from 'vitest';
import { computeBalances, describeBalance } from './balances';
import { sampleTrip } from '../data/sampleTrip';
import type { Expense, Member } from '../types';

const members: Member[] = [
  { id: 'a', name: 'A' },
  { id: 'b', name: 'B' },
  { id: 'c', name: 'C' },
];

function balanceOf(balances: ReturnType<typeof computeBalances>, id: string): number {
  return balances.find((b) => b.memberId === id)?.amount ?? Number.NaN;
}

const total = (balances: ReturnType<typeof computeBalances>) => balances.reduce((sum, b) => sum + b.amount, 0);

describe('computeBalances', () => {
  it('is zero for everyone when there are no expenses', () => {
    expect(computeBalances(members, []).every((b) => b.amount === 0)).toBe(true);
  });

  it('is what they paid minus their share', () => {
    const expense: Expense = {
      id: 'e',
      description: 'Dinner',
      amount: 9000,
      paidBy: 'a',
      date: '2026-01-01',
      category: 'Food',
      split: { type: 'equal', memberIds: ['a', 'b', 'c'] },
    };
    const balances = computeBalances(members, [expense]);
    expect(balanceOf(balances, 'a')).toBe(6000);
    expect(balanceOf(balances, 'b')).toBe(-3000);
    expect(balanceOf(balances, 'c')).toBe(-3000);
  });

  it('lets the payer sit out of the split', () => {
    const groceries: Expense = {
      id: 'e',
      description: 'Groceries',
      amount: 10000,
      paidBy: 'a',
      date: '2026-01-01',
      category: 'Food',
      split: { type: 'equal', memberIds: ['b', 'c'] },
    };
    const balances = computeBalances(members, [groceries]);
    expect(balanceOf(balances, 'a')).toBe(10000);
    expect(balanceOf(balances, 'b')).toBe(-5000);
    expect(balanceOf(balances, 'c')).toBe(-5000);
  });

  it('keeps ₹100 split between 3 balanced to the paisa', () => {
    const expense: Expense = {
      id: 'e',
      description: 'Tea',
      amount: 10000,
      paidBy: 'b',
      date: '2026-01-01',
      category: 'Food',
      split: { type: 'equal', memberIds: ['a', 'b', 'c'] },
    };
    const balances = computeBalances(members, [expense]);
    expect(balanceOf(balances, 'a')).toBe(-3334);
    expect(balanceOf(balances, 'b')).toBe(6667);
    expect(balanceOf(balances, 'c')).toBe(-3333);
    expect(total(balances)).toBe(0);
  });

  it('matches the sample data and adds up to exactly ₹0', () => {
    const balances = computeBalances(sampleTrip.members, sampleTrip.expenses);
    expect(balanceOf(balances, 'm1')).toBe(1855420);
    expect(balanceOf(balances, 'm2')).toBe(-369578);
    expect(balanceOf(balances, 'm3')).toBe(55408);
    expect(balanceOf(balances, 'm4')).toBe(-811250);
    expect(balanceOf(balances, 'm5')).toBe(-730000);
    expect(total(balances)).toBe(0);
  });

  it('stays at ₹0 across a mix of awkward amounts and split types', () => {
    const awkward: Expense[] = [1, 7, 99, 100, 101, 12345, 99999].flatMap((amount, index): Expense[] => [
      {
        id: `eq${index}`,
        description: 'x',
        amount,
        paidBy: 'a',
        date: '2026-01-01',
        category: 'Other',
        split: { type: 'equal', memberIds: ['a', 'b', 'c'] },
      },
      {
        id: `pc${index}`,
        description: 'x',
        amount,
        paidBy: 'c',
        date: '2026-01-01',
        category: 'Other',
        split: { type: 'percent', shares: { a: 33.33, b: 33.33, c: 33.34 } },
      },
    ]);
    expect(total(computeBalances(members, awkward))).toBe(0);
  });
});

describe('describeBalance', () => {
  it('words each case', () => {
    expect(describeBalance(1855420)).toBe('gets back ₹18,554.20');
    expect(describeBalance(-50)).toBe('owes ₹0.50');
    expect(describeBalance(0)).toBe('settled up');
  });
});
