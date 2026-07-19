import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { ILoginDTO, IRegisterDTO } from '../shared';
import { AuthService } from '../services/auth.service';
import { decodeAccessToken } from '../helpers/jwt';
import { ACCESS_TOKEN_STORAGE_KEY, REFRESH_TOKEN_STORAGE_KEY } from '../constants/auth';
import type { AuthenticatedUser } from '../types';

export interface AuthState {
  user: AuthenticatedUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  loading: boolean;
  error: string | null;
  registerSuccess: boolean;
}

const storedAccessToken = localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);

const initialState: AuthState = {
  user: storedAccessToken ? decodeAccessToken(storedAccessToken) : null,
  accessToken: storedAccessToken,
  refreshToken: localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY),
  loading: false,
  error: null,
  registerSuccess: false,
};

export const loginThunk = createAsyncThunk('auth/login', async (dto: ILoginDTO) => {
  return AuthService.login(dto);
});

export const registerThunk = createAsyncThunk('auth/register', async (dto: IRegisterDTO) => {
  return AuthService.register(dto);
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    },
    clearError(state) {
      state.error = null;
    },
    clearRegisterSuccess(state) {
      state.registerSuccess = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.accessToken = action.payload.accessToken;
        state.refreshToken = action.payload.refreshToken;
        state.user = decodeAccessToken(action.payload.accessToken);
        localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, action.payload.accessToken);
        localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, action.payload.refreshToken);
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Login failed';
      })
      .addCase(registerThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.registerSuccess = false;
      })
      .addCase(registerThunk.fulfilled, (state) => {
        state.loading = false;
        state.registerSuccess = true;
      })
      .addCase(registerThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Registration failed';
      });
  },
});

export const { logout, clearError, clearRegisterSuccess } = authSlice.actions;
export const authReducer = authSlice.reducer;
