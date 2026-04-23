import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProjectSummaryDto } from '@/types/projects.types';

const { mockNavigate, mockSetProjects } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockSetProjects: vi.fn(),
}));

const baseProjects: ProjectSummaryDto[] = [
  {
    id: 'p1',
    title: 'Alpha',
    description: null,
    role: 'owner',
    taskProgress: { done: 1, total: 3 },
    createdAt: new Date().toISOString(),
  },
  {
    id: 'p2',
    title: 'Beta',
    description: null,
    role: 'member',
    taskProgress: { done: 0, total: 0 },
    createdAt: new Date().toISOString(),
  },
];

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('@/components/layout/Navbar', () => ({
  default: () => <nav data-testid="navbar" />,
}));

vi.mock('@/components/projects/CreateProjectDialog', () => ({
  default: () => null,
}));

vi.mock('@/components/projects/JoinProjectDialog', () => ({
  default: () => null,
}));

vi.mock('@/components/projects/ProjectCard', () => ({
  default: ({ project }: { project: ProjectSummaryDto }) => (
    <div
      data-testid="project-card"
      data-role={project.role}
      data-progress={project.taskProgress.total}
    />
  ),
}));

vi.mock('@/services/projects.service', () => ({
  getAll: vi.fn(),
}));

let storeProjects: ProjectSummaryDto[] = [];

vi.mock('@/store/projects.store', () => ({
  useProjectsStore: (selector: (state: unknown) => unknown) =>
    selector({
      projects: storeProjects,
      setProjects: mockSetProjects,
      addProject: vi.fn(),
    }),
}));

import * as projectsService from '@/services/projects.service';
import ProjectsPage from '@/pages/ProjectsPage';

describe('ProjectsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeProjects = [];
  });

  it('shows loading state on mount', () => {
    vi.mocked(projectsService.getAll).mockReturnValue(new Promise(() => {}));
    render(<ProjectsPage />);
    expect(screen.getByLabelText('Loading projects')).toBeInTheDocument();
  });

  it('renders a ProjectCard for each project', async () => {
    storeProjects = baseProjects;
    vi.mocked(projectsService.getAll).mockResolvedValue(baseProjects);
    render(<ProjectsPage />);
    await waitFor(() =>
      expect(screen.getAllByTestId('project-card')).toHaveLength(2),
    );
    const cards = screen.getAllByTestId('project-card');
    expect(cards[0]).toHaveAttribute('data-role', 'owner');
    expect(cards[1]).toHaveAttribute('data-role', 'member');
  });

  it('shows empty state when no projects', async () => {
    storeProjects = [];
    vi.mocked(projectsService.getAll).mockResolvedValue([]);
    render(<ProjectsPage />);
    await waitFor(() =>
      expect(screen.getByText('Create your first project.')).toBeInTheDocument(),
    );
  });
});
