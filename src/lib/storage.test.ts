import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEY, loadTrip, saveExpenses } from './storage';
import { sampleTrip } from '../data/sampleTrip';
import type { Expense } from '../types';

const saved: Expense = {
  id: 'x1',
  description: 'Tea',
  amount: 5000,
  paidBy: 'm2',
  date: '2026-03-16',
  category: 'Food',
  split: { type: 'equal', memberIds: ['m1', 'm2'] },
};

function storageWith(value: string | null): Pick<Storage, 'getItem'> {
  return { getItem: () => value };
}

describe('loadTrip', () => {
  beforeEach(() => window.localStorage.clear());

  it('starts from the sample data when nothing is saved', () => {
    expect(loadTrip(storageWith(null))).toEqual(sampleTrip);
  });

  it('restores saved expenses, including an empty list', () => {
    expect(loadTrip(storageWith(JSON.stringify([saved]))).expenses).toEqual([saved]);
    expect(loadTrip(storageWith('[]')).expenses).toEqual([]);
  });

  it.each([
    ['broken JSON', '{nope'],
    ['not an array', '{"a":1}'],
    ['a record with a bad field', JSON.stringify([{ ...saved, amount: 'lots' }])],
    ['an unknown category', JSON.stringify([{ ...saved, category: 'Shopping' }])],
    ['an unknown payer', JSON.stringify([{ ...saved, paidBy: 'zzz' }])],
    ['a split that does not add up', JSON.stringify([{ ...saved, split: { type: 'exact', shares: { m1: 1 } } }])],
  ])('falls back to the sample data for %s', (_name, raw) => {
    expect(loadTrip(storageWith(raw)).expenses).toEqual(sampleTrip.expenses);
  });

  it('falls back when storage throws', () => {
    const exploding: Pick<Storage, 'getItem'> = {
      getItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadTrip(exploding)).toEqual(sampleTrip);
  });

  it('round-trips through saveExpenses', () => {
    saveExpenses([saved]);
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(loadTrip().expenses).toEqual([saved]);
  });
});
