import axios, { AxiosError } from 'axios';

import { BYPASS_PATHS, getRefreshPromise } from '@/api/refresh';
import { useAuthStore } from '@/store/auth.store';

const LOGIN_PATH = '/login';

function shouldBypassRefresh(url?: string): boolean {
  if (!url) {
    return false;
  }

  return BYPASS_PATHS.some((path) => url === path || url.endsWith(path));
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const status = error.response?.status;

    if (status !== 401) {
      throw error;
    }

    if (!error.config || shouldBypassRefresh(error.config.url)) {
      throw error;
    }

    if (error.config._retry) {
      useAuthStore.getState().clearAuth();
      window.location.href = LOGIN_PATH;
      throw error;
    }

    error.config._retry = true;

    try {
      const data = await getRefreshPromise();
      useAuthStore.getState().setAuth(data.user, data.accessToken, data.refreshToken);
      error.config.headers.Authorization = `Bearer ${data.accessToken}`;
      return apiClient(error.config);
    } catch (refreshError) {
      useAuthStore.getState().clearAuth();
      window.location.href = LOGIN_PATH;
      throw refreshError;
    }
  },
);