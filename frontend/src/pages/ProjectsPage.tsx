import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

import Navbar from '@/components/layout/Navbar';
import CreateProjectDialog from '@/components/projects/CreateProjectDialog';
import JoinProjectDialog from '@/components/projects/JoinProjectDialog';
import ProjectCard from '@/components/projects/ProjectCard';
import { Skeleton } from '@/components/ui/skeleton';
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
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  useEffect(() => {
    const fetchProjects = async (): Promise<void> => {
      setIsLoading(true);

      try {
        const result = await projectsService.getAll();
        setProjects(result);
      } catch (error) {
        toast.error(extractErrorMessage(error));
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
            <div className="projects-grid" aria-busy="true" aria-label="Loading projects">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="project-card-skeleton">
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          ) : null}

          {!isLoading && projects.length > 0 ? (
            <div className="projects-grid">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : null}

          {!isLoading && projects.length === 0 ? (
            <p className="projects-empty">Create your first project.</p>
          ) : null}
        </div>
      </div>

      <CreateProjectDialog open={showCreate} onOpenChange={setShowCreate} onSuccess={handleCreateSuccess} />
      <JoinProjectDialog open={showJoin} onOpenChange={setShowJoin} onSuccess={handleJoinSuccess} />
    </>
  );
}

export default ProjectsPage;
