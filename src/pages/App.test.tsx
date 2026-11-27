import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { sampleTrip } from '../data/sampleTrip';
import { STORAGE_KEY } from '../lib/storage';
import { renderApp } from '../test/renderApp';

const emptyTrip = { members: sampleTrip.members, expenses: [] };

function balancesSection() {
  return within(screen.getByRole('region', { name: 'Balances' }));
}

function tableRows() {
  return within(screen.getByRole('table')).getAllByRole('row').slice(1); // drop the header row
}

describe('navigation', () => {
  it('marks the current page in the navbar', () => {
    renderApp('/');
    expect(screen.getByRole('link', { name: 'Expenses' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Add expense' })).not.toHaveAttribute('aria-current');
  });

  it('marks Add expense on its own route', () => {
    renderApp('/expenses/new');
    expect(screen.getByRole('link', { name: 'Add expense' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Expenses' })).not.toHaveAttribute('aria-current');
  });

  it('shows "Page not found" with a way back for unknown URLs', async () => {
    const { user } = renderApp('/nope/at/all');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Back to Expenses' }));
    expect(screen.getByRole('heading', { name: 'Expenses' })).toBeInTheDocument();
  });
});

describe('Expenses page', () => {
  it('shows every member’s balance in words', () => {
    renderApp('/');
    const balances = balancesSection();
    expect(balances.getByText('gets back ₹18,554.20')).toBeInTheDocument();
    expect(balances.getByText('owes ₹3,695.78')).toBeInTheDocument();
    expect(balances.getByText('gets back ₹554.08')).toBeInTheDocument();
    expect(balances.getByText('owes ₹8,112.50')).toBeInTheDocument();
    expect(balances.getByText('owes ₹7,300.00')).toBeInTheDocument();
  });

  it('shows "settled up" when nobody owes anything', () => {
    renderApp('/', emptyTrip);
    expect(balancesSection().getAllByText('settled up')).toHaveLength(5);
  });

  it('lists expenses newest first with a readable split', () => {
    renderApp('/');
    const rows = tableRows();
    expect(rows).toHaveLength(6);
    const first = within(rows[0] ?? document.body);
    expect(first.getByText('15 Mar 2026')).toBeInTheDocument();
    expect(first.getByText('Airport cab')).toBeInTheDocument();
    expect(first.getByText('Aarav')).toBeInTheDocument();
    expect(first.getByText('₹1,499.99')).toBeInTheDocument();
    expect(first.getByText('Percentages, 3 people')).toBeInTheDocument();
    expect(within(rows[5] ?? document.body).getByText('Equally, 5 people')).toBeInTheDocument();
    expect(within(rows[5] ?? document.body).getByText('₹24,000.00')).toBeInTheDocument();
  });

  it('filters by category and totals what is shown', async () => {
    const { user } = renderApp('/');
    expect(screen.getByText('₹42,249.99')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Category'), 'Food');
    expect(tableRows()).toHaveLength(2);
    expect(screen.getByText('₹4,250.00')).toBeInTheDocument();
  });

  it('shows an empty state for a category with no expenses', async () => {
    const { user } = renderApp('/');
    await user.selectOptions(screen.getByLabelText('Category'), 'Other');
    expect(screen.getByRole('heading', { name: 'No expenses in Other' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText('₹0.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Show all categories' }));
    expect(tableRows()).toHaveLength(6);
  });

  it('shows an empty state when there are no expenses at all', () => {
    renderApp('/', emptyTrip);
    expect(screen.getByRole('heading', { name: 'No expenses yet' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Add expense' })).toHaveLength(2);
  });
});

describe('deleting', () => {
  it('asks first, and cancelling keeps the expense', async () => {
    const { user, store } = renderApp('/');
    await user.click(screen.getByRole('button', { name: 'Delete Groceries' }));

    const dialog = screen.getByRole('dialog', { name: 'Delete this expense?' });
    expect(dialog).toHaveTextContent('Groceries');
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(store.getState().trip.expenses).toHaveLength(6);
  });

  it('closes on Escape', async () => {
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: 'Delete Groceries' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('removes the expense, updates balances straight away and saves', async () => {
    const { user, store } = renderApp('/');
    await user.click(screen.getByRole('button', { name: 'Delete Villa booking' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete expense' }));

    expect(screen.queryByText('Villa booking')).not.toBeInTheDocument();
    expect(screen.getByText('Expense deleted')).toBeInTheDocument();
    expect(store.getState().trip.expenses).toHaveLength(5);
    // Without the ₹24,000 villa Aarav is no longer owed ₹19,200 of it, so he now owes ₹645.80.
    expect(balancesSection().getByText('owes ₹645.80')).toBeInTheDocument();
    expect(screen.getByText('₹18,249.99')).toBeInTheDocument();

    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    expect(Array.isArray(saved) && saved.length).toBe(5);
  });
});

describe('adding an expense', () => {
  it('saves, returns to Expenses with a message and updates balances', async () => {
    const { user, store } = renderApp('/', emptyTrip);
    await user.click(screen.getAllByRole('link', { name: 'Add expense' })[0] ?? document.body);

    await user.type(screen.getByLabelText(/^description/i), 'Airport cab');
    await user.type(screen.getByLabelText(/^amount/i), '100');
    await user.selectOptions(screen.getByLabelText(/^paid by/i), 'Aarav');
    await user.selectOptions(screen.getByLabelText(/^category/i), 'Travel');
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(screen.getByLabelText('Aarav'));
    await user.click(screen.getByLabelText('Diya'));
    await user.click(screen.getByLabelText('Kabir'));
    await user.click(screen.getByRole('button', { name: 'Save expense' }));

    expect(screen.getByRole('heading', { name: 'Expenses' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Expense added: Airport cab (₹100.00)');
    expect(tableRows()).toHaveLength(1);
    expect(screen.getByText('Equally, 3 people')).toBeInTheDocument();

    const balances = balancesSection();
    expect(balances.getByText('gets back ₹66.66')).toBeInTheDocument(); // Aarav paid 100, owes the extra paisa: 33.34
    expect(balances.getAllByText('owes ₹33.33')).toHaveLength(2); // Diya and Kabir
    expect(store.getState().trip.expenses).toHaveLength(1);
    expect(window.localStorage.getItem(STORAGE_KEY)).toContain('Airport cab');
  });

  it('stays on the form and saves nothing when something is wrong', async () => {
    const { user, store } = renderApp('/expenses/new');
    await user.click(screen.getByRole('button', { name: 'Save expense' }));
    expect(screen.getByRole('heading', { name: 'Add expense' })).toBeInTheDocument();
    expect(screen.getByText('Description is required')).toBeInTheDocument();
    expect(store.getState().trip.expenses).toHaveLength(6);
  });

  it('cancel goes back without saving', async () => {
    const { user, store } = renderApp('/expenses/new');
    await user.type(screen.getByLabelText(/^description/i), 'Never saved');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('heading', { name: 'Expenses' })).toBeInTheDocument();
    expect(screen.queryByText('Never saved')).not.toBeInTheDocument();
    expect(store.getState().trip.expenses).toHaveLength(6);
  });

  it('refuses a future date typed into the date box', async () => {
    const { user } = renderApp('/expenses/new');
    fireEvent.change(screen.getByLabelText(/^date/i), { target: { value: '2999-01-01' } });
    await user.click(screen.getByRole('button', { name: 'Save expense' }));
    expect(screen.getByText('Date cannot be in the future')).toBeInTheDocument();
  });
});
