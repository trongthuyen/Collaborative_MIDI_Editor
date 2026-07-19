export interface IPresenceUser {
  userId: string;
  displayName: string;
  email?: string;
  color: string;
  lastSeenAt: string;
}

export interface ICursorPosition {
  userId: string;
  track: number;
  time: number;
}
