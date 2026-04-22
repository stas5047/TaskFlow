import { apiClient } from '@/api/axios';
import type {
  CreateProjectInput,
  InviteCodeResponseDto,
  ProjectDetailDto,
  ProjectSummaryDto,
  UpdateProjectInput,
} from '@/types/projects.types';

export async function getAll(): Promise<ProjectSummaryDto[]> {
  const response = await apiClient.get<ProjectSummaryDto[]>('/projects');
  return response.data;
}

export async function create(dto: CreateProjectInput): Promise<ProjectDetailDto> {
  const response = await apiClient.post<ProjectDetailDto>('/projects', dto);
  return response.data;
}

export async function getOne(id: string): Promise<ProjectDetailDto> {
  const response = await apiClient.get<ProjectDetailDto>(`/projects/${id}`);
  return response.data;
}

export async function update(id: string, dto: UpdateProjectInput): Promise<ProjectDetailDto> {
  const response = await apiClient.patch<ProjectDetailDto>(`/projects/${id}`, dto);
  return response.data;
}

export async function remove(id: string): Promise<void> {
  await apiClient.delete(`/projects/${id}`);
}

export async function join(inviteCode: string): Promise<ProjectDetailDto> {
  const response = await apiClient.post<ProjectDetailDto>('/projects/join', { inviteCode });
  return response.data;
}

export async function getInviteCode(id: string): Promise<InviteCodeResponseDto> {
  const response = await apiClient.get<InviteCodeResponseDto>(`/projects/${id}/invite-code`);
  return response.data;
}
