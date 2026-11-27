import type { Category, Expense } from '../types';

export type CategoryFilter = Category | 'All';

/** Newest date first; expenses on the same date show the most recently added first. */
export function sortNewestFirst(expenses: readonly Expense[]): Expense[] {
  return expenses
    .map((expense, index) => ({ expense, index }))
    .sort((a, b) => (a.expense.date === b.expense.date ? b.index - a.index : a.expense.date < b.expense.date ? 1 : -1))
    .map(({ expense }) => expense);
}

export function filterByCategory(expenses: readonly Expense[], filter: CategoryFilter): Expense[] {
  return filter === 'All' ? [...expenses] : expenses.filter((e) => e.category === filter);
}

export function totalAmount(expenses: readonly Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}
