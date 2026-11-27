import { createSelector } from '@reduxjs/toolkit';
import { computeBalances } from '../lib/balances';
import { sortNewestFirst } from '../lib/expenses';
import type { RootState } from './index';

export const selectMembers = (state: RootState) => state.trip.members;
export const selectExpenses = (state: RootState) => state.trip.expenses;
export const selectNotice = (state: RootState) => state.ui.notice;

export const selectSortedExpenses = createSelector([selectExpenses], sortNewestFirst);
export const selectBalances = createSelector([selectMembers, selectExpenses], computeBalances);
