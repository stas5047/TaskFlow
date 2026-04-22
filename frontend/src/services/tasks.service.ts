import { apiClient } from '@/api/axios';
import type {
  CreateTaskInput,
  TaskResponse,
  UpdateTaskInput,
  UpdateTaskStatusInput,
} from '@/types/tasks.types';

export async function getAll(projectId: string): Promise<TaskResponse[]> {
  const response = await apiClient.get<TaskResponse[]>(`/projects/${projectId}/tasks`);
  return response.data;
}

export async function getOne(projectId: string, taskId: string): Promise<TaskResponse> {
  const response = await apiClient.get<TaskResponse>(`/projects/${projectId}/tasks/${taskId}`);
  return response.data;
}

export async function create(projectId: string, dto: CreateTaskInput): Promise<TaskResponse> {
  const response = await apiClient.post<TaskResponse>(`/projects/${projectId}/tasks`, dto);
  return response.data;
}

export async function update(projectId: string, taskId: string, dto: UpdateTaskInput): Promise<TaskResponse> {
  const response = await apiClient.patch<TaskResponse>(`/projects/${projectId}/tasks/${taskId}`, dto);
  return response.data;
}

export async function updateStatus(
  projectId: string,
  taskId: string,
  dto: UpdateTaskStatusInput,
): Promise<TaskResponse> {
  const response = await apiClient.patch<TaskResponse>(`/projects/${projectId}/tasks/${taskId}/status`, dto);
  return response.data;
}

export async function remove(projectId: string, taskId: string): Promise<void> {
  await apiClient.delete(`/projects/${projectId}/tasks/${taskId}`);
}
