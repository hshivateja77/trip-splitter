import { describe, expect, it } from 'vitest';
import { filterByCategory, sortNewestFirst, totalAmount } from './expenses';
import { sampleTrip } from '../data/sampleTrip';

describe('expense list helpers', () => {
  it('sorts newest date first and puts the most recently added first on a tie', () => {
    const ids = sortNewestFirst(sampleTrip.expenses).map((e) => e.id);
    expect(ids).toEqual(['e6', 'e5', 'e4', 'e3', 'e2', 'e1']);
  });

  it('does not mutate its input', () => {
    const copy = [...sampleTrip.expenses];
    sortNewestFirst(sampleTrip.expenses);
    expect(sampleTrip.expenses).toEqual(copy);
  });

  it('filters by category and totals what is left', () => {
    const food = filterByCategory(sampleTrip.expenses, 'Food');
    expect(food.map((e) => e.id)).toEqual(['e2', 'e5']);
    expect(totalAmount(food)).toBe(425000);
    expect(filterByCategory(sampleTrip.expenses, 'All')).toHaveLength(6);
    expect(filterByCategory(sampleTrip.expenses, 'Other')).toEqual([]);
  });
});
