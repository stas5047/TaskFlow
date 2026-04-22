import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource, ObjectLiteral, Repository } from 'typeorm';
import { PriorityService } from '../priority/priority.service';
import { Task } from '../tasks/entities/task.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectMember } from './entities/project-member.entity';
import { Project } from './entities/project.entity';
import { ProjectMemberRole } from './enums/project-member-role.enum';
import { ProjectsService } from './projects.service';
import { nanoid } from 'nanoid';

jest.mock('nanoid', () => ({
  nanoid: jest.fn(),
}));

const mockedNanoid = nanoid as jest.MockedFunction<typeof nanoid>;

type MockRepository<T extends ObjectLiteral> = Partial<
  Record<keyof Repository<T>, jest.Mock>
>;
type TransactionCallback = (manager: {
  getRepository: (entity: unknown) => unknown;
}) => Promise<unknown>;

describe('ProjectsService', () => {
  let service: ProjectsService;
  let projectRepository: MockRepository<Project>;
  let memberRepository: MockRepository<ProjectMember>;
  let taskRepository: MockRepository<Task>;
  let dataSource: { transaction: jest.Mock };
  let priorityService: { recalculateForProject: jest.Mock };

  const userId = 'user-1';
  const projectId = 'project-1';
  const baseProject = {
    id: projectId,
    title: 'Project A',
    description: 'Desc',
    inviteCode: 'INVITECODE1',
    ownerId: userId,
    weightUrgency: 0.5,
    weightCriticality: 0.3,
    weightDependencies: 0.2,
    createdAt: new Date('2026-04-21T10:00:00.000Z'),
  } as Project;

  const mockTaskProgressQueryBuilder = (row: {
    total: string;
    done: string;
  }) => {
    const qb = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      setParameter: jest.fn().mockReturnThis(),
      getRawOne: jest.fn().mockResolvedValue(row),
    };

    taskRepository.createQueryBuilder?.mockReturnValue(qb);
    return qb;
  };

  beforeEach(async () => {
    projectRepository = {
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
      create: jest.fn(),
    };
    memberRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
    };
    taskRepository = {
      createQueryBuilder: jest.fn(),
    };
    dataSource = {
      transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectsService,
        {
          provide: getRepositoryToken(Project),
          useValue: projectRepository,
        },
        {
          provide: getRepositoryToken(ProjectMember),
          useValue: memberRepository,
        },
        {
          provide: getRepositoryToken(Task),
          useValue: taskRepository,
        },
        {
          provide: DataSource,
          useValue: dataSource,
        },
        {
          provide: PriorityService,
          useValue: {
            recalculateForProject: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<ProjectsService>(ProjectsService);
    priorityService = module.get(PriorityService);
    mockedNanoid.mockReset();
    priorityService.recalculateForProject.mockClear();
  });

  it('create success', async () => {
    mockedNanoid.mockReturnValue('INVITE0001');
    const createdProject = {
      ...baseProject,
      inviteCode: 'INVITE0001',
    };
    const txProjectRepository = {
      create: jest.fn().mockReturnValue(createdProject),
      save: jest.fn().mockResolvedValue(createdProject),
    };
    const txMemberRepository = {
      create: jest.fn().mockReturnValue({}),
      save: jest.fn().mockResolvedValue({}),
    };
    dataSource.transaction.mockImplementation((callback: TransactionCallback) =>
      Promise.resolve(
        callback({
          getRepository: (entity: unknown) =>
            entity === Project ? txProjectRepository : txMemberRepository,
        }),
      ),
    );

    const dto: CreateProjectDto = {
      title: 'New Project',
      description: 'Hello',
    };
    const result = await service.create(userId, dto);

    expect(mockedNanoid).toHaveBeenCalledWith(10);
    expect(txProjectRepository.create).toHaveBeenCalledWith({
      title: 'New Project',
      description: 'Hello',
      ownerId: userId,
      inviteCode: 'INVITE0001',
    });
    expect(txMemberRepository.create).toHaveBeenCalledWith({
      projectId: createdProject.id,
      userId,
      role: ProjectMemberRole.OWNER,
    });
    expect(result.project).toEqual(createdProject);
    expect(result.role).toBe(ProjectMemberRole.OWNER);
    expect(result.taskProgress).toEqual({ done: 0, total: 0 });
    expect(result.project.inviteCode).toHaveLength(10);
  });

  it('create invite collision retry', async () => {
    mockedNanoid
      .mockReturnValueOnce('COLLIDE001')
      .mockReturnValueOnce('SUCCESS0001');
    const uniqueViolation = {
      code: '23505',
      constraint: 'projects_invite_code_key',
    };
    const createdProject = {
      ...baseProject,
      inviteCode: 'SUCCESS0001',
    };
    const txProjectRepository = {
      create: jest
        .fn()
        .mockReturnValueOnce({
          ...baseProject,
          inviteCode: 'COLLIDE001',
        })
        .mockReturnValueOnce(createdProject),
      save: jest
        .fn()
        .mockRejectedValueOnce(uniqueViolation)
        .mockResolvedValueOnce(createdProject),
    };
    const txMemberRepository = {
      create: jest.fn().mockReturnValue({}),
      save: jest.fn().mockResolvedValue({}),
    };

    dataSource.transaction.mockImplementation((callback: TransactionCallback) =>
      Promise.resolve(
        callback({
          getRepository: (entity: unknown) =>
            entity === Project ? txProjectRepository : txMemberRepository,
        }),
      ),
    );

    const result = await service.create(userId, { title: 'New Project' });

    expect(dataSource.transaction).toHaveBeenCalledTimes(2);
    expect(mockedNanoid).toHaveBeenCalledTimes(2);
    expect(result.project.inviteCode).toBe('SUCCESS0001');
  });

  it('create all retries fail', async () => {
    mockedNanoid.mockReturnValue('COLLIDE001');
    dataSource.transaction.mockRejectedValue({
      code: '23505',
      constraint: 'projects_invite_code_key',
    });

    await expect(
      service.create(userId, { title: 'Fail Project' }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
    expect(dataSource.transaction).toHaveBeenCalledTimes(3);
  });

  it('findAllForUser as owner', async () => {
    const projectA = { ...baseProject, id: 'project-a' };
    const projectB = {
      ...baseProject,
      id: 'project-b',
      title: 'Project B',
    };
    const qb = {
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      setParameter: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      addGroupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([
        {
          project_id: projectA.id,
          project_title: projectA.title,
          project_description: projectA.description,
          project_created_at: projectA.createdAt.toISOString(),
          member_role: ProjectMemberRole.OWNER,
          task_total: '4',
          task_done: '2',
        },
        {
          project_id: projectB.id,
          project_title: projectB.title,
          project_description: projectB.description,
          project_created_at: projectB.createdAt.toISOString(),
          member_role: ProjectMemberRole.OWNER,
          task_total: '1',
          task_done: '1',
        },
      ]),
    };
    projectRepository.createQueryBuilder?.mockReturnValue(qb);

    const result = await service.findAllForUser(userId);

    expect(result).toHaveLength(2);
    expect(result[0].role).toBe(ProjectMemberRole.OWNER);
    expect(result[0].taskProgress).toEqual({ done: 2, total: 4 });
    expect(result[1].role).toBe(ProjectMemberRole.OWNER);
  });

  it('findAllForUser as member', async () => {
    const qb = {
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      setParameter: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      addGroupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([
        {
          project_id: baseProject.id,
          project_title: baseProject.title,
          project_description: baseProject.description,
          project_created_at: baseProject.createdAt.toISOString(),
          member_role: ProjectMemberRole.MEMBER,
          task_total: '3',
          task_done: '1',
        },
      ]),
    };
    projectRepository.createQueryBuilder?.mockReturnValue(qb);

    const result = await service.findAllForUser(userId);

    expect(result).toHaveLength(1);
    expect(result[0].role).toBe(ProjectMemberRole.MEMBER);
  });

  it('findAllForUser no projects', async () => {
    const qb = {
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      setParameter: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      addGroupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([]),
    };
    projectRepository.createQueryBuilder?.mockReturnValue(qb);

    const result = await service.findAllForUser(userId);

    expect(result).toEqual([]);
  });

  it('findOne member access', async () => {
    memberRepository.findOne?.mockResolvedValue({
      role: ProjectMemberRole.MEMBER,
    });
    projectRepository.findOne?.mockResolvedValue(baseProject);
    mockTaskProgressQueryBuilder({ total: '5', done: '3' });

    const result = await service.findOne(projectId, userId);

    expect(result.project).toEqual(baseProject);
    expect(result.role).toBe(ProjectMemberRole.MEMBER);
    expect(result.taskProgress).toEqual({ done: 3, total: 5 });
  });

  it('findOne non-member', async () => {
    memberRepository.findOne?.mockResolvedValue(null);

    await expect(service.findOne(projectId, userId)).rejects.toEqual(
      new NotFoundException('Project not found'),
    );
  });

  it('update title change', async () => {
    projectRepository.findOne?.mockResolvedValue({ ...baseProject });
    projectRepository.save?.mockImplementation((project: Project) =>
      Promise.resolve(project),
    );
    mockTaskProgressQueryBuilder({ total: '2', done: '1' });

    const result = await service.update(projectId, userId, {
      title: 'Renamed',
    });

    expect(projectRepository.save).toHaveBeenCalled();
    expect(result.project.title).toBe('Renamed');
    expect(result.role).toBe(ProjectMemberRole.OWNER);
  });

  it('update with weights assigns weight columns before save', async () => {
    projectRepository.findOne?.mockResolvedValue({ ...baseProject });
    projectRepository.save?.mockImplementation((project: Project) =>
      Promise.resolve(project),
    );
    mockTaskProgressQueryBuilder({ total: '2', done: '1' });

    await service.update(projectId, userId, {
      weights: { urgency: 0.6, criticality: 0.2, dependencies: 0.2 },
    });

    expect(projectRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        weightUrgency: 0.6,
        weightCriticality: 0.2,
        weightDependencies: 0.2,
      }),
    );
  });

  it('update with weights calls recalculateForProject exactly once with correct projectId', async () => {
    projectRepository.findOne?.mockResolvedValue({ ...baseProject });
    projectRepository.save?.mockImplementation((project: Project) =>
      Promise.resolve(project),
    );
    mockTaskProgressQueryBuilder({ total: '2', done: '1' });

    await service.update(projectId, userId, {
      weights: { urgency: 0.6, criticality: 0.2, dependencies: 0.2 },
    });

    expect(priorityService.recalculateForProject).toHaveBeenCalledTimes(1);
    expect(priorityService.recalculateForProject).toHaveBeenCalledWith(
      projectId,
    );
  });

  it('update without weights does not call recalculateForProject', async () => {
    projectRepository.findOne?.mockResolvedValue({ ...baseProject });
    projectRepository.save?.mockImplementation((project: Project) =>
      Promise.resolve(project),
    );
    mockTaskProgressQueryBuilder({ total: '2', done: '1' });

    await service.update(projectId, userId, { title: 'Only title' });

    expect(priorityService.recalculateForProject).not.toHaveBeenCalled();
  });

  it('update without weights does not mutate weight columns', async () => {
    projectRepository.findOne?.mockResolvedValue({ ...baseProject });
    projectRepository.save?.mockImplementation((project: Project) =>
      Promise.resolve(project),
    );
    mockTaskProgressQueryBuilder({ total: '2', done: '1' });

    await service.update(projectId, userId, { title: 'No weights' });

    expect(projectRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        weightUrgency: baseProject.weightUrgency,
        weightCriticality: baseProject.weightCriticality,
        weightDependencies: baseProject.weightDependencies,
      }),
    );
  });

  it('delete success', async () => {
    projectRepository.findOne?.mockResolvedValue(baseProject);
    projectRepository.remove?.mockResolvedValue(baseProject);

    await service.delete(projectId, userId);

    expect(projectRepository.remove).toHaveBeenCalledTimes(1);
  });

  it('joinByInviteCode success', async () => {
    projectRepository.findOne?.mockResolvedValue(baseProject);
    memberRepository.findOne?.mockResolvedValue(null);
    memberRepository.create?.mockReturnValue({ id: 'member-1' });
    memberRepository.save?.mockResolvedValue({ id: 'member-1' });
    mockTaskProgressQueryBuilder({ total: '6', done: '4' });

    const result = await service.joinByInviteCode(
      'user-2',
      baseProject.inviteCode,
    );

    expect(memberRepository.save).toHaveBeenCalledTimes(1);
    expect(result.project).toEqual(baseProject);
    expect(result.role).toBe(ProjectMemberRole.MEMBER);
    expect(result.taskProgress).toEqual({ done: 4, total: 6 });
  });

  it('joinByInviteCode invalid code', async () => {
    projectRepository.findOne?.mockResolvedValue(null);

    await expect(service.joinByInviteCode('user-2', 'BADCODE')).rejects.toEqual(
      new NotFoundException('Invalid invite code'),
    );
  });

  it('joinByInviteCode already member', async () => {
    projectRepository.findOne?.mockResolvedValue(baseProject);
    memberRepository.findOne?.mockResolvedValue({
      id: 'member-existing',
    });

    await expect(
      service.joinByInviteCode('user-2', baseProject.inviteCode),
    ).rejects.toEqual(
      new ConflictException('Already a member of this project'),
    );
  });

  it('getInviteCode owner', async () => {
    projectRepository.findOne?.mockResolvedValue(baseProject);

    const inviteCode = await service.getInviteCode(projectId, userId);

    expect(inviteCode).toBe(baseProject.inviteCode);
  });
});
