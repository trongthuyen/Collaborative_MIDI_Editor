import React, { useState, useCallback } from 'react';
import { useAppSelector, useAppDispatch } from '../../hooks/use-store';
import { updateSongThunk } from '../../store/song.slice';
import {
  GRADIENT_PANEL,
  GRADIENT_NEON,
  GRADIENT_DIVIDER,
  BORDER_PURPLE_LIGHT,
  SHADOW_PANEL,
} from '../../constants/colors';

interface SongPanelProps {
  onClose?: () => void;
}

export const SongPanel: React.FC<SongPanelProps> = ({ onClose }) => {
  const dispatch = useAppDispatch();
  const song = useAppSelector((s) => s.song.currentSong);
  const noteCount = useAppSelector((s) => {
    if (!song) return 0;
    return s.note.notesBySong[song.songId]?.length ?? 0;
  });

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');

  const startEditing = useCallback(() => {
    if (!song) return;
    setTitleDraft(song.title);
    setEditingTitle(true);
  }, [song]);

  const saveTitle = useCallback(() => {
    if (!song || !titleDraft.trim()) {
      setEditingTitle(false);
      return;
    }
    dispatch(updateSongThunk({ songId: song.songId, dto: { title: titleDraft.trim() } }));
    setEditingTitle(false);
  }, [song, titleDraft, dispatch]);

  if (!song) return null;

  return (
    <div
      className="w-full md:w-72 flex flex-col gap-4 p-5 overflow-y-auto animate-slide-up shrink-0"
      style={{
        background: GRADIENT_PANEL,
        borderLeft: `1px solid ${BORDER_PURPLE_LIGHT}`,
        boxShadow: SHADOW_PANEL,
      }}
    >
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          {editingTitle ? (
            <input
              className="ama-input w-full text-lg font-display font-bold"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveTitle();
                if (e.key === 'Escape') setEditingTitle(false);
              }}
              autoFocus
            />
          ) : (
            <h3
              className="font-display font-bold text-xl leading-tight truncate cursor-pointer hover:opacity-80 transition-opacity"
              style={{
                background: GRADIENT_NEON,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
              onClick={startEditing}
              title="Click to rename"
            >
              {song.title}
            </h3>
          )}
        </div>
        <button
          type="button"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-ama-muted hover:text-ama-text hover:bg-white/10 transition-colors shrink-0"
          onClick={onClose}
          title="Close (Esc)"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div
        className="h-px w-full"
        style={{
          background: GRADIENT_DIVIDER,
        }}
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-ama-purple uppercase tracking-widest">Song ID</span>
          <span className="text-sm text-ama-muted font-mono break-all">{song.songId}</span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-ama-cyan uppercase tracking-widest">Notes</span>
          <span className="text-sm text-ama-text font-semibold">{noteCount}</span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-ama-pink uppercase tracking-widest">Created by</span>
          <span className="text-sm text-ama-muted font-mono">{song.createdBy}</span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-ama-yellow uppercase tracking-widest">Created</span>
          <span className="text-sm text-ama-muted">{new Date(song.createdAt).toLocaleString()}</span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-ama-green uppercase tracking-widest">Updated</span>
          <span className="text-sm text-ama-muted">{new Date(song.updatedAt).toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
};
