import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TaskResponse } from '@/types/tasks.types';

vi.mock('@/services/tasks.service', () => ({
  create: vi.fn(),
  update: vi.fn(),
}));

import * as tasksService from '@/services/tasks.service';
import TaskFormDialog from '@/components/tasks/TaskFormDialog';

function renderDialog(overrides?: Partial<ComponentProps<typeof TaskFormDialog>>): void {
  render(
    <TaskFormDialog
      open={true}
      onOpenChange={vi.fn()}
      projectId="p1"
      members={[]}
      tasks={[]}
      editingTask={null}
      onSuccess={vi.fn()}
      {...overrides}
    />,
  );
}

describe('TaskFormDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows title required error when submitted with empty title', async () => {
    renderDialog();
    fireEvent.click(screen.getByRole('button', { name: /create task/i }));
    await waitFor(() =>
      expect(screen.getByText('Title is required')).toBeInTheDocument(),
    );
  });

  it('renders criticality field with default value Low', () => {
    renderDialog();
    expect(screen.getByText('Criticality')).toBeInTheDocument();
    const critTrigger = screen
      .getAllByRole('combobox')
      .find((el) => el.textContent?.includes('Low'));
    expect(critTrigger).toBeDefined();
  });

  it('calls tasksService.create with title and criticality on valid submit', async () => {
    vi.mocked(tasksService.create).mockResolvedValue({
      id: 't1',
      title: 'New task',
      description: null,
      status: 'todo',
      deadline: null,
      assignee: null,
      criticality: 1,
      priorityScore: 0,
      dependsOn: [],
      createdAt: '',
    } as TaskResponse);
    renderDialog();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'New task' } });
    fireEvent.click(screen.getByRole('button', { name: /create task/i }));
    await waitFor(() =>
      expect(tasksService.create).toHaveBeenCalledWith(
        'p1',
        expect.objectContaining({
          title: 'New task',
          criticality: 1,
          dependsOnTaskIds: [],
        }),
      ),
    );
  });
});
