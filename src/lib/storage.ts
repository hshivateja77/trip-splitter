import { parseExpenses } from './parse';
import { sampleTrip } from '../data/sampleTrip';
import type { Expense, TripData } from '../types';

export const STORAGE_KEY = 'trip-splitter:v1';

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null; // storage blocked (private mode, sandboxed iframe, ...)
  }
}

/**
 * Members always come from the sample data; only expenses are persisted.
 * Missing, unreadable or inconsistent saved data falls back to the sample expenses.
 */
export function loadTrip(storage: ReadableStorage | null = browserStorage()): TripData {
  const members = sampleTrip.members;
  try {
    const saved = storage?.getItem(STORAGE_KEY) ?? null;
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved);
      const expenses = parseExpenses(parsed, members);
      if (expenses !== null) return { members, expenses };
    }
  } catch {
    // fall through to the sample data
  }
  return { members, expenses: sampleTrip.expenses };
}

export function saveExpenses(expenses: readonly Expense[], storage: WritableStorage | null = browserStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(expenses));
  } catch {
    // quota exceeded or storage blocked: the app keeps working for this session
  }
}
