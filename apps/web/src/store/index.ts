import { configureStore } from '@reduxjs/toolkit';
import { authReducer } from './auth.slice';
import { songReducer } from './song.slice';
import { noteReducer } from './note.slice';
import { uiReducer } from './ui.slice';
import { presenceReducer } from './presence.slice';
import { playbackReducer } from './playback.slice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    song: songReducer,
    note: noteReducer,
    ui: uiReducer,
    presence: presenceReducer,
    playback: playbackReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
