import React, { useState, useEffect } from 'react';
import { useAppSelector, useAppDispatch } from '../../hooks/use-store';
import { fetchSongsThunk, fetchSongThunk, createSongThunk, setCurrentSong } from '../../store/song.slice';
import { fetchAllNotesThunk } from '../../store/note.slice';
import { logout } from '../../store/auth.slice';
import { PresenceBar } from '../Presence';
import {
  BG_SURFACE,
  BORDER,
  TEXT,
  BORDER_PURPLE,
  GRADIENT_HEADER,
  GRADIENT_NEON,
  GRADIENT_NEON_FULL,
} from '../../constants/colors';

const SONG_ID_PARAM = 'song_id';

function syncUrl(songId: string | null) {
  const url = new URL(window.location.href);
  if (songId) {
    url.searchParams.set(SONG_ID_PARAM, songId);
  } else {
    url.searchParams.delete(SONG_ID_PARAM);
  }
  window.history.replaceState(null, '', url.toString());
}

interface TopBarProps {
  showSongPanel: boolean;
  onToggleSongPanel: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ showSongPanel, onToggleSongPanel }) => {
  const dispatch = useAppDispatch();
  const currentSong = useAppSelector((s) => s.song.currentSong);
  const songs = useAppSelector((s) => s.song.songs);
  const userEmail = useAppSelector((s) => s.auth.user?.email);
  const [newTitle, setNewTitle] = useState('');
  const [showNewSong, setShowNewSong] = useState(false);

  const handleSelectSong = async (songId: string) => {
    const result = await dispatch(fetchSongThunk(songId));
    if (fetchSongThunk.fulfilled.match(result)) {
      dispatch(setCurrentSong(result.payload));
      dispatch(fetchAllNotesThunk(songId));
      syncUrl(songId);
    }
  };

  const handleCreateSong = async () => {
    if (!newTitle.trim()) return;
    const result = await dispatch(createSongThunk({ title: newTitle.trim() }));
    if (createSongThunk.fulfilled.match(result)) {
      setNewTitle('');
      setShowNewSong(false);
      handleSelectSong(result.payload.songId);
    }
  };

  useEffect(() => {
    dispatch(fetchSongsThunk());
  }, [dispatch]);

  // Auto-pick the song from the URL on first load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const songIdFromUrl = params.get(SONG_ID_PARAM);
    if (songIdFromUrl && songs.length > 0 && !currentSong) {
      handleSelectSong(songIdFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songs]);

  return (
    <header
      className="h-12 md:h-14 flex items-center px-3 md:px-5 gap-2 md:gap-4 shrink-0 relative overflow-hidden"
      style={{
        background: GRADIENT_HEADER,
        borderBottom: `1px solid ${BORDER_PURPLE}`,
        boxShadow: '0 1px 20px rgba(168,85,247,0.08), 0 4px 0 rgba(0,0,0,0.4)',
      }}
    >
      <div
        className="absolute bottom-0 left-0 right-0 h-[1px]"
        style={{
          background: GRADIENT_NEON_FULL,
          opacity: 0.7,
        }}
      />

      <span
        className="font-display font-extrabold text-base md:text-lg tracking-tight shrink-0 hidden sm:block"
        style={{
          background: GRADIENT_NEON,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          filter: 'drop-shadow(0 0 8px rgba(168,85,247,0.5))',
        }}
      >
        AMA-MIDI
      </span>

      <div className="flex items-center gap-2 flex-1">
        <select
          className="rounded-xl px-2 md:px-4 py-1.5 md:py-2 text-xs md:text-sm
                     focus:border-ama-purple transition-all duration-200 max-w-[120px] md:max-w-xs
                     hover:border-ama-purple/50 font-sans"
          style={{
            background: BG_SURFACE,
            border: `1px solid ${BORDER}`,
            color: TEXT,
            boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.3)',
          }}

          value={currentSong?.songId ?? ''}
          onChange={(e) => {
            const id = e.target.value;
            if (id) {
              handleSelectSong(id);
            } else {
              syncUrl(null);
            }
          }}
        >
          <option value="">Select a song...</option>
          {songs.map((s) => (
            <option key={s.songId} value={s.songId}>
              {s.title}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="relative px-2 md:px-4 py-1.5 md:py-2 text-xs md:text-sm font-semibold text-ama-cyan rounded-xl
                     border border-ama-cyan/30 bg-ama-cyan/5
                     hover:bg-ama-cyan/15 hover:border-ama-cyan/60 hover:shadow-neon-cyan
                     active:scale-95 transition-all duration-200 shrink-0"
          onClick={() => setShowNewSong(!showNewSong)}
        >
          New song
        </button>

        {showNewSong && (
          <div className="flex gap-2">
            <input
              className="rounded-xl px-3 py-2 text-sm
                         focus:border-ama-pink focus:shadow-neon-pink
                         placeholder:text-ama-muted/50 w-44 transition-all duration-200"
              style={{ background: BG_SURFACE, border: `1px solid ${BORDER}`, color: TEXT }}
              placeholder="Song title..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateSong()}
              autoFocus
            />
            <button
              type="button"
              className="px-4 py-2 text-sm font-semibold rounded-xl text-white
                         bg-gradient-to-r from-ama-pink to-ama-purple
                         hover:shadow-neon-pink active:scale-95 transition-all duration-200"
              onClick={handleCreateSong}
            >
              Create
            </button>
          </div>
        )}
      </div>

      {currentSong && (
        <>
          <PresenceBar />

          <button
            type="button"
            className="text-sm font-semibold truncate max-w-[12rem] px-4 py-1.5 rounded-full shrink-0 transition-all duration-200"
            style={{
              background: showSongPanel
                ? 'linear-gradient(135deg, rgba(168,85,247,0.25), rgba(255,45,149,0.25))'
                : 'linear-gradient(135deg, rgba(168,85,247,0.12), rgba(255,45,149,0.12))',
              border: showSongPanel ? `1px solid rgba(168,85,247,0.5)` : `1px solid ${BORDER_PURPLE}`,
              color: TEXT,
            }}
            onClick={onToggleSongPanel}
            title="Toggle song info"
          >
            {currentSong.title}
          </button>
        </>
      )}

      <span className="text-xs text-ama-muted truncate max-w-[10rem] hidden md:block">{userEmail}</span>

      <button
        type="button"
        className="text-xs font-semibold text-ama-muted hover:text-ama-pink px-3 py-2 rounded-xl
                   hover:bg-ama-pink/10 transition-all duration-200 active:scale-95 shrink-0"
        onClick={() => dispatch(logout())}
      >
        Logout
      </button>
    </header>
  );
};
