export type NotePosition = {
  track: number;
  time: number;
};

export type NoteColor = (typeof import('../constants').NOTE_COLORS)[number];

export type CreateNoteInput = {
  title: string;
  description: string;
  track: number;
  time: number;
  color: string;
};

export type UpdateNoteInput = Partial<CreateNoteInput>;

export type CreateSongInput = {
  title: string;
};

export type JwtPayload = {
  sub: string;
  email: string;
  role: string;
  displayName?: string;
};
