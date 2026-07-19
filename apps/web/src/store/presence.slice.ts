import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ICursorPosition, IPresenceUser } from '../interfaces';

export interface PresenceState {
  onlineUsers: Record<string, IPresenceUser>;
  cursors: Record<string, ICursorPosition>;
}

const initialState: PresenceState = {
  onlineUsers: {},
  cursors: {},
};

const presenceSlice = createSlice({
  name: 'presence',
  initialState,
  reducers: {
    userJoined(state, action: PayloadAction<IPresenceUser>) {
      state.onlineUsers[action.payload.userId] = action.payload;
    },
    userLeft(state, action: PayloadAction<{ userId: string }>) {
      delete state.onlineUsers[action.payload.userId];
      delete state.cursors[action.payload.userId];
    },
    cursorMoved(state, action: PayloadAction<ICursorPosition>) {
      state.cursors[action.payload.userId] = action.payload;
    },
    resetPresence(state) {
      state.onlineUsers = {};
      state.cursors = {};
    },
  },
});

export const { userJoined, userLeft, cursorMoved, resetPresence } = presenceSlice.actions;
export const presenceReducer = presenceSlice.reducer;
