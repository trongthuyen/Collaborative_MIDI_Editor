import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAppSelector, useAppDispatch } from './hooks/use-store';
import { useWebSocket, emitCursorMove } from './hooks/use-websocket';
import { bootTokenRefresh } from './services/api-client';
import { useUndoRedo } from './hooks/use-undo-redo';
import { createNoteThunk, updateNoteThunk, deleteNoteThunk, selectNote } from './store/note.slice';
import { TopBar } from './components/TopBar';
import { PianoRoll } from './components/PianoRoll';
import type { PianoRollHandle } from './components/PianoRoll';
import { NoteEditor } from './components/NoteEditor';
import { SongPanel } from './components/SongPanel/SongPanel';
import { AuthForm } from './components/Auth';
import { PlaybackControls } from './components/Playback';
import { BottomBar } from './components/BottomBar/BottomBar';
import { TRACK_NEON_COLORS, GRADIENT_BG, GRADIENT_NEON } from './constants/colors';

const App: React.FC = () => {
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector((s) => s.auth.accessToken);
  const currentSong = useAppSelector((s) => s.song.currentSong);
  const selectedNoteId = useAppSelector((s) => s.note.selectedNoteId);
  const viewMode = useAppSelector((s) => s.ui.viewMode);
  const playheadTimeSeconds = useAppSelector((s) => s.playback.currentTimeSeconds);
  const collaboratorCursors = useAppSelector((s) => Object.values(s.presence.cursors));
  const undoRedo = useUndoRedo();
  const { trackCreate, trackUpdate, trackDelete } = undoRedo;
  const notesBySong = useAppSelector((s) => s.note.notesBySong);

  const [showSongPanel, setShowSongPanel] = useState(false);
  const pianoRollRef = useRef<PianoRollHandle>(null);

  const noteUrlSyncSkippedRef = useRef(false);
  useEffect(() => {
    if (!noteUrlSyncSkippedRef.current) {
      noteUrlSyncSkippedRef.current = true;
      return;
    }
    const url = new URL(window.location.href);
    if (selectedNoteId) {
      url.searchParams.set('note_id', selectedNoteId);
    } else {
      url.searchParams.delete('note_id');
    }
    window.history.replaceState(null, '', url.toString());
  }, [selectedNoteId]);

  const initialNoteIdRef = useRef<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    initialNoteIdRef.current = params.get('note_id');
  }, []);

  useEffect(() => {
    if (!initialNoteIdRef.current || !currentSong) return;
    const songNotes = notesBySong[currentSong.songId];
    if (!songNotes || songNotes.length === 0) return;
    const noteId = initialNoteIdRef.current;
    if (songNotes.some((n) => n.noteId === noteId)) {
      dispatch(selectNote(noteId));
      setTimeout(() => pianoRollRef.current?.scrollToNote(noteId), 100);
      initialNoteIdRef.current = null;
    }
  }, [notesBySong, currentSong, dispatch]);

  const panelStackRef = useRef<('note' | 'song')[]>([]);

  const pushPanel = (panel: 'note' | 'song') => {
    panelStackRef.current = panelStackRef.current.filter((p) => p !== panel);
    panelStackRef.current.push(panel);
  };

  const removePanel = (panel: 'note' | 'song') => {
    panelStackRef.current = panelStackRef.current.filter((p) => p !== panel);
  };

  useEffect(() => {
    if (selectedNoteId) pushPanel('note');
    else removePanel('note');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNoteId]);

  useEffect(() => {
    if (showSongPanel) pushPanel('song');
    else removePanel('song');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showSongPanel]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!selectedNoteId || !currentSong || viewMode) return;
      const songNotes = notesBySong[currentSong.songId] ?? [];
      const note = songNotes.find((n) => n.noteId === selectedNoteId);
      if (note) trackDelete(selectedNoteId, note);
      dispatch(deleteNoteThunk(selectedNoteId));
      dispatch(selectNote(null));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNoteId, currentSong, trackDelete, dispatch, notesBySong, viewMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const stack = panelStackRef.current;
      if (stack.length === 0) return;
      const last = stack[stack.length - 1];
      if (last === 'note') {
        dispatch(selectNote(null));
      } else {
        setShowSongPanel(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch]);

  useEffect(() => {
    bootTokenRefresh();
  }, []);

  const socketRef = useWebSocket(currentSong?.songId ?? null);
  const lastCursorEmitRef = useRef(0);

  const handleAddNote = useCallback(
    (track: number, time: number) => {
      if (!currentSong || viewMode) return;
      const trackColor = TRACK_NEON_COLORS[track - 1] ?? TRACK_NEON_COLORS[0];
      const dto = { title: 'New Note', description: '', track, time, color: trackColor };
      dispatch(createNoteThunk({ songId: currentSong.songId, dto })).then((result) => {
        if (createNoteThunk.fulfilled.match(result)) {
          trackCreate(result.payload.noteId, dto);
        }
      });
    },
    [currentSong, dispatch, trackCreate, viewMode],
  );

  const handleMoveNote = useCallback(
    (noteId: string, track: number, time: number) => {
      if (viewMode || !currentSong) return;
      const songNotes = notesBySong[currentSong.songId] ?? [];
      const note = songNotes.find((n) => n.noteId === noteId);
      if (!note) return;
      const prevTrack = note.track;
      const prevTime = Number(note.time);
      trackUpdate(noteId, prevTrack, prevTime, track, time);
      dispatch(updateNoteThunk({ noteId, dto: { track, time } }));
    },
    [dispatch, trackUpdate, viewMode, currentSong, notesBySong],
  );

  const handleCursorMove = useCallback(
    (track: number, time: number) => {
      if (!currentSong) return;
      emitCursorMove(socketRef.current, currentSong.songId, track, time, lastCursorEmitRef);
    },
    [currentSong, socketRef],
  );

  if (!accessToken) {
    return <AuthForm />;
  }

  return (
    <div className="h-full flex flex-col" style={{ background: GRADIENT_BG }}>
      <TopBar showSongPanel={showSongPanel} onToggleSongPanel={() => setShowSongPanel((v) => !v)} />

      <div className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          {currentSong ? (
            <>
              <PianoRoll
                ref={pianoRollRef}
                onAddNoteRequest={handleAddNote}
                onMoveNoteRequest={handleMoveNote}
                onCursorMove={handleCursorMove}
                playheadTimeSeconds={playheadTimeSeconds}
                collaboratorCursors={collaboratorCursors}
              />
              <PlaybackControls />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <p
                  className="text-2xl font-display font-bold mb-1"
                  style={{
                    background: GRADIENT_NEON,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Start composing
                </p>
                <p className="text-ama-muted text-sm">Select or create a song to begin</p>
              </div>
            </div>
          )}

          <BottomBar undoRedo={undoRedo} />
        </div>

        {!!selectedNoteId && currentSong && (
          <NoteEditor trackUpdate={trackUpdate} trackDelete={trackDelete} onClose={() => dispatch(selectNote(null))} />
        )}
        {showSongPanel && currentSong && <SongPanel onClose={() => setShowSongPanel(false)} />}
      </div>
    </div>
  );
};

export default App;
