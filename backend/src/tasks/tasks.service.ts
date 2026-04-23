import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { PriorityService } from '../priority/priority.service';
import { ProjectMember } from '../projects/entities/project-member.entity';
import { ProjectMemberRole } from '../projects/enums/project-member-role.enum';
import { Project } from '../projects/entities/project.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskResponseDto } from './dto/task-response.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskDependency } from './entities/task-dependency.entity';
import { Task } from './entities/task.entity';
import { TaskStatus } from './enums/task-status.enum';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly taskRepository: Repository<Task>,
    @InjectRepository(TaskDependency)
    private readonly dependencyRepository: Repository<TaskDependency>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    private readonly priorityService: PriorityService,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(projectId: string, userId: string): Promise<TaskResponseDto[]> {
    await this.verifyMembership(projectId, userId);

    const tasks = await this.taskRepository.find({
      where: { projectId },
      relations: ['assignee', 'dependencies', 'dependencies.dependsOnTask'],
      order: { priorityScore: 'DESC' },
    });

    return tasks.map((task) => this.toResponseDto(task));
  }

  async findOne(
    projectId: string,
    taskId: string,
    userId: string,
  ): Promise<TaskResponseDto> {
    await this.verifyMembership(projectId, userId);
    return this.toResponseDto(await this.loadTask(projectId, taskId));
  }

  async create(
    projectId: string,
    userId: string,
    dto: CreateTaskDto,
  ): Promise<TaskResponseDto> {
    await this.verifyMembership(projectId, userId);
    await this.validateAssignee(projectId, dto.assigneeId);
    await this.validateDependencies(
      projectId,
      null,
      dto.dependsOnTaskIds ?? [],
    );

    const savedTask = await this.dataSource.transaction(async (manager) => {
      const task = await manager.getRepository(Task).save({
        projectId,
        title: dto.title,
        description: dto.description ?? null,
        deadline: dto.deadline ? new Date(dto.deadline) : null,
        assigneeId: dto.assigneeId ?? null,
        criticality: dto.criticality,
        status: TaskStatus.TODO,
        priorityScore: 0,
      });

      if (dto.dependsOnTaskIds?.length) {
        await this.replaceDependencies(task.id, dto.dependsOnTaskIds, manager);
      }

      return task;
    });

    await this.priorityService.recalculateForProject(projectId);
    return this.toResponseDto(await this.loadTask(projectId, savedTask.id));
  }

  async update(
    projectId: string,
    taskId: string,
    userId: string,
    dto: UpdateTaskDto,
  ): Promise<TaskResponseDto> {
    await this.verifyMembership(projectId, userId);
    await this.loadTask(projectId, taskId);
    await this.validateAssignee(projectId, dto.assigneeId);

    if (dto.dependsOnTaskIds !== undefined) {
      await this.validateDependencies(projectId, taskId, dto.dependsOnTaskIds);
    }

    await this.dataSource.transaction(async (manager) => {
      const task = await manager.getRepository(Task).findOne({
        where: { id: taskId, projectId },
      });

      if (!task) {
        throw new NotFoundException('Task not found');
      }

      if (dto.title !== undefined) {
        task.title = dto.title;
      }
      if (dto.description !== undefined) {
        task.description = dto.description;
      }
      if (dto.criticality !== undefined) {
        task.criticality = dto.criticality;
      }
      if (dto.deadline !== undefined) {
        task.deadline = dto.deadline ? new Date(dto.deadline) : null;
      }
      if (dto.assigneeId !== undefined) {
        task.assigneeId = dto.assigneeId;
      }

      await manager.getRepository(Task).save(task);

      if (dto.dependsOnTaskIds !== undefined) {
        await this.replaceDependencies(taskId, dto.dependsOnTaskIds, manager);
      }
    });

    await this.priorityService.recalculateForProject(projectId);
    return this.toResponseDto(await this.loadTask(projectId, taskId));
  }

  async updateStatus(
    projectId: string,
    taskId: string,
    userId: string,
    dto: UpdateTaskStatusDto,
  ): Promise<TaskResponseDto> {
    await this.verifyMembership(projectId, userId);
    const task = await this.loadTask(projectId, taskId);

    const member = await this.memberRepository.findOne({
      where: { projectId, userId },
    });

    if (!member) {
      throw new ForbiddenException('Access denied');
    }

    if (member.role !== ProjectMemberRole.OWNER && task.assigneeId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    await this.dataSource.transaction(async (manager) => {
      const taskToUpdate = await manager.getRepository(Task).findOne({
        where: { id: taskId, projectId },
      });

      if (!taskToUpdate) {
        throw new NotFoundException('Task not found');
      }

      taskToUpdate.status = dto.status;
      await manager.getRepository(Task).save(taskToUpdate);
    });

    await this.priorityService.recalculateForProject(projectId);
    return this.toResponseDto(await this.loadTask(projectId, taskId));
  }

  async delete(
    projectId: string,
    taskId: string,
    userId: string,
  ): Promise<void> {
    await this.verifyMembership(projectId, userId);
    await this.loadTask(projectId, taskId);

    await this.dataSource.transaction(async (manager) => {
      const task = await manager.getRepository(Task).findOne({
        where: { id: taskId, projectId },
      });

      if (!task) {
        throw new NotFoundException('Task not found');
      }

      await manager.getRepository(Task).remove(task);
    });

    await this.priorityService.recalculateForProject(projectId);
  }

  private async verifyMembership(
    projectId: string,
    userId: string,
  ): Promise<void> {
    const member = await this.memberRepository.findOne({
      where: { projectId, userId },
    });

    if (!member) {
      throw new ForbiddenException('Access denied');
    }
  }

  private async loadTask(projectId: string, taskId: string): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id: taskId, projectId },
      relations: ['assignee', 'dependencies', 'dependencies.dependsOnTask'],
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  private async validateAssignee(
    projectId: string,
    assigneeId: string | null | undefined,
  ): Promise<void> {
    if (assigneeId === null || assigneeId === undefined) {
      return;
    }

    const member = await this.memberRepository.findOne({
      where: { projectId, userId: assigneeId },
    });

    if (!member) {
      throw new BadRequestException('Assignee is not a project member');
    }
  }

  private async validateDependencies(
    projectId: string,
    taskId: string | null,
    depIds: string[],
  ): Promise<void> {
    if (depIds.length === 0) {
      return;
    }

    if (taskId !== null && depIds.includes(taskId)) {
      throw new BadRequestException('A task cannot depend on itself');
    }

    const found = await this.taskRepository.find({
      where: depIds.map((id) => ({ id, projectId })),
    });

    if (found.length !== depIds.length) {
      throw new BadRequestException(
        'One or more dependency tasks not found in this project',
      );
    }
  }

  private async replaceDependencies(
    taskId: string,
    dependsOnTaskIds: string[],
    manager: EntityManager,
  ): Promise<void> {
    await manager.getRepository(TaskDependency).delete({ taskId });
    await manager
      .getRepository(TaskDependency)
      .save(dependsOnTaskIds.map((id) => ({ taskId, dependsOnTaskId: id })));
  }

  private toResponseDto(task: Task): TaskResponseDto {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      deadline: task.deadline ? task.deadline.toISOString() : null,
      assignee: task.assignee
        ? { id: task.assignee.id, name: task.assignee.name }
        : null,
      criticality: task.criticality,
      priorityScore: task.priorityScore,
      dependsOn: task.dependencies.map((dependency) => ({
        id: dependency.dependsOnTask.id,
        title: dependency.dependsOnTask.title,
      })),
      createdAt: task.createdAt.toISOString(),
    };
  }
}
