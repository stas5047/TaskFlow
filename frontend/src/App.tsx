import { useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { Toaster } from '@/components/ui/sonner';
import LoginPage from '@/pages/LoginPage';
import ProjectDetailPage from '@/pages/ProjectDetailPage';
import ProjectsPage from '@/pages/ProjectsPage';
import ProjectSettingsPage from '@/pages/ProjectSettingsPage';
import RegisterPage from '@/pages/RegisterPage';
import * as authService from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';

const ACCESS_TOKEN_KEY = 'taskflow_access_token';
const REFRESH_TOKEN_KEY = 'taskflow_refresh_token';

function AppRoutes() {
  const hasRestoredRef = useRef(false);
  const setAuth = useAuthStore((state) => state.setAuth);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const setInitialized = useAuthStore((state) => state.setInitialized);

  useEffect(() => {
    if (hasRestoredRef.current) {
      return;
    }

    hasRestoredRef.current = true;

    const restoreSession = async (): Promise<void> => {
      const storedAccessToken = localStorage.getItem(ACCESS_TOKEN_KEY);

      if (!storedAccessToken) {
        setInitialized();
        return;
      }

      try {
        const user = await authService.getMe();
        const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

        if (!storedRefreshToken) {
          clearAuth();
          return;
        }

        setAuth(user, storedAccessToken, storedRefreshToken);
      } catch {
        // Interceptor owns refresh/clear logic.
      } finally {
        setInitialized();
      }
    };

    void restoreSession();
  }, [clearAuth, setAuth, setInitialized]);

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/projects" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/projects"
        element={
          <ProtectedRoute>
            <ProjectsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects/:id"
        element={
          <ProtectedRoute>
            <ProjectDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects/:id/settings"
        element={
          <ProtectedRoute>
            <ProjectSettingsPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Toaster />
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
