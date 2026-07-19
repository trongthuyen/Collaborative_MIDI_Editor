import { apiClient } from './api-client';
import type { ISong, ICreateSongDTO, IUpdateSongDTO } from '../shared';

export const SongService = {
  getAll: () => apiClient.get<ISong[]>('/songs'),
  getById: (id: string) => apiClient.get<ISong>(`/songs/${id}`),
  create: (dto: ICreateSongDTO) => apiClient.post<ISong>('/songs', dto),
  update: (id: string, dto: IUpdateSongDTO) => apiClient.put<ISong>(`/songs/${id}`, dto),
  delete: (id: string) => apiClient.delete(`/songs/${id}`),
};
