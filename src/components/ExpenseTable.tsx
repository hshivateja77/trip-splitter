import { formatDate } from '../lib/dates';
import { describeSplit } from '../lib/split';
import { formatINR } from '../lib/money';
import type { Expense, Member } from '../types';

interface ExpenseTableProps {
  expenses: readonly Expense[];
  members: readonly Member[];
  onDelete: (expense: Expense) => void;
}

/*
 * Explicit ARIA roles keep the table semantics when the CSS turns rows into cards on small screens
 * (some browsers drop table semantics once `display` is changed).
 */
export function ExpenseTable({ expenses, members, onDelete }: ExpenseTableProps) {
  const names = new Map(members.map((m) => [m.id, m.name]));

  return (
    <table className="expense-table" role="table">
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col">Date</th>
          <th role="columnheader" scope="col">Description</th>
          <th role="columnheader" scope="col">Category</th>
          <th role="columnheader" scope="col">Paid by</th>
          <th role="columnheader" scope="col" className="num">Amount</th>
          <th role="columnheader" scope="col">Split</th>
          <th role="columnheader" scope="col">
            <span className="visually-hidden">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {expenses.map((expense) => (
          <tr key={expense.id} role="row">
            <td role="cell" data-label="Date" className="cell-date">{formatDate(expense.date)}</td>
            <td role="cell" className="cell-description">{expense.description}</td>
            <td role="cell" data-label="Category">
              <span className={`chip chip--${expense.category.toLowerCase()}`}>{expense.category}</span>
            </td>
            <td role="cell" data-label="Paid by">{names.get(expense.paidBy) ?? 'Unknown'}</td>
            <td role="cell" className="num cell-amount">{formatINR(expense.amount)}</td>
            <td role="cell" data-label="Split">{describeSplit(expense.split)}</td>
            <td role="cell" className="cell-actions">
              <button
                type="button"
                className="btn btn--danger-ghost btn--small"
                onClick={() => onDelete(expense)}
                aria-label={`Delete ${expense.description}`}
              >
                Delete
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
