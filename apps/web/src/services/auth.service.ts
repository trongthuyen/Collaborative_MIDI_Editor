import { apiClient } from './api-client';
import type { ILoginDTO, IRegisterDTO, IUser } from '../shared';

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
}

export const AuthService = {
  login: (dto: ILoginDTO) => apiClient.post<LoginResponse>('/auth/login', dto),
  register: (dto: IRegisterDTO) => apiClient.post<IUser>('/auth/register', dto),
  refresh: (refreshToken: string) => apiClient.post<LoginResponse>('/auth/refresh', { refreshToken }),
  enable2FA: () => apiClient.post<{ secret: string; otpauthUrl: string }>('/auth/2fa/enable', {}),
  getMe: () => apiClient.get<IUser>('/auth/me'),
};
