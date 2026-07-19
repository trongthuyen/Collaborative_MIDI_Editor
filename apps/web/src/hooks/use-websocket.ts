import { useEffect, useRef, type MutableRefObject } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAppDispatch, useAppSelector } from './use-store';
import { addNoteOptimistic, updateNoteOptimistic, removeNoteOptimistic } from '../store/note.slice';
import { fetchSongThunk } from '../store/song.slice';
import { userJoined, userLeft, cursorMoved, resetPresence } from '../store/presence.slice';
import { SocketEvent } from '../enums';
import { SOCKET_URL, CURSOR_EMIT_THROTTLE_MS } from '../constants/socket';
import { ACCESS_TOKEN_STORAGE_KEY } from '../constants/auth';
import { getUserColor } from '../utils/color';
import { TRACK_NEON_COLORS } from '../constants/piano-roll';
import type { IWebSocketEvent, INote } from '../shared';

export function useWebSocket(songId: string | null) {
  const socketRef = useRef<Socket | null>(null);
  const dispatch = useAppDispatch();
  const currentUserId = useAppSelector((s) => s.auth.user?.sub ?? null);

  useEffect(() => {
    if (!songId) return;

    const token = localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit(SocketEvent.SONG_JOIN, songId);
      socket.emit(SocketEvent.CONTRIBUTORS_GET, songId);
    });

    socket.on(SocketEvent.NOTE_CREATED, (event: IWebSocketEvent<INote>) => {
      dispatch(addNoteOptimistic({ songId: event.songId, note: event.payload }));
    });

    socket.on(SocketEvent.NOTE_UPDATED, (event: IWebSocketEvent<INote>) => {
      dispatch(updateNoteOptimistic({ songId: event.songId, note: event.payload }));
    });

    socket.on(SocketEvent.NOTE_DELETED, (event: IWebSocketEvent<{ noteId: string }>) => {
      dispatch(removeNoteOptimistic({ songId: event.songId, noteId: event.payload.noteId }));
    });

    socket.on(
      SocketEvent.USER_JOINED,
      (event: { userId: string; displayName?: string; email?: string; color?: string; timestamp: string }) => {
        if (event.userId === currentUserId) return;
        dispatch(
          userJoined({
            userId: event.userId,
            displayName: event.displayName ?? event.email ?? event.userId,
            email: event.email,
            color: event.color ?? getUserColor(event.userId, TRACK_NEON_COLORS),
            lastSeenAt: event.timestamp,
          }),
        );
      },
    );

    socket.on(SocketEvent.USER_LEFT, (event: { userId: string }) => {
      dispatch(userLeft({ userId: event.userId }));
    });

    // Full contributor list
    socket.on(
      SocketEvent.CONTRIBUTORS_LIST,
      (event: {
        songId: string;
        contributors: Array<{ userId: string; displayName: string; email?: string; color: string }>;
      }) => {
        for (const c of event.contributors) {
          if (c.userId === currentUserId) continue;
          dispatch(
            userJoined({
              userId: c.userId,
              displayName: c.displayName,
              email: c.email,
              color: c.color,
              lastSeenAt: new Date().toISOString(),
            }),
          );
        }
      },
    );

    socket.on(SocketEvent.CURSOR_MOVED, (event: { userId: string; track: number; time: number }) => {
      if (event.userId === currentUserId) return;
      dispatch(cursorMoved({ userId: event.userId, track: event.track, time: event.time }));
    });

    socket.on(SocketEvent.SONG_UPDATED, (event: IWebSocketEvent<{ id: string; title: string }>) => {
      if (event.userId === currentUserId) return;
      dispatch(fetchSongThunk(event.songId));
    });

    return () => {
      socket.emit(SocketEvent.SONG_LEAVE, songId);
      socket.disconnect();
      socketRef.current = null;
      dispatch(resetPresence());
    };
  }, [songId, dispatch, currentUserId]);

  return socketRef;
}

// Send our cursor position to others
export function emitCursorMove(
  socket: Socket | null,
  songId: string,
  track: number,
  time: number,
  lastEmitRef: MutableRefObject<number>,
): void {
  if (!socket) return;
  const now = Date.now();
  if (now - lastEmitRef.current < CURSOR_EMIT_THROTTLE_MS) return;
  lastEmitRef.current = now;
  socket.emit(SocketEvent.CURSOR_MOVE, { songId, track, time });
}
