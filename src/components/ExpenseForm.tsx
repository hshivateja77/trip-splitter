import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  MAX_DESCRIPTION_LENGTH,
  createInitialValues,
  previewShares,
  summarizeSplit,
  validateExpenseForm,
} from '../lib/expenseForm';
import type { FormErrors, FormValues } from '../lib/expenseForm';
import { formatINR } from '../lib/money';
import { CATEGORIES } from '../types';
import type { Member, NewExpense, SplitType } from '../types';
import { Field } from './Field';

interface ExpenseFormProps {
  members: readonly Member[];
  /** YYYY-MM-DD; the latest date that can be chosen. */
  today: string;
  onSubmit: (expense: NewExpense) => void;
  onCancel: () => void;
}

const SPLIT_OPTIONS: ReadonlyArray<{ type: SplitType; label: string }> = [
  { type: 'equal', label: 'Equally' },
  { type: 'exact', label: 'Exact amounts' },
  { type: 'percent', label: 'Percentages' },
];

const NO_ERRORS: FormErrors = {};
const FIRST_PROBLEM = '[aria-invalid="true"], [data-focus-on-error="true"]';

export function ExpenseForm({ members, today, onSubmit, onCancel }: ExpenseFormProps) {
  const [values, setValues] = useState<FormValues>(() => createInitialValues(members, today));
  const [submitted, setSubmitted] = useState(false);
  const [focusRequest, setFocusRequest] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  const result = useMemo(() => validateExpenseForm(values, { members, today }), [values, members, today]);
  const summary = useMemo(() => summarizeSplit(values, members), [values, members]);
  const preview = useMemo(() => previewShares(values, members), [values, members]);

  // Errors only appear once the user has pressed Save, then stay in sync while they fix things.
  const errors: FormErrors = submitted && !result.ok ? result.errors : NO_ERRORS;

  // After a failed Save, move focus to the first field with a problem.
  useEffect(() => {
    if (focusRequest > 0) formRef.current?.querySelector<HTMLElement>(FIRST_PROBLEM)?.focus();
  }, [focusRequest]);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function updateShare(field: 'exactShares' | 'percentShares', memberId: string, raw: string) {
    setValues((current) => ({ ...current, [field]: { ...current[field], [memberId]: raw } }));
  }

  function toggleMember(memberId: string) {
    setValues((current) => ({
      ...current,
      equalMemberIds: current.equalMemberIds.includes(memberId)
        ? current.equalMemberIds.filter((id) => id !== memberId)
        : [...current.equalMemberIds, memberId],
    }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (result.ok) onSubmit(result.expense);
    else setFocusRequest((count) => count + 1);
  }

  const summaryIsError = errors.split !== undefined;

  return (
    <form ref={formRef} className="card form" onSubmit={handleSubmit} noValidate>
      <Field
        id="description"
        label="Description"
        required
        error={errors.description}
        hint={`${values.description.length}/${MAX_DESCRIPTION_LENGTH}`}
      >
        {(control) => (
          <input
            {...control}
            type="text"
            autoComplete="off"
            placeholder="e.g. Beach shack dinner"
            value={values.description}
            onChange={(event) => update('description', event.target.value)}
          />
        )}
      </Field>

      <div className="form__row">
        <Field id="amount" label="Amount (₹)" required error={errors.amount}>
          {(control) => (
            <div className="input-affix">
              <span aria-hidden="true">₹</span>
              <input
                {...control}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={values.amount}
                onChange={(event) => update('amount', event.target.value)}
              />
            </div>
          )}
        </Field>

        <Field id="paidBy" label="Paid by" required error={errors.paidBy}>
          {(control) => (
            <select {...control} value={values.paidBy} onChange={(event) => update('paidBy', event.target.value)}>
              <option value="">Select member</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <div className="form__row">
        <Field id="date" label="Date" required error={errors.date}>
          {(control) => (
            <input
              {...control}
              type="date"
              max={today}
              value={values.date}
              onChange={(event) => update('date', event.target.value)}
            />
          )}
        </Field>

        <Field id="category" label="Category" required error={errors.category}>
          {(control) => (
            <select {...control} value={values.category} onChange={(event) => update('category', event.target.value)}>
              <option value="">Select category</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <fieldset className="split">
        <legend>Split</legend>
        <div className="segmented">
          {SPLIT_OPTIONS.map((option) => (
            <label key={option.type} className="segmented__option">
              <input
                type="radio"
                name="splitType"
                value={option.type}
                checked={values.splitType === option.type}
                onChange={() => update('splitType', option.type)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>

        {values.splitType === 'equal' && (
          <div className="split__panel">
            <div className="split__toolbar">
              <span>Who shares this expense?</span>
              <span className="split__links">
                <button
                  type="button"
                  className="link-button"
                  onClick={() => update('equalMemberIds', members.map((m) => m.id))}
                >
                  Select all
                </button>
                <button type="button" className="link-button" onClick={() => update('equalMemberIds', [])}>
                  Clear
                </button>
              </span>
            </div>
            <ul className="member-list">
              {members.map((member, index) => {
                const checked = values.equalMemberIds.includes(member.id);
                const share = checked ? preview?.[member.id] : undefined;
                return (
                  <li key={member.id} className="member-row">
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(member.id)}
                        aria-invalid={index === 0 && errors.split ? true : undefined}
                        aria-describedby={index === 0 && errors.split ? 'split-error' : undefined}
                      />
                      <span>{member.name}</span>
                    </label>
                    <span className="member-row__amount">{share === undefined ? '' : formatINR(share)}</span>
                  </li>
                );
              })}
            </ul>
            {errors.split ? (
              <p id="split-error" className="field__error">
                {errors.split}
              </p>
            ) : null}
          </div>
        )}

        {values.splitType !== 'equal' && (
          <div className="split__panel">
            <p className="split__toolbar">
              {values.splitType === 'exact'
                ? 'How much does each member owe? Leave blank for ₹0.'
                : 'What percentage does each member take? Leave blank for 0.'}
            </p>
            <ul className="member-list">
              {members.map((member) => {
                const field = values.splitType === 'exact' ? 'exactShares' : 'percentShares';
                const inputId = `${values.splitType}-${member.id}`;
                const error = errors.shares?.[member.id];
                const share = values.splitType === 'percent' ? preview?.[member.id] : undefined;
                return (
                  <li key={member.id} className="member-row member-row--input">
                    <label htmlFor={inputId}>{member.name}</label>
                    <div className="member-row__control">
                      <div className="input-affix">
                        {values.splitType === 'exact' ? <span aria-hidden="true">₹</span> : null}
                        <input
                          id={inputId}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder="0"
                          value={values[field][member.id] ?? ''}
                          onChange={(event) => updateShare(field, member.id, event.target.value)}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? `${inputId}-error` : undefined}
                        />
                        {values.splitType === 'percent' ? <span aria-hidden="true">%</span> : null}
                      </div>
                      {error ? (
                        <p id={`${inputId}-error`} className="field__error">
                          {error}
                        </p>
                      ) : null}
                    </div>
                    <span className="member-row__amount">{share === undefined ? '' : formatINR(share)}</span>
                  </li>
                );
              })}
            </ul>
            {summary ? (
              <p
                className={
                  summaryIsError
                    ? 'split__summary split__summary--error'
                    : summary.balanced
                      ? 'split__summary split__summary--ok'
                      : 'split__summary'
                }
                aria-live="polite"
                tabIndex={-1}
                data-focus-on-error={summaryIsError ? 'true' : undefined}
              >
                {summary.text}
              </p>
            ) : null}
          </div>
        )}
      </fieldset>

      <div className="form__actions">
        <button type="submit" className="btn btn--primary">
          Save expense
        </button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
