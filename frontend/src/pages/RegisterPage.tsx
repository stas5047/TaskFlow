import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { registerSchema, type RegisterFormValues } from '@/schemas/auth.schemas';
import * as authService from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';

type ApiErrorData = {
  message?: string | string[];
  statusCode?: number;
};

function extractErrorMessage(error: unknown): string {
  if (!axios.isAxiosError<ApiErrorData>(error)) {
    return 'Something went wrong. Please try again.';
  }

  if (error.response?.status === 409) {
    return 'This email is already registered.';
  }

  const message = error.response?.data?.message;

  if (Array.isArray(message)) {
    return message.join(', ');
  }

  if (typeof message === 'string' && message.length > 0) {
    return message;
  }

  return 'Something went wrong. Please try again.';
}

function RegisterPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setAuth = useAuthStore((state) => state.setAuth);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/projects', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  async function onSubmit(values: RegisterFormValues): Promise<void> {
    setServerError(null);

    try {
      const data = await authService.register(values.name, values.email, values.password);
      setAuth(data.user, data.accessToken, data.refreshToken);
      navigate('/projects', { replace: true });
    } catch (error) {
      setServerError(extractErrorMessage(error));
    }
  }

  return (
    <div className="auth-layout">
      <div className="auth-inner">
        <div className="logo">
          <span className="logo-wordmark">TaskFlow</span>
        </div>

        <Card className="auth-card">
          <CardHeader className="auth-card-header">
            <CardTitle className="auth-card-title">Create account</CardTitle>
            <CardDescription className="auth-card-desc">Join TaskFlow to manage your projects</CardDescription>
          </CardHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="auth-form-item">
                    <FormLabel className="auth-form-label">Name</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="Alex Johnson"
                        autoComplete="name"
                        className="auth-input"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="auth-form-message" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="auth-form-item">
                    <FormLabel className="auth-form-label">Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        autoComplete="email"
                        className="auth-input"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="auth-form-message" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem className="auth-form-item">
                    <FormLabel className="auth-form-label">Password</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="Min 8 characters"
                        autoComplete="new-password"
                        className="auth-input"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="auth-form-message" />
                  </FormItem>
                )}
              />

              <Button type="submit" className="auth-submit" disabled={form.formState.isSubmitting}>
                Create account
              </Button>

              {serverError ? (
                <div className="server-error visible" role="alert">
                  <svg className="server-error-icon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M8 4.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <circle cx="8" cy="11" r="0.75" fill="currentColor" />
                  </svg>
                  <span>{serverError}</span>
                </div>
              ) : null}
            </form>
          </Form>

          <div className="auth-card-footer">
            {'Already have an account? '}
            <Link to="/login" className="auth-card-footer-link">
              Sign in
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default RegisterPage;
