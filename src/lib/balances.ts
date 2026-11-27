import { formatINR } from './money';
import { computeShares } from './split';
import type { Balance, Expense, Member } from '../types';

/**
 * balance = what the member paid - their share of every expense they are part of.
 * Because every expense's shares add up to its amount, the balances always add up to ₹0.
 */
export function computeBalances(members: readonly Member[], expenses: readonly Expense[]): Balance[] {
  const totals = new Map<string, number>(members.map((m) => [m.id, 0]));

  for (const expense of expenses) {
    totals.set(expense.paidBy, (totals.get(expense.paidBy) ?? 0) + expense.amount);
    const shares = computeShares(expense.amount, expense.split, members);
    for (const [memberId, share] of Object.entries(shares)) {
      totals.set(memberId, (totals.get(memberId) ?? 0) - share);
    }
  }

  return members.map((m) => ({ memberId: m.id, amount: totals.get(m.id) ?? 0 }));
}

export function describeBalance(paise: number): string {
  if (paise > 0) return `gets back ${formatINR(paise)}`;
  if (paise < 0) return `owes ${formatINR(-paise)}`;
  return 'settled up';
}
