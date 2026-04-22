import { create } from 'zustand';

import type { ProjectDetailDto, ProjectSummaryDto } from '@/types/projects.types';

function projectToSummary(project: ProjectDetailDto): ProjectSummaryDto {
  return {
    id: project.id,
    title: project.title,
    description: project.description,
    role: project.role,
    taskProgress: project.taskProgress,
    createdAt: project.createdAt,
  };
}

export interface ProjectsState {
  projects: ProjectSummaryDto[];
  currentProject: ProjectDetailDto | null;
  setProjects: (projects: ProjectSummaryDto[]) => void;
  setCurrentProject: (project: ProjectDetailDto | null) => void;
  addProject: (project: ProjectDetailDto) => void;
  removeProject: (id: string) => void;
}

export const useProjectsStore = create<ProjectsState>()((set) => ({
  projects: [],
  currentProject: null,
  setProjects: (projects) => set({ projects }),
  setCurrentProject: (project) => set({ currentProject: project }),
  addProject: (project) =>
    set((state) => ({
      projects: [...state.projects, projectToSummary(project)],
    })),
  removeProject: (id) =>
    set((state) => ({
      projects: state.projects.filter((project) => project.id !== id),
    })),
}));
