import { and, eq, or } from 'drizzle-orm';
import { db } from '../db/connection';
import { notesTable, noteEventsTable, songsTable } from '../db/schema';
import { ConflictError, NotFoundError } from '../utils/errors';
import { NoteEventAction } from '../shared';
import type { ICreateNoteDTO, IUpdateNoteDTO } from '../shared';
import { v4 as uuid } from 'uuid';

export class NoteService {
  async getNotesBySongId(songId: string, cursor?: string, limit = 100) {
    const conditions = [eq(notesTable.songId, songId)];
    if (cursor) {
      conditions.push(or(eq(notesTable.noteId, cursor), eq(notesTable.songId, songId)) as any);
    }

    const rows = await db
      .select()
      .from(notesTable)
      .where(and(...conditions))
      .limit(limit + 1)
      .orderBy(notesTable.time);

    const hasMore = rows.length > limit;
    const data = rows.slice(0, limit);

    return {
      data,
      nextCursor: hasMore ? (data[data.length - 1]?.noteId ?? null) : null,
      hasMore,
      total: data.length,
    };
  }

  async getNoteById(noteId: string) {
    const [note] = await db.select().from(notesTable).where(eq(notesTable.noteId, noteId));
    if (!note) throw new NotFoundError('Note');
    return note;
  }

  async createNote(songId: string, dto: ICreateNoteDTO, userId: string) {
    const [song] = await db.select().from(songsTable).where(eq(songsTable.songId, songId));
    if (!song) throw new NotFoundError('Song');

    const noteId = uuid();
    const now = new Date();

    try {
      return await db.transaction(async (tx) => {
        const [note] = await tx
          .insert(notesTable)
          .values({
            noteId,
            songId,
            title: dto.title,
            description: dto.description ?? '',
            track: dto.track,
            time: String(dto.time),
            color: dto.color,
            createdBy: userId,
            createdAt: now,
            updatedAt: now,
          })
          .returning();

        await tx.insert(noteEventsTable).values({
          noteId,
          songId,
          action: NoteEventAction.CREATE,
          userId,
          payload: JSON.stringify(note),
          createdAt: now,
          updatedAt: now,
        });

        return note;
      });
    } catch (error: any) {
      if (error?.code === '23505') {
        throw new ConflictError(`A note already exists at Track ${dto.track}, Time ${dto.time}s`);
      }
      throw error;
    }
  }

  async updateNote(noteId: string, dto: IUpdateNoteDTO, userId: string) {
    const existing = await this.getNoteById(noteId);
    const now = new Date();

    const updateData: Record<string, unknown> = { updatedBy: userId };
    if (dto.title !== undefined) updateData.title = dto.title;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.track !== undefined) updateData.track = dto.track;
    if (dto.time !== undefined) updateData.time = String(dto.time);
    if (dto.color !== undefined) updateData.color = dto.color;
    updateData.updatedAt = now;
    updateData.version = (existing.version ?? 1) + 1;

    try {
      return await db.transaction(async (tx) => {
        const [updated] = await tx
          .update(notesTable)
          .set(updateData as any)
          .where(eq(notesTable.noteId, noteId))
          .returning();

        if (!updated) throw new NotFoundError('Note');

        await tx.insert(noteEventsTable).values({
          noteId,
          songId: updated.songId,
          action: NoteEventAction.UPDATE,
          userId,
          payload: JSON.stringify({ previous: existing, updated }),
          createdAt: now,
          updatedAt: now,
        });

        return updated;
      });
    } catch (error: any) {
      if (error?.code === '23505') {
        throw new ConflictError(`A note already exists at Track ${dto.track}, Time ${dto.time}s`);
      }
      throw error;
    }
  }

  async deleteNote(noteId: string, userId: string) {
    const existing = await this.getNoteById(noteId);
    const now = new Date();

    return db.transaction(async (tx) => {
      await tx.delete(notesTable).where(eq(notesTable.noteId, noteId));

      await tx.insert(noteEventsTable).values({
        noteId,
        songId: existing.songId,
        action: NoteEventAction.DELETE,
        userId,
        payload: JSON.stringify(existing),
        createdAt: now,
        updatedAt: now,
      });

      return { deleted: true, noteId, songId: existing.songId };
    });
  }
}
