import React, { useState, useEffect } from 'react';
import { useAppSelector, useAppDispatch } from '../../hooks/use-store';
import { updateNoteThunk, deleteNoteThunk, selectNote } from '../../store/note.slice';
import { NOTE_COLORS, NOTE_TIME_MAX, TRACK_COUNT } from '../../shared';
import {
  TRACK_NEON_COLORS,
  GRADIENT_PANEL,
  GRADIENT_CTA,
  PURPLE,
  WHITE,
  BORDER_PURPLE_LIGHT,
  SHADOW_PANEL,
  SHADOW_PURPLE_BTN,
} from '../../constants/colors';
import type { IUpdateNoteDTO, INote } from '../../shared';

interface NoteEditorProps {
  trackUpdate?: (noteId: string, prevTrack: number, prevTime: number, nextTrack: number, nextTime: number) => void;
  trackDelete?: (noteId: string, snapshot: INote) => void;
  onClose?: () => void;
}

export const NoteEditor: React.FC<NoteEditorProps> = ({ trackUpdate, trackDelete, onClose }) => {
  const dispatch = useAppDispatch();
  const viewMode = useAppSelector((s) => s.ui.viewMode);
  const selectedNoteId = useAppSelector((s) => s.note.selectedNoteId);
  const note = useAppSelector((s) => {
    if (!selectedNoteId) return null;
    for (const arr of Object.values(s.note.notesBySong)) {
      const found = arr.find((n) => n.noteId === selectedNoteId);
      if (found) return found;
    }
    return null;
  });

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [track, setTrack] = useState(1);
  const [time, setTime] = useState(0);
  const [color, setColor] = useState(NOTE_COLORS[0]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setDescription(note.description);
      setTrack(note.track);
      setTime(Number(note.time));
      setColor(note.color);
      setSaved(false);
    }
  }, [note]);

  if (!note) {
    return (
      <div
        className="w-full md:w-80 flex items-center justify-center p-6"
        style={{
          background: GRADIENT_PANEL,
          borderLeft: `1px solid ${BORDER_PURPLE_LIGHT}`,
        }}
      >
        <div className="text-center">
          <p className="text-ama-muted text-sm font-medium">Select a note on the piano roll to edit</p>
        </div>
      </div>
    );
  }

  const handleSave = () => {
    if (viewMode || !note) return;
    const dto: IUpdateNoteDTO = { title, description, track, time, color };
    const prevTrack = note.track;
    const prevTime = Number(note.time);
    trackUpdate?.(note.noteId, prevTrack, prevTime, dto.track ?? prevTrack, dto.time ?? prevTime);
    dispatch(updateNoteThunk({ noteId: note.noteId, dto }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleDelete = () => {
    if (viewMode || !note) return;
    trackDelete?.(note.noteId, note);
    dispatch(deleteNoteThunk(note.noteId));
    dispatch(selectNote(null));
  };

  return (
    <div
      className="w-full md:w-80 flex flex-col gap-5 p-5 overflow-y-auto animate-slide-up shrink-0"
      style={{
        background: GRADIENT_PANEL,
        borderLeft: `1px solid ${BORDER_PURPLE_LIGHT}`,
        boxShadow: SHADOW_PANEL,
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl shrink-0"
          style={{
            background: `linear-gradient(135deg, ${color}, ${color}88)`,
            boxShadow: `0 0 16px ${color}44`,
          }}
        />
        <div className="flex-1 min-w-0">
          <h3 className="font-display font-bold text-ama-text text-lg leading-tight truncate">
            {viewMode ? 'View Note' : 'Edit Note'}
          </h3>
          <p className="text-ama-muted text-xs">ID: {note.noteId.slice(0, 8)}...</p>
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
        {viewMode && (
          <span className="ml-auto text-ama-yellow text-xs font-semibold px-2 py-0.5 rounded-full border border-ama-yellow/30 bg-ama-yellow/10">
            View only
          </span>
        )}
        {!viewMode && saved && (
          <span className="ml-auto text-ama-green text-xs font-semibold animate-bounce-in">Saved</span>
        )}
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-ama-purple uppercase tracking-widest">Title</span>
        <input
          className="ama-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note title..."
          disabled={viewMode}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-ama-cyan uppercase tracking-widest">Description</span>
        <textarea
          className="ama-input resize-none h-24"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe this note..."
          disabled={viewMode}
        />
      </label>

      <div className="flex gap-3">
        <label className="flex-1 flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ama-pink uppercase tracking-widest">Track</span>
          <select
            className="ama-input"
            value={track}
            onChange={(e) => setTrack(Number(e.target.value))}
            disabled={viewMode}
          >
            {Array.from({ length: TRACK_COUNT }, (_, i) => i + 1).map((t) => (
              <option key={t} value={t}>
                Track {t}
              </option>
            ))}
          </select>
        </label>

        <label className="flex-1 flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ama-yellow uppercase tracking-widest">Time (s)</span>
          <input
            type="number"
            min={0}
            max={NOTE_TIME_MAX}
            step={0.5}
            className="ama-input"
            value={time}
            onChange={(e) => setTime(Number(e.target.value))}
            disabled={viewMode}
          />
        </label>
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-ama-purple uppercase tracking-widest">Color</span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="w-8 h-8 rounded-xl transition-all duration-200 active:scale-90 flex items-center justify-center text-[10px] font-bold"
            style={{
              background: `linear-gradient(135deg, ${TRACK_NEON_COLORS[track - 1]}, ${TRACK_NEON_COLORS[track - 1]}88)`,
              border: color === TRACK_NEON_COLORS[track - 1] ? `2.5px solid ${WHITE}` : '2px solid transparent',
              boxShadow:
                color === TRACK_NEON_COLORS[track - 1]
                  ? `0 0 14px ${TRACK_NEON_COLORS[track - 1]}, 0 0 4px ${TRACK_NEON_COLORS[track - 1]}`
                  : '0 0 0 transparent',
              transform: color === TRACK_NEON_COLORS[track - 1] ? 'scale(1.15)' : 'scale(1)',
            }}
            onClick={() => setColor(TRACK_NEON_COLORS[track - 1])}
            disabled={viewMode}
            title={`Track ${track} color`}
          >
            T{track}
          </button>
          {NOTE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Set note color to ${c}`}
              className="w-8 h-8 rounded-xl transition-all duration-200 active:scale-90"
              style={{
                background: `linear-gradient(135deg, ${c}, ${c}88)`,
                border: color === c ? `2.5px solid ${WHITE}` : '2px solid transparent',
                boxShadow: color === c ? `0 0 14px ${c}, 0 0 4px ${c}` : '0 0 0 transparent',
                transform: color === c ? 'scale(1.15)' : 'scale(1)',
              }}
              onClick={() => setColor(c)}
              disabled={viewMode}
            />
          ))}
        </div>
      </label>

      <div className="flex gap-3 mt-1">
        <button
          type="button"
          className="ama-btn flex-1 py-2.5 text-sm text-white rounded-xl font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            background: viewMode ? '#555' : GRADIENT_CTA,
            boxShadow: viewMode ? 'none' : SHADOW_PURPLE_BTN,
          }}
          onClick={handleSave}
          disabled={viewMode}
        >
          Save
        </button>
        <button
          type="button"
          className="flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200
                     border border-red-500/30 text-red-400 disabled:opacity-30 disabled:cursor-not-allowed
                     hover:bg-red-500/15 hover:border-red-500/60
                     hover:shadow-[0_0_16px_rgba(239,68,68,0.3)]
                     active:scale-95"
          onClick={handleDelete}
          disabled={viewMode}
        >
          Delete
        </button>
      </div>
    </div>
  );
};
