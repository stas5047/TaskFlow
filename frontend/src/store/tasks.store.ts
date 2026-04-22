import { create } from 'zustand';

import type { TaskResponse } from '@/types/tasks.types';

export type SortBy = 'priority' | 'deadline' | 'assignee';

export interface TasksState {
  tasks: TaskResponse[];
  sortBy: SortBy;
  filterAssigneeId: string | null;
  setTasks: (tasks: TaskResponse[]) => void;
  addTask: (task: TaskResponse) => void;
  updateTask: (task: TaskResponse) => void;
  removeTask: (id: string) => void;
  setSortBy: (sort: SortBy) => void;
  setFilterAssignee: (id: string | null) => void;
}

export const useTasksStore = create<TasksState>()((set) => ({
  tasks: [],
  sortBy: 'priority',
  filterAssigneeId: null,
  setTasks: (tasks) => set({ tasks }),
  addTask: (task) =>
    set((state) => ({
      tasks: [...state.tasks, task],
    })),
  updateTask: (task) =>
    set((state) => ({
      tasks: state.tasks.map((existing) => (existing.id === task.id ? task : existing)),
    })),
  removeTask: (id) =>
    set((state) => ({
      tasks: state.tasks.filter((task) => task.id !== id),
    })),
  setSortBy: (sortBy) => set({ sortBy }),
  setFilterAssignee: (filterAssigneeId) => set({ filterAssigneeId }),
}));
