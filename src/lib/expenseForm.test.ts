import { describe, expect, it } from 'vitest';
import { createInitialValues, previewShares, summarizeSplit, validateExpenseForm } from './expenseForm';
import type { FormErrors, FormValues } from './expenseForm';
import { sampleTrip } from '../data/sampleTrip';

const { members } = sampleTrip;
const context = { members, today: '2026-11-27' };

function valid(overrides: Partial<FormValues> = {}): FormValues {
  return {
    ...createInitialValues(members, context.today),
    description: 'Dinner',
    amount: '1000',
    paidBy: 'm1',
    category: 'Food',
    ...overrides,
  };
}

function errorsOf(overrides: Partial<FormValues>): FormErrors {
  const result = validateExpenseForm(valid(overrides), context);
  if (result.ok) throw new Error('expected validation to fail');
  return result.errors;
}

describe('validateExpenseForm: common fields', () => {
  it('accepts a valid equal split and returns paise', () => {
    const result = validateExpenseForm(valid({ amount: '1250.50', description: '  Dinner  ' }), context);
    expect(result).toEqual({
      ok: true,
      expense: {
        description: 'Dinner',
        amount: 125050,
        paidBy: 'm1',
        date: '2026-11-27',
        category: 'Food',
        split: { type: 'equal', memberIds: ['m1', 'm2', 'm3', 'm4', 'm5'] },
      },
    });
  });

  it('reports every broken field at once', () => {
    const errors = errorsOf({ description: '', amount: '', paidBy: '', date: '', category: '' });
    expect(errors).toMatchObject({
      description: 'Description is required',
      amount: 'Amount is required',
      paidBy: 'Select who paid',
      date: 'Date is required',
      category: 'Select a category',
    });
  });

  it('limits the description to 60 characters', () => {
    expect(errorsOf({ description: 'x'.repeat(61) }).description).toBe('Description must be at most 60 characters');
    expect(validateExpenseForm(valid({ description: 'x'.repeat(60) }), context).ok).toBe(true);
  });

  it.each([
    ['-5', 'Amount must be more than ₹0'],
    ['-5.555', 'Amount must be more than ₹0'],
    ['0', 'Amount must be more than ₹0'],
    ['0.00', 'Amount must be more than ₹0'],
    ['10.999', 'Amount can have at most 2 decimals'],
    ['1000000.01', 'Amount can be at most ₹10,00,000'],
    ['abc', 'Enter a valid amount, for example 1250.50'],
  ])('rejects amount %s', (amount, message) => {
    expect(errorsOf({ amount }).amount).toBe(message);
  });

  it('accepts the maximum amount', () => {
    expect(validateExpenseForm(valid({ amount: '1000000' }), context).ok).toBe(true);
  });

  it('does not allow future or impossible dates', () => {
    expect(errorsOf({ date: '2026-11-28' }).date).toBe('Date cannot be in the future');
    expect(errorsOf({ date: '2026-02-30' }).date).toBe('Enter a valid date');
    expect(validateExpenseForm(valid({ date: '2026-11-27' }), context).ok).toBe(true);
  });

  it('rejects an unknown payer or category', () => {
    expect(errorsOf({ paidBy: 'nobody' }).paidBy).toBe('Select who paid');
    expect(errorsOf({ category: 'Shopping' }).category).toBe('Select a category');
  });
});

describe('validateExpenseForm: equal split', () => {
  it('needs at least one member', () => {
    expect(errorsOf({ equalMemberIds: [] }).split).toBe('Select at least one member');
  });

  it('lets the payer stay out of the split', () => {
    const result = validateExpenseForm(valid({ paidBy: 'm1', equalMemberIds: ['m2', 'm3'] }), context);
    expect(result.ok && result.expense.split).toEqual({ type: 'equal', memberIds: ['m2', 'm3'] });
  });
});

describe('validateExpenseForm: exact amounts', () => {
  it('accepts shares that match the amount and drops empty ones', () => {
    const result = validateExpenseForm(
      valid({ splitType: 'exact', amount: '300', exactShares: { m1: '100', m2: '200.00', m3: '' } }),
      context,
    );
    expect(result.ok && result.expense.split).toEqual({ type: 'exact', shares: { m1: 10000, m2: 20000 } });
  });

  it('says how much is left to assign', () => {
    const errors = errorsOf({ splitType: 'exact', amount: '100', exactShares: { m1: '50', m2: '37.50' } });
    expect(errors.split).toBe('₹12.50 left to assign');
  });

  it('says how much is over', () => {
    const errors = errorsOf({ splitType: 'exact', amount: '100', exactShares: { m1: '60', m2: '50.25' } });
    expect(errors.split).toBe('₹10.25 over the amount');
  });

  it('flags each bad member share next to that member', () => {
    const errors = errorsOf({
      splitType: 'exact',
      amount: '100',
      exactShares: { m1: '-5', m2: 'abc', m3: '1.234', m4: '100' },
    });
    expect(errors.shares).toEqual({
      m1: 'Must be ₹0 or more',
      m2: 'Enter a valid amount',
      m3: 'Use at most 2 decimals',
    });
  });

  it('does not report a total problem before the amount is valid', () => {
    const errors = errorsOf({ splitType: 'exact', amount: '', exactShares: { m1: '50' } });
    expect(errors.split).toBeUndefined();
    expect(errors.amount).toBe('Amount is required');
  });
});

describe('validateExpenseForm: percentages', () => {
  it('accepts exactly 100 and stores percent values', () => {
    const result = validateExpenseForm(
      valid({ splitType: 'percent', percentShares: { m1: '33.33', m2: '33.33', m3: '33.34' } }),
      context,
    );
    expect(result.ok && result.expense.split).toEqual({
      type: 'percent',
      shares: { m1: 33.33, m2: 33.33, m3: 33.34 },
    });
  });

  it('requires the total to be exactly 100', () => {
    expect(errorsOf({ splitType: 'percent', percentShares: { m1: '60', m2: '30' } }).split).toBe(
      '10% left to assign',
    );
    expect(errorsOf({ splitType: 'percent', percentShares: { m1: '60', m2: '50.5' } }).split).toBe('10.5% over 100%');
  });

  it('checks the range and decimals of each value', () => {
    const errors = errorsOf({
      splitType: 'percent',
      percentShares: { m1: '101', m2: '-1', m3: '10.123', m4: 'x' },
    });
    expect(errors.shares).toEqual({
      m1: 'Must be between 0 and 100',
      m2: 'Must be between 0 and 100',
      m3: 'Use at most 2 decimals',
      m4: 'Enter a valid number',
    });
  });
});

describe('live helpers', () => {
  it('summarizes what is left while typing', () => {
    const values = valid({ splitType: 'exact', amount: '100', exactShares: { m1: '40' } });
    expect(summarizeSplit(values, members)).toEqual({ text: '₹60.00 left to assign', balanced: false });
    expect(summarizeSplit({ ...values, exactShares: { m1: '100' } }, members)).toEqual({
      text: 'All ₹100.00 assigned',
      balanced: true,
    });
    expect(summarizeSplit(valid({ splitType: 'equal' }), members)).toBeNull();
  });

  it('previews each share with the same rounding as the saved expense', () => {
    const values = valid({ amount: '100', equalMemberIds: ['m1', 'm2', 'm3'] });
    expect(previewShares(values, members)).toEqual({ m1: 3334, m2: 3333, m3: 3333 });
    expect(previewShares({ ...values, amount: '' }, members)).toBeNull();
  });
});
