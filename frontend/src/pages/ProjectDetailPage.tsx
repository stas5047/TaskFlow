import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate, useParams } from 'react-router-dom';

import Navbar from '@/components/layout/Navbar';
import TaskBoardTab from '@/components/tasks/TaskBoardTab';
import TaskListTab from '@/components/tasks/TaskListTab';
import * as projectsService from '@/services/projects.service';
import * as tasksService from '@/services/tasks.service';
import { useProjectsStore } from '@/store/projects.store';
import { useTasksStore } from '@/store/tasks.store';

type ApiErrorData = { message?: string | string[] };

function extractErrorMessage(error: unknown): string {
  if (!axios.isAxiosError<ApiErrorData>(error)) return 'Something went wrong. Please try again.';
  const message = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string' && message.length > 0) return message;
  return 'Something went wrong. Please try again.';
}

function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentProject = useProjectsStore((state) => state.currentProject);
  const setCurrentProject = useProjectsStore((state) => state.setCurrentProject);
  const setTasks = useTasksStore((state) => state.setTasks);

  const [isLoading, setIsLoading] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'list' | 'board'>('list');

  useEffect(() => {
    if (!id) {
      navigate('/projects', { replace: true });
      return;
    }

    const loadProject = async (): Promise<void> => {
      setIsLoading(true);
      setServerError(null);
      try {
        const [project, tasks] = await Promise.all([projectsService.getOne(id), tasksService.getAll(id)]);
        setCurrentProject(project);
        setTasks(tasks);
      } catch (error) {
        setServerError(extractErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    };

    void loadProject();

    return () => {
      setCurrentProject(null);
      setTasks([]);
    };
  }, [id, navigate, setCurrentProject, setTasks]);

  return (
    <>
      <Navbar />
      <div className="project-detail-page">
        <div className="project-detail-content">
          {isLoading ? (
            <div className="loading-layout" aria-busy="true" aria-label="Loading project">
              <div className="spinner" role="img" aria-label="Loading spinner" />
              <p className="loading-text">Loading project...</p>
            </div>
          ) : null}

          {!isLoading ? (
            <div className={`server-error${serverError ? ' visible' : ''}`} role="alert">
              <span>{serverError}</span>
            </div>
          ) : null}

          {!isLoading && !serverError && currentProject ? (
            <>
              <header className="detail-header">
                <h1 className="detail-title">{currentProject.title}</h1>
                {currentProject.role === 'owner' && id ? (
                  <Link to={`/projects/${id}/settings`} className="settings-link">
                    Settings
                  </Link>
                ) : null}
              </header>

              <div className="tabs-bar" role="tablist">
                <button
                  type="button"
                  role="tab"
                  className="tab-btn"
                  aria-selected={activeTab === 'list'}
                  onClick={() => setActiveTab('list')}
                >
                  List
                </button>
                <button
                  type="button"
                  role="tab"
                  className="tab-btn"
                  aria-selected={activeTab === 'board'}
                  onClick={() => setActiveTab('board')}
                >
                  Board
                </button>
              </div>

              {activeTab === 'list' && id ? <TaskListTab projectId={id} /> : null}
              {activeTab === 'board' && id ? <TaskBoardTab projectId={id} /> : null}
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}

export default ProjectDetailPage;
