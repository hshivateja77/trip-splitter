import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ExpenseForm } from './ExpenseForm';
import { sampleTrip } from '../data/sampleTrip';

const TODAY = '2026-11-27';

function setup() {
  const onSubmit = vi.fn();
  const onCancel = vi.fn();
  const user = userEvent.setup();
  render(<ExpenseForm members={sampleTrip.members} today={TODAY} onSubmit={onSubmit} onCancel={onCancel} />);
  return { user, onSubmit, onCancel };
}

const save = () => screen.getByRole('button', { name: 'Save expense' });

describe('ExpenseForm validation', () => {
  it('shows nothing until Save is pressed', () => {
    setup();
    expect(screen.queryByText('Description is required')).not.toBeInTheDocument();
  });

  it('shows an error next to every broken field and saves nothing', async () => {
    const { user, onSubmit } = setup();
    fireEvent.change(screen.getByLabelText(/^date/i), { target: { value: '' } });
    await user.click(save());

    expect(screen.getByLabelText(/^description/i)).toHaveAccessibleDescription(/Description is required/);
    expect(screen.getByLabelText(/^amount/i)).toHaveAccessibleDescription('Amount is required');
    expect(screen.getByLabelText(/^paid by/i)).toHaveAccessibleDescription('Select who paid');
    expect(screen.getByLabelText(/^date/i)).toHaveAccessibleDescription('Date is required');
    expect(screen.getByLabelText(/^category/i)).toHaveAccessibleDescription('Select a category');
    expect(screen.getByLabelText(/^description/i)).toBeInvalid();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('moves focus to the first field with a problem', async () => {
    const { user } = setup();
    await user.click(save());
    expect(screen.getByLabelText(/^description/i)).toHaveFocus();
  });

  it('explains a negative amount', async () => {
    const { user, onSubmit } = setup();
    await user.type(screen.getByLabelText(/^amount/i), '-20');
    await user.click(save());
    expect(screen.getByText('Amount must be more than ₹0')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects a future date', async () => {
    const { user } = setup();
    fireEvent.change(screen.getByLabelText(/^date/i), { target: { value: '2026-12-01' } });
    await user.click(save());
    expect(screen.getByText('Date cannot be in the future')).toBeInTheDocument();
  });

  it('requires at least one member for an equal split', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(save());
    expect(screen.getByText('Select at least one member')).toBeInTheDocument();
  });

  it('shows how much is left to assign for exact amounts', async () => {
    const { user, onSubmit } = setup();
    await user.type(screen.getByLabelText(/^description/i), 'Cab');
    await user.type(screen.getByLabelText(/^amount/i), '100');
    await user.selectOptions(screen.getByLabelText(/^paid by/i), 'Diya');
    await user.selectOptions(screen.getByLabelText(/^category/i), 'Travel');
    await user.click(screen.getByLabelText('Exact amounts'));
    await user.type(screen.getByLabelText('Aarav'), '50');
    await user.type(screen.getByLabelText('Diya'), '37.50');

    expect(screen.getByText('₹12.50 left to assign')).toBeInTheDocument();
    await user.click(save());
    expect(screen.getByText('₹12.50 left to assign')).toHaveAttribute('data-focus-on-error', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('requires percentages to total exactly 100 and checks each value', async () => {
    const { user, onSubmit } = setup();
    await user.type(screen.getByLabelText(/^description/i), 'Cab');
    await user.type(screen.getByLabelText(/^amount/i), '100');
    await user.selectOptions(screen.getByLabelText(/^paid by/i), 'Diya');
    await user.selectOptions(screen.getByLabelText(/^category/i), 'Travel');
    await user.click(screen.getByLabelText('Percentages'));
    await user.type(screen.getByLabelText('Aarav'), '60');
    await user.type(screen.getByLabelText('Diya'), '30');
    expect(screen.getByText('10% left to assign')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Kabir'), '140');
    await user.click(save());
    expect(screen.getByLabelText('Kabir')).toHaveAccessibleDescription('Must be between 0 and 100');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('ExpenseForm saving', () => {
  it('saves a valid equal split, with the payer left out of it', async () => {
    const { user, onSubmit } = setup();
    await user.type(screen.getByLabelText(/^description/i), '  Groceries ');
    await user.type(screen.getByLabelText(/^amount/i), '1250.50');
    await user.selectOptions(screen.getByLabelText(/^paid by/i), 'Meera');
    await user.selectOptions(screen.getByLabelText(/^category/i), 'Food');
    await user.click(screen.getByLabelText('Meera')); // untick the payer
    await user.click(save());

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      description: 'Groceries',
      amount: 125050,
      paidBy: 'm4',
      date: TODAY,
      category: 'Food',
      split: { type: 'equal', memberIds: ['m1', 'm2', 'm3', 'm5'] },
    });
  });

  it('saves exact amounts in paise', async () => {
    const { user, onSubmit } = setup();
    await user.type(screen.getByLabelText(/^description/i), 'Scuba');
    await user.type(screen.getByLabelText(/^amount/i), '300');
    await user.selectOptions(screen.getByLabelText(/^paid by/i), 'Kabir');
    await user.selectOptions(screen.getByLabelText(/^category/i), 'Activities');
    await user.click(screen.getByLabelText('Exact amounts'));
    await user.type(screen.getByLabelText('Kabir'), '100.50');
    await user.type(screen.getByLabelText('Rohan'), '199.50');
    expect(screen.getByText('All ₹300.00 assigned')).toBeInTheDocument();
    await user.click(save());

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 30000, split: { type: 'exact', shares: { m3: 10050, m5: 19950 } } }),
    );
  });

  it('saves percentages and previews each share', async () => {
    const { user, onSubmit } = setup();
    await user.type(screen.getByLabelText(/^description/i), 'Cab');
    await user.type(screen.getByLabelText(/^amount/i), '1499.99');
    await user.selectOptions(screen.getByLabelText(/^paid by/i), 'Aarav');
    await user.selectOptions(screen.getByLabelText(/^category/i), 'Travel');
    await user.click(screen.getByLabelText('Percentages'));
    await user.type(screen.getByLabelText('Aarav'), '33.33');
    await user.type(screen.getByLabelText('Diya'), '33.33');
    await user.type(screen.getByLabelText('Kabir'), '33.34');

    expect(screen.getByText('₹500.09')).toBeInTheDocument();
    await user.click(save());
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ split: { type: 'percent', shares: { m1: 33.33, m2: 33.33, m3: 33.34 } } }),
    );
  });

  it('cancels without saving', async () => {
    const { user, onSubmit, onCancel } = setup();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
