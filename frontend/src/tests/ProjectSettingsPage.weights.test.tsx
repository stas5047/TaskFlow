import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProjectDetailDto } from '@/types/projects.types';

const {
  baseProject,
  mockNavigate,
  mockSetCurrentProject,
} = vi.hoisted(() => {
  const project: ProjectDetailDto = {
    id: 'project-1',
    title: 'Test Project',
    description: null,
    role: 'owner',
    taskProgress: { done: 0, total: 0 },
    createdAt: new Date().toISOString(),
    inviteCode: 'INVITE0001',
    weights: { urgency: 0.5, criticality: 0.3, dependencies: 0.2 },
    members: [],
  };

  return {
    baseProject: project,
    mockNavigate: vi.fn(),
    mockSetCurrentProject: vi.fn(),
  };
});

vi.mock('react-router-dom', () => ({
  useParams: () => ({ id: 'project-1' }),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: { children: ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

vi.mock('@/services/projects.service', () => ({
  getOne: vi.fn().mockResolvedValue(baseProject),
  getInviteCode: vi.fn().mockResolvedValue({ inviteCode: 'INVITE0001' }),
  update: vi.fn().mockResolvedValue(baseProject),
  remove: vi.fn(),
}));

vi.mock('@/store/projects.store', () => ({
  useProjectsStore: (selector: (state: unknown) => unknown) =>
    selector({
      currentProject: baseProject,
      setCurrentProject: mockSetCurrentProject,
      removeProject: vi.fn(),
    }),
}));

vi.mock('@/components/layout/Navbar', () => ({
  default: () => <nav data-testid="navbar" />,
}));

import * as projectsService from '@/services/projects.service';
import ProjectSettingsPage from '@/pages/ProjectSettingsPage';

describe('ProjectSettingsPage - weights form', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(projectsService.getOne).mockResolvedValue(baseProject);
    vi.mocked(projectsService.getInviteCode).mockResolvedValue({
      inviteCode: 'INVITE0001',
    });
    vi.mocked(projectsService.update).mockResolvedValue(baseProject);
  });

  async function renderAndWait(): Promise<void> {
    render(<ProjectSettingsPage />);
    await waitFor(() =>
      expect(screen.getByText('Priority weights')).toBeInTheDocument(),
    );
  }

  it('Save button is disabled when sum is invalid (urgency=0.6)', async () => {
    await renderAndWait();
    const urgencyInput = screen.getByLabelText('W1 - Urgency');
    fireEvent.change(urgencyInput, { target: { value: '0.6' } });
    const saveBtn = screen.getByRole('button', { name: /save weights/i });
    expect(saveBtn).toBeDisabled();
  });

  it('Save button is enabled when sum equals 1.0 (default values)', async () => {
    await renderAndWait();
    const saveBtn = screen.getByRole('button', { name: /save weights/i });
    expect(saveBtn).toBeEnabled();
  });

  it('sum display contains "must equal 1.0" when sum is invalid', async () => {
    await renderAndWait();
    const urgencyInput = screen.getByLabelText('W1 - Urgency');
    fireEvent.change(urgencyInput, { target: { value: '0.6' } });
    await waitFor(() =>
      expect(screen.getByText(/must equal 1\.0/i)).toBeInTheDocument(),
    );
  });

  it('calls projectsService.update with weights payload on submit', async () => {
    await renderAndWait();
    const saveBtn = screen.getByRole('button', { name: /save weights/i });
    fireEvent.click(saveBtn);
    await waitFor(() =>
      expect(projectsService.update).toHaveBeenCalledWith('project-1', {
        weights: { urgency: 0.5, criticality: 0.3, dependencies: 0.2 },
      }),
    );
  });

  it('shows success status after successful submit', async () => {
    await renderAndWait();
    const saveBtn = screen.getByRole('button', { name: /save weights/i });
    fireEvent.click(saveBtn);
    await waitFor(() => {
      const banner = screen.getByRole('status');
      expect(banner).toHaveTextContent(
        'Weights updated. Priority scores recalculated.',
      );
    });
  });
});
