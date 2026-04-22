import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

import Navbar from '@/components/layout/Navbar';
import CreateProjectDialog from '@/components/projects/CreateProjectDialog';
import JoinProjectDialog from '@/components/projects/JoinProjectDialog';
import ProjectCard from '@/components/projects/ProjectCard';
import * as projectsService from '@/services/projects.service';
import { useProjectsStore } from '@/store/projects.store';
import type { ProjectDetailDto } from '@/types/projects.types';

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

function ProjectsPage() {
  const navigate = useNavigate();
  const projects = useProjectsStore((state) => state.projects);
  const setProjects = useProjectsStore((state) => state.setProjects);
  const addProject = useProjectsStore((state) => state.addProject);

  const [isLoading, setIsLoading] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  useEffect(() => {
    const fetchProjects = async (): Promise<void> => {
      setServerError(null);
      setIsLoading(true);

      try {
        const result = await projectsService.getAll();
        setProjects(result);
      } catch (error) {
        setServerError(extractErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    };

    void fetchProjects();
  }, [setProjects]);

  function handleCreateSuccess(project: ProjectDetailDto): void {
    addProject(project);
    setShowCreate(false);
  }

  function handleJoinSuccess(project: ProjectDetailDto): void {
    addProject(project);
    setShowJoin(false);
    navigate(`/projects/${project.id}`);
  }

  return (
    <>
      <Navbar />

      <div className="projects-page">
        <div className="projects-content">
          <header className="projects-header">
            <h1 className="projects-title">Projects</h1>
            <div className="projects-actions">
              <button type="button" className="btn btn--secondary" onClick={() => setShowJoin(true)}>
                Join Project
              </button>
              <button type="button" className="btn btn--primary" onClick={() => setShowCreate(true)}>
                New Project
              </button>
            </div>
          </header>

          {isLoading ? (
            <div className="loading-layout" aria-busy="true" aria-label="Loading projects">
              <div className="spinner" role="img" aria-label="Loading spinner" />
              <p className="loading-text">Loading projects...</p>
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

          {!isLoading && !serverError && projects.length > 0 ? (
            <div className="projects-grid">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : null}

          {!isLoading && !serverError && projects.length === 0 ? (
            <p className="projects-empty">No projects yet. Create one or join an existing project.</p>
          ) : null}
        </div>
      </div>

      <CreateProjectDialog open={showCreate} onOpenChange={setShowCreate} onSuccess={handleCreateSuccess} />
      <JoinProjectDialog open={showJoin} onOpenChange={setShowJoin} onSuccess={handleJoinSuccess} />
    </>
  );
}

export default ProjectsPage;
