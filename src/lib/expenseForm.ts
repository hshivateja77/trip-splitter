import { isValidISODate } from './dates';
import {
  MAX_AMOUNT_PAISE,
  PERCENT_TOTAL,
  formatINR,
  formatPercent,
  parseDecimal,
} from './money';
import { computeShares } from './split';
import { isCategory } from '../types';
import type { Member, NewExpense, Split, SplitType } from '../types';

export const MAX_DESCRIPTION_LENGTH = 60;

/** Raw form state: everything the user typed stays a string until it is validated. */
export interface FormValues {
  description: string;
  amount: string;
  paidBy: string;
  date: string;
  category: string;
  splitType: SplitType;
  equalMemberIds: string[];
  exactShares: Record<string, string>;
  percentShares: Record<string, string>;
}

export interface FormErrors {
  description?: string;
  amount?: string;
  paidBy?: string;
  date?: string;
  category?: string;
  /** Split-level problem, e.g. nobody selected. */
  split?: string;
  /** Per-member problems for exact amounts and percentages. */
  shares?: Record<string, string>;
}

export type ValidationResult = { ok: true; expense: NewExpense } | { ok: false; errors: FormErrors };

export interface ValidationContext {
  members: readonly Member[];
  /** YYYY-MM-DD, injected so validation stays pure and testable. */
  today: string;
}

export function createInitialValues(members: readonly Member[], today: string): FormValues {
  return {
    description: '',
    amount: '',
    paidBy: '',
    date: today,
    category: '',
    splitType: 'equal',
    equalMemberIds: members.map((m) => m.id),
    exactShares: {},
    percentShares: {},
  };
}

type Checked = { ok: true; value: number } | { ok: false; error: string };

const AMOUNT_NOT_POSITIVE = 'Amount must be more than ₹0';

function checkAmount(raw: string): Checked {
  const parsed = parseDecimal(raw);
  switch (parsed.kind) {
    case 'empty':
      return { ok: false, error: 'Amount is required' };
    case 'invalid':
      return { ok: false, error: 'Enter a valid amount, for example 1250.50' };
    case 'too-many-decimals':
      return { ok: false, error: parsed.negative ? AMOUNT_NOT_POSITIVE : 'Amount can have at most 2 decimals' };
    case 'ok':
      if (parsed.value <= 0) return { ok: false, error: AMOUNT_NOT_POSITIVE };
      if (parsed.value > MAX_AMOUNT_PAISE) return { ok: false, error: 'Amount can be at most ₹10,00,000' };
      return { ok: true, value: parsed.value };
  }
}

function checkShare(raw: string, kind: 'exact' | 'percent'): Checked {
  if (raw.trim() === '') return { ok: true, value: 0 }; // an empty box means "not part of this"
  const parsed = parseDecimal(raw);
  const outOfRange = kind === 'exact' ? 'Must be ₹0 or more' : 'Must be between 0 and 100';
  switch (parsed.kind) {
    case 'empty':
      return { ok: true, value: 0 };
    case 'invalid':
      return { ok: false, error: kind === 'exact' ? 'Enter a valid amount' : 'Enter a valid number' };
    case 'too-many-decimals':
      return { ok: false, error: parsed.negative ? outOfRange : 'Use at most 2 decimals' };
    case 'ok':
      if (parsed.value < 0 || (kind === 'percent' && parsed.value > PERCENT_TOTAL)) {
        return { ok: false, error: outOfRange };
      }
      return { ok: true, value: parsed.value };
  }
}

interface CollectedShares {
  /** Valid, non-zero shares keyed by member id (paise for exact, hundredths for percent). */
  values: Record<string, number>;
  errors: Record<string, string>;
  total: number;
}

function collectShares(
  raw: Record<string, string>,
  members: readonly Member[],
  kind: 'exact' | 'percent',
): CollectedShares {
  const collected: CollectedShares = { values: {}, errors: {}, total: 0 };
  for (const member of members) {
    const checked = checkShare(raw[member.id] ?? '', kind);
    if (!checked.ok) {
      collected.errors[member.id] = checked.error;
    } else if (checked.value > 0) {
      collected.values[member.id] = checked.value;
      collected.total += checked.value;
    }
  }
  return collected;
}

export function describeExactTotal(amount: number, assigned: number): string | null {
  const difference = amount - assigned;
  if (difference > 0) return `${formatINR(difference)} left to assign`;
  if (difference < 0) return `${formatINR(-difference)} over the amount`;
  return null;
}

export function describePercentTotal(assigned: number): string | null {
  const difference = PERCENT_TOTAL - assigned;
  if (difference > 0) return `${formatPercent(difference)} left to assign`;
  if (difference < 0) return `${formatPercent(-difference)} over 100%`;
  return null;
}

export function validateExpenseForm(values: FormValues, context: ValidationContext): ValidationResult {
  const { members, today } = context;
  const errors: FormErrors = {};

  const description = values.description.trim();
  if (description === '') errors.description = 'Description is required';
  else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Description must be at most ${MAX_DESCRIPTION_LENGTH} characters`;
  }

  const amount = checkAmount(values.amount);
  if (!amount.ok) errors.amount = amount.error;

  if (!members.some((m) => m.id === values.paidBy)) errors.paidBy = 'Select who paid';

  if (values.date === '') errors.date = 'Date is required';
  else if (!isValidISODate(values.date)) errors.date = 'Enter a valid date';
  else if (values.date > today) errors.date = 'Date cannot be in the future';

  const category = isCategory(values.category) ? values.category : null;
  if (category === null) errors.category = 'Select a category';

  let split: Split | null = null;
  if (values.splitType === 'equal') {
    const memberIds = members.map((m) => m.id).filter((id) => values.equalMemberIds.includes(id));
    if (memberIds.length === 0) errors.split = 'Select at least one member';
    else split = { type: 'equal', memberIds };
  } else if (values.splitType === 'exact') {
    const shares = collectShares(values.exactShares, members, 'exact');
    if (Object.keys(shares.errors).length > 0) errors.shares = shares.errors;
    else if (amount.ok) {
      const message = describeExactTotal(amount.value, shares.total);
      if (message) errors.split = message;
      else split = { type: 'exact', shares: shares.values };
    }
  } else {
    const shares = collectShares(values.percentShares, members, 'percent');
    if (Object.keys(shares.errors).length > 0) errors.shares = shares.errors;
    else {
      const message = describePercentTotal(shares.total);
      if (message) errors.split = message;
      else {
        const percentages: Record<string, number> = {};
        for (const [id, hundredths] of Object.entries(shares.values)) percentages[id] = hundredths / 100;
        split = { type: 'percent', shares: percentages };
      }
    }
  }

  if (Object.keys(errors).length > 0 || !amount.ok || category === null || split === null) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    expense: { description, amount: amount.value, paidBy: values.paidBy, date: values.date, category, split },
  };
}

export interface SplitSummary {
  text: string;
  balanced: boolean;
}

/** Live "how much is left" hint for the exact and percent editors. */
export function summarizeSplit(values: FormValues, members: readonly Member[]): SplitSummary | null {
  if (values.splitType === 'exact') {
    const amount = checkAmount(values.amount);
    if (!amount.ok) return null;
    const { total } = collectShares(values.exactShares, members, 'exact');
    const message = describeExactTotal(amount.value, total);
    return message
      ? { text: message, balanced: false }
      : { text: `All ${formatINR(amount.value)} assigned`, balanced: true };
  }
  if (values.splitType === 'percent') {
    const { total } = collectShares(values.percentShares, members, 'percent');
    const message = describePercentTotal(total);
    return message ? { text: message, balanced: false } : { text: '100% assigned', balanced: true };
  }
  return null;
}

/** Each member's resulting share in paise, for the preview next to each name. Null until it is meaningful. */
export function previewShares(values: FormValues, members: readonly Member[]): Record<string, number> | null {
  const amount = checkAmount(values.amount);
  if (!amount.ok) return null;

  if (values.splitType === 'equal') {
    const memberIds = members.map((m) => m.id).filter((id) => values.equalMemberIds.includes(id));
    return memberIds.length === 0 ? null : computeShares(amount.value, { type: 'equal', memberIds }, members);
  }
  if (values.splitType === 'percent') {
    const shares = collectShares(values.percentShares, members, 'percent');
    if (Object.keys(shares.errors).length > 0 || shares.total !== PERCENT_TOTAL) return null;
    const percentages: Record<string, number> = {};
    for (const [id, hundredths] of Object.entries(shares.values)) percentages[id] = hundredths / 100;
    return computeShares(amount.value, { type: 'percent', shares: percentages }, members);
  }
  return null;
}
