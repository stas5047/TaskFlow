import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import RoleBadge from '@/components/projects/RoleBadge';
import TaskProgressBar from '@/components/projects/TaskProgressBar';
import type { ProjectSummaryDto } from '@/types/projects.types';

export interface ProjectCardProps {
  project: ProjectSummaryDto;
}

function ProjectCard({ project }: ProjectCardProps) {
  const navigate = useNavigate();
  const hasDescription = project.description !== null && project.description.trim().length > 0;

  function handleClick(): void {
    navigate(`/projects/${project.id}`);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClick();
    }
  }

  return (
    <article className="project-card" onClick={handleClick} onKeyDown={handleKeyDown} role="button" tabIndex={0}>
      <div className="project-card-header">
        <span className="project-card-title">{project.title}</span>
        <RoleBadge role={project.role} />
      </div>

      {hasDescription ? <p className="project-card-desc">{project.description}</p> : null}

      <div className={`project-card-footer${hasDescription ? '' : ' project-card-footer--no-desc'}`}>
        <TaskProgressBar done={project.taskProgress.done} total={project.taskProgress.total} />
      </div>
    </article>
  );
}

export default ProjectCard;
