import {
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ExecutionContext } from '@nestjs/common/interfaces';
import { Reflector } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { Repository } from 'typeorm';
import { ProjectMember } from '../../projects/entities/project-member.entity';
import { ProjectMemberRole } from '../../projects/enums/project-member-role.enum';
import { ProjectRoleGuard } from './project-role.guard';

type MockProjectMemberRepository = Partial<
  Record<keyof Repository<ProjectMember>, jest.Mock>
>;

describe('ProjectRoleGuard', () => {
  let guard: ProjectRoleGuard;
  let reflector: { get: jest.Mock };
  let memberRepository: MockProjectMemberRepository;

  const createExecutionContext = (
    request: { user?: { userId?: string }; params?: { id?: string } },
    handler: () => unknown = () => undefined,
  ): ExecutionContext =>
    ({
      getHandler: () => handler,
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    }) as unknown as ExecutionContext;

  beforeEach(async () => {
    reflector = {
      get: jest.fn(),
    };
    memberRepository = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectRoleGuard,
        {
          provide: Reflector,
          useValue: reflector,
        },
        {
          provide: getRepositoryToken(ProjectMember),
          useValue: memberRepository,
        },
      ],
    }).compile();

    guard = module.get<ProjectRoleGuard>(ProjectRoleGuard);
  });

  it('No @Roles() metadata', async () => {
    reflector.get.mockReturnValue(undefined);
    const context = createExecutionContext({
      user: { userId: 'user-1' },
      params: { id: 'project-1' },
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(memberRepository.findOne).not.toHaveBeenCalled();
  });

  it('OWNER required, user is OWNER', async () => {
    reflector.get.mockReturnValue([ProjectMemberRole.OWNER]);
    memberRepository.findOne?.mockResolvedValue({
      role: ProjectMemberRole.OWNER,
    });
    const context = createExecutionContext({
      user: { userId: 'user-1' },
      params: { id: 'project-1' },
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('OWNER required, user is MEMBER', async () => {
    reflector.get.mockReturnValue([ProjectMemberRole.OWNER]);
    memberRepository.findOne?.mockResolvedValue({
      role: ProjectMemberRole.MEMBER,
    });
    const context = createExecutionContext({
      user: { userId: 'user-1' },
      params: { id: 'project-1' },
    });

    await expect(guard.canActivate(context)).rejects.toEqual(
      new ForbiddenException('Insufficient role'),
    );
  });

  it('OWNER or MEMBER required, user is MEMBER', async () => {
    reflector.get.mockReturnValue([
      ProjectMemberRole.OWNER,
      ProjectMemberRole.MEMBER,
    ]);
    memberRepository.findOne?.mockResolvedValue({
      role: ProjectMemberRole.MEMBER,
    });
    const context = createExecutionContext({
      user: { userId: 'user-1' },
      params: { id: 'project-1' },
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('User not in project_members', async () => {
    reflector.get.mockReturnValue([ProjectMemberRole.MEMBER]);
    memberRepository.findOne?.mockResolvedValue(null);
    const context = createExecutionContext({
      user: { userId: 'user-1' },
      params: { id: 'project-1' },
    });

    await expect(guard.canActivate(context)).rejects.toEqual(
      new NotFoundException('Project not found'),
    );
  });

  it('No params.id on request', async () => {
    reflector.get.mockReturnValue([ProjectMemberRole.OWNER]);
    const context = createExecutionContext({
      user: { userId: 'user-1' },
      params: {},
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(memberRepository.findOne).not.toHaveBeenCalled();
  });

  it('missing user throws UnauthorizedException', async () => {
    reflector.get.mockReturnValue([ProjectMemberRole.OWNER]);
    const context = createExecutionContext({
      params: { id: 'project-1' },
    });

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
