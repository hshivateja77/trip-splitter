import { combineReducers, configureStore, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import { saveExpenses } from '../lib/storage';
import { addExpense, removeExpense, tripReducer } from './tripSlice';
import { uiReducer } from './uiSlice';

const rootReducer = combineReducers({ trip: tripReducer, ui: uiReducer });

export type RootState = ReturnType<typeof rootReducer>;

/**
 * Persistence lives in a listener middleware: components never touch localStorage, and the
 * only writes happen right after an action that really changed the expenses.
 */
const persistence = createListenerMiddleware<RootState>();
persistence.startListening({
  matcher: isAnyOf(addExpense, removeExpense),
  effect: (_action, api) => {
    saveExpenses(api.getState().trip.expenses);
  },
});

export function setupStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().prepend(persistence.middleware),
  });
}

export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];
