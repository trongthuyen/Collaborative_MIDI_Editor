import { apiClient } from './api-client';
import type { INote, ICreateNoteDTO, IUpdateNoteDTO, IPaginatedResponse } from '../shared';
import { PAGINATION_MAX_LIMIT } from '../shared';

export const NoteService = {
  getBySongId: (songId: string, cursor?: string, limit = PAGINATION_MAX_LIMIT) =>
    apiClient.get<IPaginatedResponse<INote>>(
      `/songs/${songId}/notes?limit=${limit}${cursor ? `&cursor=${cursor}` : ''}`,
    ),
  getAllBySongId: async (songId: string): Promise<INote[]> => {
    const allNotes: INote[] = [];
    let cursor: string | undefined;
    for (;;) {
      const page = await NoteService.getBySongId(songId, cursor, PAGINATION_MAX_LIMIT);
      allNotes.push(...page.data);
      if (!page.hasMore || !page.nextCursor) break;
      cursor = page.nextCursor;
    }
    return allNotes;
  },
  getById: (id: string) => apiClient.get<INote>(`/notes/${id}`),
  create: (songId: string, dto: ICreateNoteDTO) => apiClient.post<INote>(`/songs/${songId}/notes`, dto),
  update: (id: string, dto: IUpdateNoteDTO) => apiClient.put<INote>(`/notes/${id}`, dto),
  delete: (id: string) => apiClient.delete(`/notes/${id}`),
};
