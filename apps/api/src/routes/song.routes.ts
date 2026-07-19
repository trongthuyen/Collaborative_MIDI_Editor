import { Router } from 'express';
import { SongService } from '../services/song.service';
import { NoteService } from '../services/note.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate, createSongSchema, createNoteSchema } from '../middleware/validate.middleware';
import { WebSocketService } from '../websocket/websocket.service';
import { SocketEvent } from '../shared';

const router = Router();
const songService = new SongService();
const noteService = new NoteService();

router.get('/', authMiddleware, async (_req, res, next) => {
  try {
    const songs = await songService.getAllSongs();
    res.json({ success: true, data: songs, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

router.get('/:songId', authMiddleware, async (req, res, next) => {
  try {
    const song = await songService.getSongById(req.params.songId);
    res.json({ success: true, data: song, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

router.post('/', authMiddleware, validate(createSongSchema), async (req, res, next) => {
  try {
    const song = await songService.createSong(req.body, req.user!.sub);
    res.status(201).json({ success: true, data: song, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

router.put('/:songId', authMiddleware, async (req, res, next) => {
  try {
    const song = await songService.updateSong(req.params.songId, req.body, req.user!.sub);
    res.json({ success: true, data: song, timestamp: new Date().toISOString() });
    WebSocketService.getInstance().emitToSong(req.params.songId, {
      type: SocketEvent.SONG_UPDATED,
      songId: req.params.songId,
      userId: req.user!.sub,
      payload: song,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:songId', authMiddleware, async (req, res, next) => {
  try {
    const result = await songService.deleteSong(req.params.songId);
    res.json({ success: true, data: result, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

router.post('/:songId/notes', authMiddleware, validate(createNoteSchema), async (req, res, next) => {
  try {
    const note = await noteService.createNote(req.params.songId, req.body, req.user!.sub);
    res.status(201).json({ success: true, data: note, timestamp: new Date().toISOString() });
    WebSocketService.getInstance().emitToSong(req.params.songId, {
      type: SocketEvent.NOTE_CREATED,
      songId: req.params.songId,
      userId: req.user!.sub,
      payload: note,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:songId/notes', authMiddleware, async (req, res, next) => {
  try {
    const cursor = req.query.cursor as string | undefined;
    const limit = Math.min(Number(req.query.limit) || 100, 1000);
    const result = await noteService.getNotesBySongId(req.params.songId, cursor, limit);
    res.json({ success: true, data: result, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

export { router as songRouter };
