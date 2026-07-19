import { Router } from 'express';
import { NoteService } from '../services/note.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate, updateNoteSchema } from '../middleware/validate.middleware';
import { WebSocketService } from '../websocket/websocket.service';
import { SocketEvent } from '../shared';

const router = Router({ mergeParams: true });
const noteService = new NoteService();

router.get('/:noteId', authMiddleware, async (req, res, next) => {
  try {
    const note = await noteService.getNoteById(req.params.noteId);
    res.json({ success: true, data: note, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

router.put('/:noteId', authMiddleware, validate(updateNoteSchema), async (req, res, next) => {
  try {
    const note = await noteService.updateNote(req.params.noteId, req.body, req.user!.sub);
    res.json({ success: true, data: note, timestamp: new Date().toISOString() });
    WebSocketService.getInstance().emitToSong(note.songId, {
      type: SocketEvent.NOTE_UPDATED,
      songId: note.songId,
      userId: req.user!.sub,
      payload: note,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:noteId', authMiddleware, async (req, res, next) => {
  try {
    const result = await noteService.deleteNote(req.params.noteId, req.user!.sub);
    res.json({ success: true, data: result, timestamp: new Date().toISOString() });
    WebSocketService.getInstance().emitToSong(result.songId, {
      type: SocketEvent.NOTE_DELETED,
      songId: result.songId,
      userId: req.user!.sub,
      payload: { noteId: result.noteId },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

export { router as noteRouter };
