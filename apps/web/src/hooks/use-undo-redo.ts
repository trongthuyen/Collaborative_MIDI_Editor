import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppSelector, useAppDispatch } from './use-store';
import { createNoteThunk, updateNoteThunk, deleteNoteThunk } from '../store/note.slice';
import type { INote, ICreateNoteDTO } from '../shared';

const MAX_HISTORY = 50;

type HistoryAction =
  | { kind: 'create'; noteId: string; songId: string; dto: ICreateNoteDTO }
  | { kind: 'update'; noteId: string; prevTrack: number; prevTime: number; nextTrack: number; nextTime: number }
  | { kind: 'delete'; noteId: string; songId: string; snapshot: INote };

export function useUndoRedo() {
  const dispatch = useAppDispatch();
  const currentSongId = useAppSelector((s) => s.song.currentSong?.songId ?? null);

  const undoStackRef = useRef<HistoryAction[]>([]);
  const redoStackRef = useRef<HistoryAction[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const push = (action: HistoryAction) => {
    undoStackRef.current.push(action);
    if (undoStackRef.current.length > MAX_HISTORY) undoStackRef.current.shift();
    redoStackRef.current = [];
    setCanUndo(true);
    setCanRedo(false);
  };

  const trackCreate = useCallback(
    (noteId: string, dto: ICreateNoteDTO) => {
      if (!currentSongId) return;
      push({ kind: 'create', noteId, songId: currentSongId, dto });
    },
    [currentSongId],
  );

  const trackUpdate = useCallback(
    (noteId: string, prevTrack: number, prevTime: number, nextTrack: number, nextTime: number) => {
      push({ kind: 'update', noteId, prevTrack, prevTime, nextTrack, nextTime });
    },
    [],
  );

  const trackDelete = useCallback(
    (noteId: string, snapshot: INote) => {
      if (!currentSongId) return;
      push({ kind: 'delete', noteId, songId: currentSongId, snapshot });
    },
    [currentSongId],
  );

  const undo = useCallback(() => {
    const action = undoStackRef.current.pop();
    if (!action) return;

    redoStackRef.current.push(action);
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(true);

    switch (action.kind) {
      case 'create':
        dispatch(deleteNoteThunk(action.noteId));
        break;
      case 'update':
        dispatch(
          updateNoteThunk({
            noteId: action.noteId,
            dto: { track: action.prevTrack, time: action.prevTime },
          }),
        );
        break;
      case 'delete':
        dispatch(
          createNoteThunk({
            songId: action.songId,
            dto: {
              title: action.snapshot.title,
              description: action.snapshot.description,
              track: action.snapshot.track,
              time: Number(action.snapshot.time),
              color: action.snapshot.color,
            },
          }),
        );
        break;
    }
  }, [dispatch]);

  const redo = useCallback(() => {
    const action = redoStackRef.current.pop();
    if (!action) return;

    undoStackRef.current.push(action);
    setCanUndo(true);
    setCanRedo(redoStackRef.current.length > 0);

    switch (action.kind) {
      case 'create':
        dispatch(createNoteThunk({ songId: action.songId, dto: action.dto }));
        break;
      case 'update':
        dispatch(
          updateNoteThunk({
            noteId: action.noteId,
            dto: { track: action.nextTrack, time: action.nextTime },
          }),
        );
        break;
      case 'delete':
        dispatch(deleteNoteThunk(action.noteId));
        break;
    }
  }, [dispatch]);

  // Ctrl+Z / Ctrl+Shift+Z
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          redo();
        } else {
          e.preventDefault();
          undo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  return { trackCreate, trackUpdate, trackDelete, undo, redo, canUndo, canRedo } as const;
}
