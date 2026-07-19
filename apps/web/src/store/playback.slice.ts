import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { PlaybackStatus } from '../enums';
import { NOTE_TIME_MAX, NOTE_TIME_MIN } from '../shared';

export interface PlaybackState {
  status: PlaybackStatus;
  currentTimeSeconds: number;
}

const initialState: PlaybackState = {
  status: PlaybackStatus.STOPPED,
  currentTimeSeconds: 0,
};

function clampTime(time: number): number {
  return Math.min(NOTE_TIME_MAX, Math.max(NOTE_TIME_MIN, time));
}

const playbackSlice = createSlice({
  name: 'playback',
  initialState,
  reducers: {
    play(state) {
      if (state.currentTimeSeconds >= NOTE_TIME_MAX) state.currentTimeSeconds = 0;
      state.status = PlaybackStatus.PLAYING;
    },
    pause(state) {
      state.status = PlaybackStatus.PAUSED;
    },
    stop(state) {
      state.status = PlaybackStatus.STOPPED;
      state.currentTimeSeconds = 0;
    },
    tick(state, action: PayloadAction<number>) {
      const next = state.currentTimeSeconds + action.payload;
      if (next >= NOTE_TIME_MAX) {
        state.currentTimeSeconds = NOTE_TIME_MAX;
        state.status = PlaybackStatus.STOPPED;
      } else {
        state.currentTimeSeconds = next;
      }
    },
    seekTo(state, action: PayloadAction<number>) {
      state.currentTimeSeconds = clampTime(action.payload);
    },
    seekBy(state, action: PayloadAction<number>) {
      state.currentTimeSeconds = clampTime(state.currentTimeSeconds + action.payload);
    },
  },
});

export const { play, pause, stop, tick, seekTo, seekBy } = playbackSlice.actions;
export const playbackReducer = playbackSlice.reducer;
