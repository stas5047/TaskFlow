import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';

import Navbar from '@/components/layout/Navbar';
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

function ProjectSettingsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const currentProject = useProjectsStore((state) => state.currentProject);
  const setCurrentProject = useProjectsStore((state) => state.setCurrentProject);
  const removeProject = useProjectsStore((state) => state.removeProject);

  const [isLoading, setIsLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      navigate('/projects', { replace: true });
      return;
    }

    const loadProject = async (): Promise<void> => {
      setServerError(null);
      setCurrentProject(null);
      setInviteCode(null);
      setShowDeleteConfirm(false);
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
                  <button
                    type="button"
                    className={`settings-copy-btn${isCopied ? ' settings-copy-btn--copied' : ''}`}
                    onClick={() => {
                      void handleCopy();
                    }}
                    disabled={!inviteCode}
                  >
                    {isCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </section>

              <section className="settings-delete-section">
                <h2 className="settings-section-title">Danger zone</h2>
                <p className="settings-section-desc">
                  Permanently delete this project and all its tasks. This action cannot be undone.
                </p>
                <button
                  type="button"
                  className="settings-delete-btn"
                  aria-expanded={showDeleteConfirm}
                  aria-controls="delete-confirm"
                  onClick={() => setShowDeleteConfirm(true)}
                >
                  Delete project
                </button>

                <div className={`settings-delete-confirm${showDeleteConfirm ? ' visible' : ''}`} id="delete-confirm">
                  <p className="settings-delete-confirm-text">
                    Are you sure? This will permanently delete <strong>{currentProject?.title ?? 'this project'}</strong> and all
                    its tasks.
                  </p>
                  <div className="settings-delete-confirm-actions">
                    <button type="button" className="btn btn--secondary" onClick={() => setShowDeleteConfirm(false)}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn--destructive"
                      onClick={() => {
                        void handleDelete();
                      }}
                    >
                      Confirm delete
                    </button>
                  </div>
                </div>
              </section>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}

export default ProjectSettingsPage;
