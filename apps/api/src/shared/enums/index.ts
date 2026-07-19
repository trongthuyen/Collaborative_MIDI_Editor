export enum TrackNumber {
  TRACK_1 = 1,
  TRACK_2 = 2,
  TRACK_3 = 3,
  TRACK_4 = 4,
  TRACK_5 = 5,
  TRACK_6 = 6,
  TRACK_7 = 7,
  TRACK_8 = 8,
}

export enum NoteEventAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
}

export enum UserRole {
  COMPOSER = 'composer',
  VIEWER = 'viewer',
  ADMIN = 'admin',
}

export enum SortDirection {
  ASC = 'asc',
  DESC = 'desc',
}

export enum NoteSortField {
  TIME = 'time',
  TRACK = 'track',
  TITLE = 'title',
  CREATED_AT = 'createdAt',
}

export enum SocketEvent {
  SONG_JOIN = 'song:join',
  SONG_LEAVE = 'song:leave',
  SONG_UPDATED = 'song:updated',
  NOTE_CREATED = 'note:created',
  NOTE_UPDATED = 'note:updated',
  NOTE_DELETED = 'note:deleted',
  USER_JOINED = 'user:joined',
  USER_LEFT = 'user:left',
  CONTRIBUTORS_GET = 'contributors:get',
  CONTRIBUTORS_LIST = 'contributors:list',
  CURSOR_MOVE = 'cursor:move',
  CURSOR_MOVED = 'cursor:moved',
}
