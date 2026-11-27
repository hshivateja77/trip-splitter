import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

interface UiState {
  /** One-off message shown on the Expenses page, e.g. after saving. Never persisted. */
  notice: string | null;
}

const initialState: UiState = { notice: null };

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    showNotice(state, action: PayloadAction<string>) {
      state.notice = action.payload;
    },
    clearNotice(state) {
      state.notice = null;
    },
  },
});

export const { showNotice, clearNotice } = uiSlice.actions;
export const uiReducer = uiSlice.reducer;
