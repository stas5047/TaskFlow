import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import Navbar from '@/components/layout/Navbar';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import * as projectsService from '@/services/projects.service';
import { useProjectsStore } from '@/store/projects.store';

type ApiErrorData = {
  message?: string | string[];
};

function extractErrorMessage(error: unknown): string {
  if (!axios.isAxiosError<ApiErrorData>(error)) {
    return 'Something went wrong. Please try again.';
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

const weightsSchema = z
  .object({
    urgency: z.number().min(0).max(1),
    criticality: z.number().min(0).max(1),
    dependencies: z.number().min(0).max(1),
  })
  .refine(
    (v) => Math.abs(v.urgency + v.criticality + v.dependencies - 1.0) <= 0.001,
    { message: 'Sum must equal 1.0' },
  );

type WeightsFormValues = z.infer<typeof weightsSchema>;

function ProjectSettingsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const currentProject = useProjectsStore((state) => state.currentProject);
  const setCurrentProject = useProjectsStore((state) => state.setCurrentProject);
  const removeProject = useProjectsStore((state) => state.removeProject);

  const [isLoading, setIsLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [weightsSuccess, setWeightsSuccess] = useState(false);
  const [weightsSaving, setWeightsSaving] = useState(false);
  const [weightsServerError, setWeightsServerError] = useState<string | null>(null);

  const { control, handleSubmit, reset } = useForm<WeightsFormValues>({
    resolver: zodResolver(weightsSchema),
    mode: 'onChange',
    defaultValues: {
      urgency: currentProject?.weights.urgency ?? 0.5,
      criticality: currentProject?.weights.criticality ?? 0.3,
      dependencies: currentProject?.weights.dependencies ?? 0.2,
    },
  });

  const watchedValues = useWatch({ control });
  const liveSum =
    (watchedValues.urgency ?? 0) +
    (watchedValues.criticality ?? 0) +
    (watchedValues.dependencies ?? 0);
  const sumIsValid = Math.abs(liveSum - 1.0) <= 0.001;

  useEffect(() => {
    if (!currentProject) {
      return;
    }

    reset({
      urgency: currentProject.weights.urgency,
      criticality: currentProject.weights.criticality,
      dependencies: currentProject.weights.dependencies,
    });
  }, [currentProject, reset]);

  useEffect(() => {
    if (!id) {
      navigate('/projects', { replace: true });
      return;
    }

    const loadProject = async (): Promise<void> => {
      setServerError(null);
      setCurrentProject(null);
      setInviteCode(null);
      setIsLoading(true);

      try {
        const project = await projectsService.getOne(id);
        setCurrentProject(project);

        if (project.role !== 'owner') {
          navigate('/projects', { replace: true });
          return;
        }

        const codeResponse = await projectsService.getInviteCode(id);
        setInviteCode(codeResponse.inviteCode);
      } catch (error) {
        setServerError(extractErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    };

    void loadProject();
  }, [id, navigate, setCurrentProject]);

  async function handleCopy(): Promise<void> {
    if (!inviteCode) {
      return;
    }

    await navigator.clipboard.writeText(inviteCode);
    setIsCopied(true);
    window.setTimeout(() => setIsCopied(false), 2000);
  }

  async function handleDelete(): Promise<void> {
    if (!id) {
      return;
    }

    setServerError(null);

    try {
      await projectsService.remove(id);
      removeProject(id);
      setCurrentProject(null);
      navigate('/projects', { replace: true });
    } catch (error) {
      setServerError(extractErrorMessage(error));
    }
  }

  async function handleWeightsSave(values: WeightsFormValues): Promise<void> {
    if (!id) {
      return;
    }

    setWeightsServerError(null);
    setWeightsSuccess(false);
    setWeightsSaving(true);

    try {
      const updated = await projectsService.update(id, { weights: values });
      setCurrentProject(updated);
      setWeightsSuccess(true);
      window.setTimeout(() => setWeightsSuccess(false), 3000);
    } catch (error) {
      setWeightsServerError(extractErrorMessage(error));
    } finally {
      setWeightsSaving(false);
    }
  }

  return (
    <>
      <Navbar />

      <div className="settings-page">
        <div className="settings-content">
          <header className="settings-header">
            <h1 className="settings-title">Project Settings</h1>
            <Link className="settings-back-link" to="/projects">
              &larr; Back to projects
            </Link>
          </header>

          {isLoading ? (
            <div className="loading-layout" aria-busy="true" aria-label="Loading project settings">
              <div className="spinner" role="img" aria-label="Loading spinner" />
              <p className="loading-text">Loading settings...</p>
            </div>
          ) : null}

          {!isLoading ? (
            <div className={`server-error${serverError ? ' visible' : ''}`} role="alert">
              <svg className="server-error-icon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 4.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="8" cy="11" r="0.75" fill="currentColor" />
              </svg>
              <span>{serverError}</span>
            </div>
          ) : null}

          {!isLoading && !serverError ? (
            <>
              <section className="settings-section">
                <h2 className="settings-section-title">Invite code</h2>
                <p className="settings-section-desc">
                  Share this code with teammates to invite them to <strong>{currentProject?.title ?? 'this project'}</strong>.
                </p>
                <div className="settings-invite-row">
                  <code className="settings-invite-code">{inviteCode ?? 'Unavailable'}</code>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      void handleCopy();
                    }}
                    disabled={!inviteCode}
                  >
                    {isCopied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              </section>

              <section className="settings-section">
                <h2 className="settings-section-title">Priority weights</h2>
                <p className="settings-section-desc">
                  Weights control how urgency (W1), criticality (W2), and dependencies (W3) contribute to each task&apos;s
                  priority score. They must sum to exactly 1.0.
                </p>

                <form onSubmit={handleSubmit(handleWeightsSave)} noValidate>
                  <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="weight-urgency">W1 - Urgency</Label>
                      <Controller
                        name="urgency"
                        control={control}
                        render={({ field, fieldState }) => (
                          <>
                            <Input
                              id="weight-urgency"
                              type="number"
                              step="0.01"
                              min="0"
                              max="1"
                              value={field.value}
                              onChange={(event) => field.onChange(Number.parseFloat(event.target.value))}
                              className={fieldState.error ? 'border-destructive focus-visible:ring-destructive/25' : ''}
                            />
                            {fieldState.error ? (
                              <p className="text-xs text-destructive">{fieldState.error.message}</p>
                            ) : null}
                          </>
                        )}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="weight-criticality">W2 - Criticality</Label>
                      <Controller
                        name="criticality"
                        control={control}
                        render={({ field, fieldState }) => (
                          <>
                            <Input
                              id="weight-criticality"
                              type="number"
                              step="0.01"
                              min="0"
                              max="1"
                              value={field.value}
                              onChange={(event) => field.onChange(Number.parseFloat(event.target.value))}
                              className={fieldState.error ? 'border-destructive focus-visible:ring-destructive/25' : ''}
                            />
                            {fieldState.error ? (
                              <p className="text-xs text-destructive">{fieldState.error.message}</p>
                            ) : null}
                          </>
                        )}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="weight-dependencies">W3 - Dependencies</Label>
                      <Controller
                        name="dependencies"
                        control={control}
                        render={({ field, fieldState }) => (
                          <>
                            <Input
                              id="weight-dependencies"
                              type="number"
                              step="0.01"
                              min="0"
                              max="1"
                              value={field.value}
                              onChange={(event) => field.onChange(Number.parseFloat(event.target.value))}
                              className={fieldState.error ? 'border-destructive focus-visible:ring-destructive/25' : ''}
                            />
                            {fieldState.error ? (
                              <p className="text-xs text-destructive">{fieldState.error.message}</p>
                            ) : null}
                          </>
                        )}
                      />
                    </div>
                  </div>

                  <p className={`mb-2 text-xs font-medium ${sumIsValid ? 'text-muted-foreground' : 'text-destructive'}`}>
                    {`Sum: ${liveSum.toFixed(3)}${!sumIsValid ? ' - must equal 1.0' : ''}`}
                  </p>

                  <div className={`server-error-inline${weightsServerError ? ' visible' : ''}`} role="alert">
                    <span>{weightsServerError}</span>
                  </div>

                  <div
                    className={`mt-3 rounded-md border px-3 py-2 text-xs transition-opacity ${
                      weightsSuccess
                        ? 'border-border bg-muted text-foreground opacity-100'
                        : 'pointer-events-none max-h-0 overflow-hidden border-transparent p-0 opacity-0'
                    }`}
                    role="status"
                  >
                    Weights updated. Priority scores recalculated.
                  </div>

                  <div className="form-footer">
                    <Button
                      type="submit"
                      disabled={!sumIsValid || weightsSaving}
                    >
                      {weightsSaving ? 'Saving...' : 'Save Weights'}
                    </Button>
                  </div>
                </form>
              </section>

              <section className="settings-delete-section">
                <h2 className="settings-section-title">Danger zone</h2>
                <p className="settings-section-desc">
                  Permanently delete this project and all its tasks. This action cannot be undone.
                </p>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button type="button" variant="destructive">
                      Delete project
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete project?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete <strong>{currentProject?.title ?? 'this project'}</strong> and all its tasks.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={() => {
                          void handleDelete();
                        }}
                      >
                        Confirm delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </section>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}

export default ProjectSettingsPage;
