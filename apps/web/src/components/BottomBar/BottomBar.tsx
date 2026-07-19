import React from 'react';
import { useAppSelector, useAppDispatch } from '../../hooks/use-store';
import { toggleSnapToGrid, setGridSize, setZoomLevel, toggleViewMode } from '../../store/ui.slice';
import type { useUndoRedo } from '../../hooks/use-undo-redo';
import { BG_SURFACE, BORDER, BORDER_PURPLE, GRADIENT_BOTTOM, GRADIENT_NEON_FULL } from '../../constants/colors';

interface BottomBarProps {
  undoRedo: ReturnType<typeof useUndoRedo>;
}

export const BottomBar: React.FC<BottomBarProps> = ({ undoRedo }) => {
  const dispatch = useAppDispatch();
  const snapToGrid = useAppSelector((s) => s.ui.snapToGrid);
  const gridSize = useAppSelector((s) => s.ui.gridSize);
  const zoomLevel = useAppSelector((s) => s.ui.zoomLevel);
  const viewMode = useAppSelector((s) => s.ui.viewMode);
  const currentSong = useAppSelector((s) => s.song.currentSong);
  const noteCount = useAppSelector((s) => (currentSong ? (s.note.notesBySong[currentSong.songId]?.length ?? 0) : 0));

  const { undo, redo, canUndo, canRedo } = undoRedo;

  const btn = 'text-xs font-semibold px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95';
  const iconBtn = 'text-xs font-bold px-2 py-1 rounded-lg transition-all duration-200 active:scale-90';

  return (
    <div
      className="min-h-[2.5rem] flex items-center flex-wrap px-2 md:px-5 gap-1.5 md:gap-4 shrink-0 relative py-1"
      style={{
        background: GRADIENT_BOTTOM,
        borderTop: `1px solid ${BORDER_PURPLE}`,
        boxShadow: '0 -1px 16px rgba(168,85,247,0.06)',
      }}
    >
      <div
        className="absolute top-0 left-0 right-0 h-[1px]"
        style={{
          background: GRADIENT_NEON_FULL,
          opacity: 0.6,
        }}
      />

      <button
        type="button"
        className={`${iconBtn} text-ama-cyan hover:text-ama-cyan/80 hover:bg-ama-cyan/10 disabled:opacity-30 disabled:cursor-not-allowed`}
        disabled={!canUndo}
        onClick={undo}
        title="Undo (Ctrl+Z)"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="1 4 1 10 7 10" />
          <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
        </svg>
      </button>
      <button
        type="button"
        className={`${iconBtn} text-ama-cyan hover:text-ama-cyan/80 hover:bg-ama-cyan/10 disabled:opacity-30 disabled:cursor-not-allowed`}
        disabled={!canRedo}
        onClick={redo}
        title="Redo (Ctrl+Shift+Z)"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="23 4 23 10 17 10" />
          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
        </svg>
      </button>

      <div className="h-5 w-px bg-ama-border/50" />

      <button
        type="button"
        className={`${btn} ${
          viewMode
            ? 'text-ama-yellow bg-ama-yellow/10 border border-ama-yellow/30'
            : 'text-ama-muted hover:text-ama-text hover:bg-white/5'
        }`}
        onClick={() => dispatch(toggleViewMode())}
        title={viewMode ? 'Unlock editing' : 'Lock canvas (view-only)'}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="inline mr-1.5 -mt-px"
        >
          {viewMode ? (
            <>
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </>
          ) : (
            <>
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 9.9-1" />
            </>
          )}
        </svg>
        {viewMode ? 'Locked' : 'Unlocked'}
      </button>

      <div className="h-5 w-px bg-ama-border/50" />

      <button
        type="button"
        className={`${btn} ${
          snapToGrid
            ? 'text-ama-green bg-ama-green/10 border border-ama-green/30'
            : 'text-ama-muted hover:text-ama-text hover:bg-white/5'
        }`}
        onClick={() => dispatch(toggleSnapToGrid())}
      >
        Snap: {snapToGrid ? 'ON' : 'OFF'}
      </button>

      <select
        className="text-xs font-semibold rounded-lg
                   px-2 py-1.5 text-ama-muted hover:border-ama-purple/40 transition-all duration-200"
        style={{ background: BG_SURFACE, border: `1px solid ${BORDER}` }}
        value={gridSize}
        onChange={(e) => dispatch(setGridSize(Number(e.target.value)))}
      >
        <option value={0.25}>Grid: 1/4</option>
        <option value={0.5}>Grid: 1/2</option>
        <option value={1.0}>Grid: 1s</option>
        <option value={2.0}>Grid: 2s</option>
        <option value={5.0}>Grid: 5s</option>
        <option value={10.0}>Grid: 10s</option>
      </select>

      <div className="flex items-center gap-1">
        <button
          type="button"
          className={`${iconBtn} text-ama-purple hover:text-ama-purple/80 hover:bg-ama-purple/10`}
          onClick={() => dispatch(setZoomLevel(Math.max(0.25, zoomLevel - 0.25)))}
          title="Zoom out"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
        <span className="text-xs text-ama-muted font-mono w-12 text-center">{Math.round(zoomLevel * 100)}%</span>
        <button
          type="button"
          className={`${iconBtn} text-ama-purple hover:text-ama-purple/80 hover:bg-ama-purple/10`}
          onClick={() => dispatch(setZoomLevel(Math.min(4.0, zoomLevel + 0.25)))}
          title="Zoom in"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>

      <div className="flex-1" />

      {/* Count & Note */}
      <span className="text-xs text-ama-muted font-mono">{currentSong ? `${noteCount} notes` : ''}</span>

      <span className="text-xs text-ama-muted/60 hidden sm:block">Click grid to add, drag to move</span>
    </div>
  );
};
