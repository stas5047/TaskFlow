import axios from 'axios';

import type { AuthResponse } from '@/types/auth.types';

const refreshClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

const REFRESH_TOKEN_KEY = 'taskflow_refresh_token';

export const BYPASS_PATHS = ['/auth/login', '/auth/register', '/auth/refresh'] as const;

let refreshPromise: Promise<AuthResponse> | null = null;

export async function refreshTokens(refreshToken: string): Promise<AuthResponse> {
  const response = await refreshClient.post<AuthResponse>('/auth/refresh', { refreshToken });
  return response.data;
}

export function getRefreshPromise(): Promise<AuthResponse> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

  if (!refreshToken) {
    return Promise.reject(new Error('No refresh token'));
  }

  refreshPromise = refreshTokens(refreshToken).finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}