import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BalanceCards } from '../components/BalanceCards';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ExpenseTable } from '../components/ExpenseTable';
import { Notice } from '../components/Notice';
import { filterByCategory, totalAmount } from '../lib/expenses';
import type { CategoryFilter } from '../lib/expenses';
import { formatINR } from '../lib/money';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectBalances, selectMembers, selectNotice, selectSortedExpenses } from '../store/selectors';
import { removeExpense } from '../store/tripSlice';
import { clearNotice, showNotice } from '../store/uiSlice';
import { CATEGORIES, isCategory } from '../types';
import type { Expense } from '../types';

export function ExpensesPage() {
  const dispatch = useAppDispatch();
  const members = useAppSelector(selectMembers);
  const expenses = useAppSelector(selectSortedExpenses);
  const balances = useAppSelector(selectBalances);
  const notice = useAppSelector(selectNotice);

  // The filter and the pending delete are view state: nothing else needs them, so they stay out of Redux.
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null);

  const visible = useMemo(() => filterByCategory(expenses, filter), [expenses, filter]);
  const dismissNotice = useCallback(() => {
    dispatch(clearNotice());
  }, [dispatch]);

  function confirmDelete(expense: Expense) {
    dispatch(removeExpense(expense.id));
    dispatch(showNotice('Expense deleted'));
    setPendingDelete(null);
  }

  return (
    <div className="stack">
      <header className="page-header">
        <h1>Expenses</h1>
        <p>See who paid for what and who owes whom.</p>
      </header>

      {notice ? <Notice message={notice} onDismiss={dismissNotice} /> : null}

      <section aria-labelledby="balances-heading" className="stack stack--tight">
        <h2 id="balances-heading">Balances</h2>
        <BalanceCards members={members} balances={balances} />
      </section>

      <section aria-labelledby="expenses-heading" className="card table-card">
        <div className="table-card__header">
          <h2 id="expenses-heading">All expenses</h2>
          {expenses.length > 0 ? (
            <div className="table-card__tools">
              <div className="inline-field">
                <label htmlFor="category-filter">Category</label>
                <select
                  id="category-filter"
                  value={filter}
                  onChange={(event) => setFilter(isCategory(event.target.value) ? event.target.value : 'All')}
                >
                  <option value="All">All categories</option>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
              <p className="total" aria-live="polite">
                <span>Total shown</span>
                <strong>{formatINR(totalAmount(visible))}</strong>
              </p>
            </div>
          ) : null}
        </div>

        {expenses.length === 0 ? (
          <div className="empty">
            <h3>No expenses yet</h3>
            <p>Add the first one and everyone’s balance will show up here.</p>
            <Link to="/expenses/new" className="btn btn--primary">
              Add expense
            </Link>
          </div>
        ) : visible.length === 0 ? (
          <div className="empty">
            <h3>No expenses in {filter}</h3>
            <p>Nothing has been added to this category yet.</p>
            <button type="button" className="btn btn--ghost" onClick={() => setFilter('All')}>
              Show all categories
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <ExpenseTable expenses={visible} members={members} onDelete={setPendingDelete} />
          </div>
        )}
      </section>

      {pendingDelete ? (
        <ConfirmDialog
          title="Delete this expense?"
          message={`“${pendingDelete.description}” (${formatINR(pendingDelete.amount)}) will be removed and everyone’s balance will update.`}
          confirmLabel="Delete expense"
          onConfirm={() => confirmDelete(pendingDelete)}
          onCancel={() => setPendingDelete(null)}
        />
      ) : null}
    </div>
  );
}
