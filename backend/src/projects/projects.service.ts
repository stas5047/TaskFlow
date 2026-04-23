import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PriorityService } from '../priority/priority.service';
import { Task } from '../tasks/entities/task.entity';
import { TaskStatus } from '../tasks/enums/task-status.enum';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectMemberSummaryDto } from './dto/project-member-summary.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectMember } from './entities/project-member.entity';
import { Project } from './entities/project.entity';
import { ProjectMemberRole } from './enums/project-member-role.enum';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { nanoid } = require('nanoid') as { nanoid: (size?: number) => string };

type TaskProgress = { done: number; total: number };
type ProjectWithMeta = {
  project: Project;
  role: ProjectMemberRole;
  taskProgress: TaskProgress;
};

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    private readonly dataSource: DataSource,
    private readonly priorityService: PriorityService,
  ) {}

  async create(
    userId: string,
    dto: CreateProjectDto,
  ): Promise<{
    project: Project;
    role: ProjectMemberRole;
    taskProgress: { done: 0; total: 0 };
  }> {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const project = await this.dataSource.transaction(async (manager) => {
          const projectRepository = manager.getRepository(Project);
          const memberRepository = manager.getRepository(ProjectMember);
          const inviteCode = nanoid(10);
          const createdProject = projectRepository.create({
            title: dto.title,
            description: dto.description ?? null,
            ownerId: userId,
            inviteCode,
          });
          const savedProject = await projectRepository.save(createdProject);
          const ownerMembership = memberRepository.create({
            projectId: savedProject.id,
            userId,
            role: ProjectMemberRole.OWNER,
          });
          await memberRepository.save(ownerMembership);
          return savedProject;
        });

        return {
          project,
          role: ProjectMemberRole.OWNER,
          taskProgress: { done: 0, total: 0 },
        };
      } catch (error: unknown) {
        if (this.isInviteCodeUniqueViolation(error)) {
          continue;
        }

        throw error;
      }
    }

    throw new InternalServerErrorException(
      'Failed to generate unique invite code',
    );
  }

  async findAllForUser(userId: string): Promise<ProjectWithMeta[]> {
    return this.getProjectsWithProgress(userId);
  }

  async findOne(projectId: string, userId: string): Promise<ProjectWithMeta> {
    const member = await this.memberRepository.findOne({
      where: { projectId, userId },
    });

    if (!member) {
      // TODO(phase-followup): Align with AGENTS.md @role/security-analyst rule (non-members should receive 403, not 404).
      throw new NotFoundException('Project not found');
    }

    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const taskProgress = await this.getTaskProgress(projectId);

    return {
      project,
      role: member.role,
      taskProgress,
    };
  }

  async update(
    projectId: string,
    userId: string,
    dto: UpdateProjectDto,
  ): Promise<ProjectWithMeta> {
    void userId;
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (dto.title !== undefined) {
      project.title = dto.title;
    }

    if (dto.description !== undefined) {
      project.description = dto.description ?? null;
    }

    if (dto.weights !== undefined) {
      project.weightUrgency = dto.weights.urgency;
      project.weightCriticality = dto.weights.criticality;
      project.weightDependencies = dto.weights.dependencies;
    }

    const updatedProject = await this.projectRepository.save(project);

    if (dto.weights !== undefined) {
      await this.priorityService.recalculateForProject(projectId);
    }

    const taskProgress = await this.getTaskProgress(projectId);

    return {
      project: updatedProject,
      role: ProjectMemberRole.OWNER,
      taskProgress,
    };
  }

  async delete(projectId: string, userId: string): Promise<void> {
    void userId;
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    await this.projectRepository.remove(project);
  }

  async joinByInviteCode(
    userId: string,
    inviteCode: string,
  ): Promise<ProjectWithMeta> {
    const project = await this.projectRepository.findOne({
      where: { inviteCode },
    });

    if (!project) {
      throw new NotFoundException('Invalid invite code');
    }

    const existingMembership = await this.memberRepository.findOne({
      where: { projectId: project.id, userId },
    });

    if (existingMembership) {
      throw new ConflictException('Already a member of this project');
    }

    try {
      const member = this.memberRepository.create({
        projectId: project.id,
        userId,
        role: ProjectMemberRole.MEMBER,
      });
      await this.memberRepository.save(member);
    } catch (error: unknown) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Already a member of this project');
      }

      throw error;
    }

    const taskProgress = await this.getTaskProgress(project.id);

    return {
      project,
      role: ProjectMemberRole.MEMBER,
      taskProgress,
    };
  }

  async getInviteCode(projectId: string, userId: string): Promise<string> {
    void userId;
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project.inviteCode;
  }

  async getMembers(projectId: string): Promise<ProjectMemberSummaryDto[]> {
    const members = await this.memberRepository.find({
      where: { projectId },
      relations: ['user'],
    });

    return members.map((member) => ({
      id: member.userId,
      name: member.user.name,
      email: member.user.email,
      role: member.role,
    }));
  }

  private async getProjectsWithProgress(
    userId: string,
  ): Promise<ProjectWithMeta[]> {
    const query = this.projectRepository
      .createQueryBuilder('project')
      .innerJoin(
        'project_members',
        'member',
        'member.project_id = project.id AND member.user_id = :userId',
        { userId },
      )
      .leftJoin('tasks', 'task', 'task.project_id = project.id')
      .select('project.id', 'project_id')
      .addSelect('project.title', 'project_title')
      .addSelect('project.description', 'project_description')
      .addSelect('project.created_at', 'project_created_at')
      .addSelect('member.role', 'member_role')
      .addSelect('COUNT(task.id)', 'task_total')
      .addSelect(
        `COUNT(task.id) FILTER (WHERE task.status = :doneStatus)`,
        'task_done',
      )
      .setParameter('doneStatus', TaskStatus.DONE)
      .groupBy('project.id')
      .addGroupBy('member.role')
      .orderBy('project.created_at', 'DESC');

    const rows = await query.getRawMany<{
      project_id: string;
      project_title: string;
      project_description: string | null;
      project_created_at: string;
      member_role: ProjectMemberRole;
      task_total: string;
      task_done: string;
    }>();

    return rows.map((row) => {
      const project = {
        id: row.project_id,
        title: row.project_title,
        description: row.project_description,
        createdAt: new Date(row.project_created_at),
      } as Project;

      return {
        project,
        role: row.member_role,
        taskProgress: {
          done: Number(row.task_done ?? 0),
          total: Number(row.task_total ?? 0),
        },
      };
    });
  }

  private async getTaskProgress(projectId: string): Promise<TaskProgress> {
    const row = (await this.taskRepository
      .createQueryBuilder('task')
      .select('COUNT(*)', 'total')
      .addSelect(`COUNT(*) FILTER (WHERE task.status = :doneStatus)`, 'done')
      .where('task.projectId = :projectId', { projectId })
      .setParameter('doneStatus', TaskStatus.DONE)
      .getRawOne()) as { total: string; done: string } | null;

    return {
      done: Number(row?.done ?? 0),
      total: Number(row?.total ?? 0),
    };
  }

  private isInviteCodeUniqueViolation(error: unknown): boolean {
    if (!this.isUniqueViolation(error)) {
      return false;
    }

    const maybeError = error as {
      constraint?: string;
      detail?: string;
      message?: string;
    };

    return (
      maybeError.constraint?.includes('invite_code') === true ||
      maybeError.detail?.includes('(invite_code)') === true ||
      maybeError.message?.includes('invite_code') === true
    );
  }

  private isUniqueViolation(error: unknown): boolean {
    const maybeError = error as { code?: string };
    return maybeError?.code === '23505';
  }
}
