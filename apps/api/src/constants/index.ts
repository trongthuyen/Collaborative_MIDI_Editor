export const NOTE_TIME_MIN = 0;
export const NOTE_TIME_MAX = 300;
export const TRACK_COUNT = 8;
export const NOTE_COLOR_DEFAULT = '#FF6B6B';
export const COLLABORATOR_COLOR_DEFAULT = '#A855F7';

export const NOTE_COLORS = [
  '#FF6B6B',
  '#4ECDC4',
  '#45B7D1',
  '#96CEB4',
  '#FFEAA7',
  '#DDA0DD',
  '#98D8C8',
  '#F7DC6F',
  '#BB8FCE',
  '#85C1E9',
] as const;

export const PAGINATION_DEFAULT_LIMIT = 100;
export const PAGINATION_MAX_LIMIT = 1000;

export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_REQUESTS = 100;

export const JWT_ACCESS_TOKEN_EXPIRY = '1h';
export const JWT_REFRESH_TOKEN_EXPIRY = '7d';

export const WEBSOCKET_ROOM_PREFIX = 'song:';
