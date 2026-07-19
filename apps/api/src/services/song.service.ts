import { eq } from 'drizzle-orm';
import { db } from '../db/connection';
import { songsTable, notesTable } from '../db/schema';
import { NotFoundError } from '../utils/errors';
import type { ICreateSongDTO, IUpdateSongDTO } from '../shared';

export class SongService {
  async getAllSongs() {
    return db.select().from(songsTable).orderBy(songsTable.updatedAt);
  }

  async getSongById(songId: string) {
    const [song] = await db.select().from(songsTable).where(eq(songsTable.songId, songId));
    if (!song) throw new NotFoundError('Song');

    const notes = await db.select().from(notesTable).where(eq(notesTable.songId, songId)).orderBy(notesTable.time);

    return { ...song, notes };
  }

  async createSong(dto: ICreateSongDTO, userId: string) {
    const [song] = await db
      .insert(songsTable)
      .values({
        title: dto.title,
        createdBy: userId,
      })
      .returning();
    return song;
  }

  async updateSong(songId: string, dto: IUpdateSongDTO, userId: string) {
    const [updated] = await db
      .update(songsTable)
      .set({ ...dto, updatedBy: userId, updatedAt: new Date() })
      .where(eq(songsTable.songId, songId))
      .returning();
    if (!updated) throw new NotFoundError('Song');
    return updated;
  }

  async deleteSong(songId: string) {
    const [deleted] = await db.delete(songsTable).where(eq(songsTable.songId, songId)).returning();
    if (!deleted) throw new NotFoundError('Song');
    return { deleted: true, songId };
  }
}
