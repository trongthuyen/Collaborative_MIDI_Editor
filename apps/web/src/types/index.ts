import type { SeekDirection } from '../enums';

export type JumpSeconds = 5 | 10 | 15;

export type SeekRequest = {
  direction: SeekDirection;
  amountSeconds: JumpSeconds;
};

export type AuthenticatedUser = {
  sub: string;
  email: string;
  role: string;
  displayName?: string;
};
