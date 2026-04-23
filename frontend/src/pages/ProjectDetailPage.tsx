import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import Navbar from '@/components/layout/Navbar';
import TaskBoardTab from '@/components/tasks/TaskBoardTab';
import TaskListTab from '@/components/tasks/TaskListTab';
import { Skeleton } from '@/components/ui/skeleton';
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
  const [activeTab, setActiveTab] = useState<'list' | 'board'>('list');

  useEffect(() => {
    if (!id) {
      navigate('/projects', { replace: true });
      return;
    }

    const loadProject = async (): Promise<void> => {
      setIsLoading(true);
      try {
        const [project, tasks] = await Promise.all([projectsService.getOne(id), tasksService.getAll(id)]);
        setCurrentProject(project);
        setTasks(tasks);
      } catch (error) {
        toast.error(extractErrorMessage(error));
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
            <div aria-busy="true" aria-label="Loading project">
              <Skeleton className="h-8 w-1/3 mb-4" />
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full mb-2" />
              ))}
            </div>
          ) : null}

          {!isLoading && currentProject ? (
            <>
              <header className="detail-header">
                <Link to="/projects" className="settings-back-link">
                  &larr; Back to projects
                </Link>
                <h1 className="detail-title">{currentProject.title}</h1>
                {currentProject.role === 'owner' && id ? (
                  <Link to={`/projects/${id}/settings`} className="settings-link">
                    Settings
                  </Link>
                ) : <span />}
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
