import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockNavigate, mockSetAuth } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockSetAuth: vi.fn(),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

vi.mock('@/store/auth.store', () => ({
  useAuthStore: (selector: (state: unknown) => unknown) =>
    selector({ isAuthenticated: false, setAuth: mockSetAuth }),
}));

vi.mock('@/services/auth.service', () => ({
  login: vi.fn(),
}));

import * as authService from '@/services/auth.service';
import LoginPage from '@/pages/LoginPage';

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function fillForm(email: string, password: string): void {
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: email },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: password },
    });
  }

  it('shows email validation error on submit with invalid email', async () => {
    render(<LoginPage />);
    fillForm('not-an-email', '');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(screen.getByText('Invalid email')).toBeInTheDocument());
  });

  it('shows password validation error on submit with empty password', async () => {
    render(<LoginPage />);
    fillForm('user@example.com', '');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(screen.getByText('Required')).toBeInTheDocument());
  });

  it('calls authService.login with email and password on valid submit', async () => {
    vi.mocked(authService.login).mockResolvedValue({
      user: { id: 'u1', name: 'Alice', email: 'alice@example.com' },
      accessToken: 'at',
      refreshToken: 'rt',
    });
    render(<LoginPage />);
    fillForm('alice@example.com', 'password123');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() =>
      expect(authService.login).toHaveBeenCalledWith('alice@example.com', 'password123'),
    );
  });

  it('shows server error on login failure', async () => {
    const err = Object.assign(new Error('Request failed'), {
      isAxiosError: true,
      response: { data: { message: 'Invalid credentials' } },
    });
    vi.mocked(authService.login).mockRejectedValue(err);
    render(<LoginPage />);
    fillForm('alice@example.com', 'wrongpass');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials'),
    );
  });
});
