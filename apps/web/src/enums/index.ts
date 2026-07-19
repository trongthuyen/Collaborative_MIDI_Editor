export { TrackNumber, NoteEventAction, UserRole, SortDirection, NoteSortField, SocketEvent } from '../shared/enums';

export enum PlaybackStatus {
  STOPPED = 'stopped',
  PLAYING = 'playing',
  PAUSED = 'paused',
}

export enum SeekDirection {
  BACKWARD = 'backward',
  FORWARD = 'forward',
}
