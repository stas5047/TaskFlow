import { create } from 'zustand';

import { useProjectsStore } from '@/store/projects.store';
import type { AuthState } from '@/types/auth.types';

const ACCESS_TOKEN_KEY = 'taskflow_access_token';
const REFRESH_TOKEN_KEY = 'taskflow_refresh_token';

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
  isAuthenticated: false,
  isInitialized: false,
  setAuth: (user, accessToken, refreshToken) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);

    set({
      user,
      accessToken,
      isAuthenticated: true,
    });
  },
  clearAuth: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);

    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
    });

    useProjectsStore.getState().setProjects([]);
    useProjectsStore.getState().setCurrentProject(null);
  },
  setInitialized: () => {
    set({ isInitialized: true });
  },
}));
