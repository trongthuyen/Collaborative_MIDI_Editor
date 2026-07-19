import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import type { ISong, ICreateSongDTO, IUpdateSongDTO } from '../shared';
import { SongService } from '../services/song.service';

export interface SongState {
  songs: ISong[];
  currentSong: ISong | null;
  loading: boolean;
  error: string | null;
}

const initialState: SongState = {
  songs: [],
  currentSong: null,
  loading: false,
  error: null,
};

export const fetchSongsThunk = createAsyncThunk('song/fetchAll', async () => {
  return SongService.getAll();
});

export const fetchSongThunk = createAsyncThunk('song/fetchOne', async (songId: string) => {
  return SongService.getById(songId);
});

export const createSongThunk = createAsyncThunk('song/create', async (dto: ICreateSongDTO) => {
  return SongService.create(dto);
});

export const updateSongThunk = createAsyncThunk('song/update', async (arg: { songId: string; dto: IUpdateSongDTO }) => {
  return SongService.update(arg.songId, arg.dto);
});

const songSlice = createSlice({
  name: 'song',
  initialState,
  reducers: {
    setCurrentSong(state, action: PayloadAction<ISong | null>) {
      state.currentSong = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSongsThunk.pending, (s) => {
        s.loading = true;
      })
      .addCase(fetchSongsThunk.fulfilled, (s, a) => {
        s.loading = false;
        s.songs = a.payload;
      })
      .addCase(fetchSongsThunk.rejected, (s, a) => {
        s.loading = false;
        s.error = a.error.message ?? 'Failed to load songs';
      })
      .addCase(fetchSongThunk.pending, (s) => {
        s.loading = true;
      })
      .addCase(fetchSongThunk.fulfilled, (s, a) => {
        s.loading = false;
        s.currentSong = a.payload;
      })
      .addCase(fetchSongThunk.rejected, (s, a) => {
        s.loading = false;
        s.error = a.error.message ?? 'Failed to load song';
      })
      .addCase(createSongThunk.fulfilled, (s, a) => {
        s.songs.push(a.payload);
      })
      .addCase(updateSongThunk.fulfilled, (s, a) => {
        if (s.currentSong?.songId === a.payload.songId) {
          s.currentSong = { ...s.currentSong, ...a.payload };
        }
        const idx = s.songs.findIndex((song) => song.songId === a.payload.songId);
        if (idx !== -1) s.songs[idx] = a.payload;
      });
  },
});

export const { setCurrentSong } = songSlice.actions;
export const songReducer = songSlice.reducer;
