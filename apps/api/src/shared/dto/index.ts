import type { CreateSongInput } from '../types';

export interface ICreateSongDTO {
  title: CreateSongInput['title'];
}

export interface IUpdateSongDTO {
  title?: string;
}

export interface ICreateNoteDTO {
  title: string;
  description: string;
  track: number;
  time: number;
  color: string;
}

export interface IUpdateNoteDTO {
  title?: string;
  description?: string;
  track?: number;
  time?: number;
  color?: string;
}

export interface IRegisterDTO {
  email: string;
  password: string;
  displayName: string;
}

export interface ILoginDTO {
  email: string;
  password: string;
  twoFactorCode?: string;
}

export interface IEnable2FADTO {
  token: string;
}

export interface IPaginationDTO {
  cursor?: string;
  limit?: number;
}
