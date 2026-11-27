import { createSlice, nanoid } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { sampleTrip } from '../data/sampleTrip';
import type { Expense, NewExpense, TripData } from '../types';

const initialState: TripData = sampleTrip;

const tripSlice = createSlice({
  name: 'trip',
  initialState,
  reducers: {
    addExpense: {
      reducer(state, action: PayloadAction<Expense>) {
        state.expenses.push(action.payload);
      },
      // The id is generated in `prepare` so the reducer stays pure.
      prepare(expense: NewExpense) {
        return { payload: { ...expense, id: nanoid() } };
      },
    },
    removeExpense(state, action: PayloadAction<string>) {
      state.expenses = state.expenses.filter((expense) => expense.id !== action.payload);
    },
  },
});

export const { addExpense, removeExpense } = tripSlice.actions;
export const tripReducer = tripSlice.reducer;
