import { isValidISODate } from './dates';
import { isSplitConsistent } from './split';
import { isCategory } from '../types';
import type { Expense, Member, Split, TripData } from '../types';

/** Runtime validation for data that arrives as `unknown` (JSON file, localStorage). No casts needed. */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isNumberRecord(value: unknown): value is Record<string, number> {
  return isRecord(value) && Object.values(value).every((item) => typeof item === 'number' && Number.isFinite(item));
}

function parseSplit(value: unknown): Split | null {
  if (!isRecord(value)) return null;
  const { type, memberIds, shares } = value;
  if (type === 'equal') return isStringArray(memberIds) ? { type, memberIds } : null;
  if (type === 'exact') return isNumberRecord(shares) ? { type, shares } : null;
  if (type === 'percent') return isNumberRecord(shares) ? { type, shares } : null;
  return null;
}

function parseMember(value: unknown): Member | null {
  if (!isRecord(value)) return null;
  const { id, name } = value;
  return typeof id === 'string' && id !== '' && typeof name === 'string' ? { id, name } : null;
}

function parseExpense(value: unknown, members: readonly Member[]): Expense | null {
  if (!isRecord(value)) return null;
  const { id, description, amount, paidBy, date, category } = value;
  const split = parseSplit(value.split);

  if (typeof id !== 'string' || id === '') return null;
  if (typeof description !== 'string' || typeof paidBy !== 'string' || typeof date !== 'string') return null;
  if (typeof amount !== 'number' || !Number.isInteger(amount) || amount <= 0) return null;
  if (!isCategory(category) || split === null || !isValidISODate(date)) return null;
  if (!members.some((m) => m.id === paidBy)) return null;
  if (!isSplitConsistent(amount, split, members)) return null;

  return { id, description, amount, paidBy, date, category, split };
}

export function parseExpenses(value: unknown, members: readonly Member[]): Expense[] | null {
  if (!Array.isArray(value)) return null;
  const expenses: Expense[] = [];
  for (const item of value) {
    const expense = parseExpense(item, members);
    if (expense === null) return null; // one bad record means we cannot trust the rest
    expenses.push(expense);
  }
  return expenses;
}

export function parseTripData(value: unknown): TripData | null {
  if (!isRecord(value) || !Array.isArray(value.members)) return null;
  const members: Member[] = [];
  for (const item of value.members) {
    const member = parseMember(item);
    if (member === null) return null;
    members.push(member);
  }
  const expenses = parseExpenses(value.expenses, members);
  return expenses === null ? null : { members, expenses };
}
