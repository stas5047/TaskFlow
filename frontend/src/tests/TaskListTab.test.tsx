import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProjectDetailDto } from '@/types/projects.types';
import type { TaskResponse } from '@/types/tasks.types';

const tasks: TaskResponse[] = [
  {
    id: 't1',
    title: 'Low priority',
    description: null,
    status: 'todo',
    deadline: null,
    assignee: { id: 'm1', name: 'Alice' },
    criticality: 1,
    priorityScore: 10,
    dependsOn: [],
    createdAt: '',
  },
  {
    id: 't2',
    title: 'High priority',
    description: null,
    status: 'todo',
    deadline: null,
    assignee: { id: 'm2', name: 'Bob' },
    criticality: 3,
    priorityScore: 50,
    dependsOn: [],
    createdAt: '',
  },
  {
    id: 't3',
    title: 'Mid priority',
    description: null,
    status: 'todo',
    deadline: null,
    assignee: { id: 'm1', name: 'Alice' },
    criticality: 2,
    priorityScore: 30,
    dependsOn: [],
    createdAt: '',
  },
];

const baseProject: ProjectDetailDto = {
  id: 'p1',
  title: 'Test',
  description: null,
  role: 'owner',
  taskProgress: { done: 0, total: 3 },
  createdAt: '',
  inviteCode: 'CODE001',
  weights: { urgency: 0.5, criticality: 0.3, dependencies: 0.2 },
  members: [
    { id: 'm1', name: 'Alice', email: 'alice@example.com', role: 'owner' },
    { id: 'm2', name: 'Bob', email: 'bob@example.com', role: 'member' },
  ],
};

let storeTasks: TaskResponse[] = tasks;
let storeSortBy: 'priority' | 'deadline' | 'assignee' = 'priority';
let storeFilterAssigneeId: string | null = null;

vi.mock('@/store/tasks.store', () => ({
  useTasksStore: (selector: (state: unknown) => unknown) =>
    selector({
      tasks: storeTasks,
      sortBy: storeSortBy,
      filterAssigneeId: storeFilterAssigneeId,
      setSortBy: vi.fn(),
      setFilterAssignee: vi.fn(),
      setTasks: vi.fn(),
    }),
}));

vi.mock('@/store/projects.store', () => ({
  useProjectsStore: (selector: (state: unknown) => unknown) =>
    selector({ currentProject: baseProject }),
}));

vi.mock('@/services/tasks.service', () => ({
  getAll: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/components/tasks/TaskFormDialog', () => ({
  default: () => null,
}));

vi.mock('@/components/tasks/DeleteTaskDialog', () => ({
  default: () => null,
}));

import TaskListTab from '@/components/tasks/TaskListTab';

describe('TaskListTab', () => {
  beforeEach(() => {
    storeTasks = tasks;
    storeSortBy = 'priority';
    storeFilterAssigneeId = null;
  });

  it('renders a table row for each task', () => {
    render(<TaskListTab projectId="p1" />);
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(4);
  });

  it('sorts tasks by priority score descending', () => {
    render(<TaskListTab projectId="p1" />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('High priority');
    expect(rows[1]).toHaveTextContent('Mid priority');
    expect(rows[2]).toHaveTextContent('Low priority');
  });

  it('filters tasks by assignee id', () => {
    storeFilterAssigneeId = 'm2';
    render(<TaskListTab projectId="p1" />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent('High priority');
  });
});
