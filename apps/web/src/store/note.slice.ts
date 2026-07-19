import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import type { INote, ICreateNoteDTO, IUpdateNoteDTO } from '../shared';
import { NoteService } from '../services/note.service';

export interface NoteState {
  notesBySong: Record<string, INote[]>;
  selectedNoteId: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: NoteState = {
  notesBySong: {},
  selectedNoteId: null,
  loading: false,
  error: null,
};

export const fetchAllNotesThunk = createAsyncThunk('note/fetchAllBySong', async (songId: string) => {
  const notes = await NoteService.getAllBySongId(songId);
  return { songId, notes };
});

export const createNoteThunk = createAsyncThunk('note/create', async (arg: { songId: string; dto: ICreateNoteDTO }) => {
  return NoteService.create(arg.songId, arg.dto);
});

export const updateNoteThunk = createAsyncThunk('note/update', async (arg: { noteId: string; dto: IUpdateNoteDTO }) => {
  return NoteService.update(arg.noteId, arg.dto);
});

export const deleteNoteThunk = createAsyncThunk('note/delete', async (noteId: string) => {
  await NoteService.delete(noteId);
  return noteId;
});

const noteSlice = createSlice({
  name: 'note',
  initialState,
  reducers: {
    selectNote(state, action: PayloadAction<string | null>) {
      state.selectedNoteId = action.payload;
    },
    addNoteOptimistic(state, action: PayloadAction<{ songId: string; note: INote }>) {
      const { songId, note } = action.payload;
      if (!state.notesBySong[songId]) state.notesBySong[songId] = [];
      const exists = state.notesBySong[songId].some((n) => n.noteId === note.noteId);
      if (!exists) state.notesBySong[songId].push(note);
    },
    updateNoteOptimistic(state, action: PayloadAction<{ songId: string; note: INote }>) {
      const { songId, note } = action.payload;
      if (state.notesBySong[songId]) {
        const idx = state.notesBySong[songId].findIndex((n) => n.noteId === note.noteId);
        if (idx !== -1) state.notesBySong[songId][idx] = note;
      }
    },
    removeNoteOptimistic(state, action: PayloadAction<{ songId: string; noteId: string }>) {
      const { songId, noteId } = action.payload;
      if (state.notesBySong[songId]) {
        state.notesBySong[songId] = state.notesBySong[songId].filter((n) => n.noteId !== noteId);
      }
    },
    replaceNotes(state, action: PayloadAction<{ songId: string; notes: INote[] }>) {
      state.notesBySong[action.payload.songId] = action.payload.notes;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllNotesThunk.pending, (s) => {
        s.loading = true;
        s.error = null;
      })
      .addCase(fetchAllNotesThunk.fulfilled, (s, a) => {
        s.loading = false;
        s.notesBySong[a.payload.songId] = a.payload.notes;
      })
      .addCase(fetchAllNotesThunk.rejected, (s, a) => {
        s.loading = false;
        s.error = a.error.message ?? 'Failed to load notes';
      })
      .addCase(createNoteThunk.fulfilled, (s, a) => {
        const note = a.payload;
        if (!s.notesBySong[note.songId]) s.notesBySong[note.songId] = [];
        const exists = s.notesBySong[note.songId].some((n) => n.noteId === note.noteId);
        if (!exists) s.notesBySong[note.songId].push(note);
      })
      .addCase(createNoteThunk.rejected, (s, a) => {
        s.error = a.error.message ?? 'Could not create note (position may already be taken)';
      })
      .addCase(updateNoteThunk.fulfilled, (s, a) => {
        const note = a.payload;
        if (s.notesBySong[note.songId]) {
          const idx = s.notesBySong[note.songId].findIndex((n) => n.noteId === note.noteId);
          if (idx !== -1) s.notesBySong[note.songId][idx] = note;
        }
      })
      .addCase(updateNoteThunk.rejected, (s, a) => {
        s.error = a.error.message ?? 'Could not update note';
      })
      .addCase(deleteNoteThunk.fulfilled, (s, a) => {
        const noteId = a.payload;
        for (const songId of Object.keys(s.notesBySong)) {
          s.notesBySong[songId] = s.notesBySong[songId].filter((n) => n.noteId !== noteId);
        }
      });
  },
});

export const { selectNote, addNoteOptimistic, updateNoteOptimistic, removeNoteOptimistic, replaceNotes } =
  noteSlice.actions;
export const noteReducer = noteSlice.reducer;
