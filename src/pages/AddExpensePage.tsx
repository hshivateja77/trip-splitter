import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExpenseForm } from '../components/ExpenseForm';
import { todayISO } from '../lib/dates';
import { formatINR } from '../lib/money';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectMembers } from '../store/selectors';
import { addExpense } from '../store/tripSlice';
import { showNotice } from '../store/uiSlice';
import type { NewExpense } from '../types';

export function AddExpensePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const members = useAppSelector(selectMembers);
  const today = useMemo(() => todayISO(), []);

  function handleSubmit(expense: NewExpense) {
    dispatch(addExpense(expense));
    dispatch(showNotice(`Expense added: ${expense.description} (${formatINR(expense.amount)})`));
    navigate('/');
  }

  return (
    <div className="stack stack--narrow">
      <header className="page-header">
        <h1>Add expense</h1>
        <p>Record what was paid and choose how to split it.</p>
      </header>
      <ExpenseForm members={members} today={today} onSubmit={handleSubmit} onCancel={() => navigate('/')} />
    </div>
  );
}
