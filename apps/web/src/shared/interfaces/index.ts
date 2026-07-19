export interface INote {
  noteId: string;
  songId: string;
  title: string;
  description: string;
  track: number;
  time: number;
  color: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ISong {
  songId: string;
  title: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  notes: INote[];
}

export interface IUser {
  userId: string;
  email: string;
  displayName: string;
  role: 'composer' | 'viewer' | 'admin';
  twoFactorEnabled: boolean;
  createdAt: string;
}

export interface INoteEvent {
  noteEventId: string;
  noteId: string;
  songId: string;
  action: 'create' | 'update' | 'delete';
  userId: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface IPaginationCursor {
  cursor?: string;
  limit: number;
}

export interface IPaginatedResponse<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
  total: number;
}

export interface IApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
  timestamp: string;
}

export interface IWebSocketEvent<T = unknown> {
  type: string;
  songId: string;
  userId: string;
  payload: T;
  timestamp: string;
}
