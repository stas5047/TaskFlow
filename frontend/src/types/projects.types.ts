export interface TaskProgress {
  done: number;
  total: number;
}

export interface ProjectWeights {
  urgency: number;
  criticality: number;
  dependencies: number;
}

export interface ProjectMemberSummary {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'member';
}

export interface ProjectSummaryDto {
  id: string;
  title: string;
  description: string | null;
  role: 'owner' | 'member';
  taskProgress: TaskProgress;
  createdAt: string;
}

export interface ProjectDetailDto extends ProjectSummaryDto {
  inviteCode?: string;
  weights: ProjectWeights;
  members: ProjectMemberSummary[];
}

export interface InviteCodeResponseDto {
  inviteCode: string;
}

export interface CreateProjectInput {
  title: string;
  description?: string;
}

export interface UpdateProjectInput {
  title?: string;
  description?: string;
  weights?: {
    urgency: number;
    criticality: number;
    dependencies: number;
  };
}

export interface JoinProjectInput {
  inviteCode: string;
}
