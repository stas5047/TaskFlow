export type TaskStatus = 'todo' | 'in_progress' | 'done';

export const TASK_STATUS_OPTIONS: { value: TaskStatus; label: string; cssClass: string }[] = [
  { value: 'todo', label: 'To Do', cssClass: 'status-badge--todo' },
  { value: 'in_progress', label: 'In Progress', cssClass: 'status-badge--in-progress' },
  { value: 'done', label: 'Done', cssClass: 'status-badge--done' },
];

export interface AssigneeDto {
  id: string;
  name: string;
}

export interface DependsOnDto {
  id: string;
  title: string;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  deadline: string | null;
  assignee: AssigneeDto | null;
  criticality: number;
  priorityScore: number;
  dependsOn: DependsOnDto[];
  createdAt: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  deadline?: string;
  assigneeId?: string;
  criticality: number;
  dependsOnTaskIds?: string[];
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  deadline?: string;
  assigneeId?: string;
  criticality?: number;
  dependsOnTaskIds?: string[];
}

export interface UpdateTaskStatusInput {
  status: TaskStatus;
}

export interface CriticalityOption {
  value: number;
  label: string;
  cssClass: string;
}

export const CRITICALITY_OPTIONS: CriticalityOption[] = [
  { value: 1, label: 'Low', cssClass: 'criticality-low' },
  { value: 2, label: 'Medium', cssClass: 'criticality-medium' },
  { value: 3, label: 'High', cssClass: 'criticality-high' },
  { value: 4, label: 'Extra High', cssClass: 'criticality-extra-high' },
  { value: 5, label: 'Max', cssClass: 'criticality-max' },
];
