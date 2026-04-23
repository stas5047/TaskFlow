import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { ObjectLiteral, Repository } from 'typeorm';
import { Project } from '../projects/entities/project.entity';
import { Task } from '../tasks/entities/task.entity';
import { PriorityService } from './priority.service';

type MockRepository<T extends ObjectLiteral> = Partial<
  Record<keyof Repository<T>, jest.Mock>
>;

describe('PriorityService', () => {
  let service: PriorityService;
  let taskRepository: MockRepository<Task>;
  let projectRepository: MockRepository<Project>;

  beforeEach(async () => {
    taskRepository = {
      find: jest.fn(),
      save: jest.fn(),
    };
    projectRepository = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PriorityService,
        {
          provide: getRepositoryToken(Task),
          useValue: taskRepository,
        },
        {
          provide: getRepositoryToken(Project),
          useValue: projectRepository,
        },
      ],
    }).compile();

    service = module.get<PriorityService>(PriorityService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const weights = {
    weightUrgency: 0.5,
    weightCriticality: 0.3,
    weightDependencies: 0.2,
  };

  it('loads PriorityService module with Reflect decorator helpers enabled', () => {
    const originalReflect = globalThis.Reflect;
    const testReflect = { ...originalReflect } as typeof Reflect;
    testReflect.decorate = ((decorators: ClassDecorator[], target: Function) => {
      let result: Function = target;

      for (let i = decorators.length - 1; i >= 0; i -= 1) {
        const decorator = decorators[i];
        const decorated = decorator?.(result);
        result = (decorated ?? result) as Function;
      }

      return result;
    }) as typeof Reflect.decorate;
    testReflect.metadata = (() => () => undefined) as typeof Reflect.metadata;

    jest.resetModules();
    globalThis.Reflect = testReflect;

    try {
      jest.isolateModules(() => {
        const reloaded = jest.requireActual<{
          PriorityService: unknown;
        }>('./priority.service');

        expect(reloaded.PriorityService).toBeDefined();
      });
    } finally {
      globalThis.Reflect = originalReflect;
    }
  });

  it('calculateScore: deadline null gives urgency 0', () => {
    const score = service.calculateScore(
      { deadline: null, criticality: 3 },
      0,
      0,
      weights,
    );

    expect(score).toBeCloseTo(0.18);
  });

  it('calculateScore: future deadline at 15 days gives urgency 0.5', () => {
    const now = new Date('2026-04-23T00:00:00.000Z').getTime();
    jest.spyOn(Date, 'now').mockReturnValue(now);

    const score = service.calculateScore(
      { deadline: new Date(now + 15 * 86_400_000), criticality: 3 },
      0,
      1,
      weights,
    );

    expect(score).toBeCloseTo(0.43);
  });

  it('calculateScore: past deadline gives urgency 1', () => {
    const now = new Date('2026-04-23T00:00:00.000Z').getTime();
    jest.spyOn(Date, 'now').mockReturnValue(now);

    const score = service.calculateScore(
      { deadline: new Date(now - 1 * 86_400_000), criticality: 3 },
      0,
      1,
      weights,
    );

    expect(score).toBeCloseTo(0.68);
  });

  it('calculateScore: exactly 30 days gives urgency 0', () => {
    const now = new Date('2026-04-23T00:00:00.000Z').getTime();
    jest.spyOn(Date, 'now').mockReturnValue(now);

    const score = service.calculateScore(
      { deadline: new Date(now + 30 * 86_400_000), criticality: 3 },
      0,
      1,
      weights,
    );

    expect(score).toBeCloseTo(0.18);
  });

  it.each([
    [1, 0.2],
    [2, 0.4],
    [3, 0.6],
    [4, 0.8],
    [5, 1.0],
  ])(
    'calculateScore: criticality %d mapped to C=%p',
    (criticality: number, expectedC: number) => {
      const score = service.calculateScore(
        { deadline: null, criticality },
        0,
        1,
        {
          weightUrgency: 0,
          weightCriticality: 1,
          weightDependencies: 0,
        },
      );

      expect(score).toBeCloseTo(expectedC);
    },
  );

  it('calculateScore: dependentCount=0 and max=0 gives dependencies 0', () => {
    const score = service.calculateScore(
      { deadline: null, criticality: 1 },
      0,
      0,
      {
        weightUrgency: 0,
        weightCriticality: 0,
        weightDependencies: 1,
      },
    );

    expect(score).toBe(0);
  });

  it('calculateScore: dependentCount=2 and max=4 gives dependencies 0.5', () => {
    const score = service.calculateScore(
      { deadline: null, criticality: 1 },
      2,
      4,
      {
        weightUrgency: 0,
        weightCriticality: 0,
        weightDependencies: 1,
      },
    );

    expect(score).toBeCloseTo(0.5);
  });

  it('calculateScore: dependentCount=max gives dependencies 1', () => {
    const score = service.calculateScore(
      { deadline: null, criticality: 1 },
      3,
      3,
      {
        weightUrgency: 0,
        weightCriticality: 0,
        weightDependencies: 1,
      },
    );

    expect(score).toBe(1);
  });

  it('calculateScore: formula uses configured weights', () => {
    const now = new Date('2026-04-23T00:00:00.000Z').getTime();
    jest.spyOn(Date, 'now').mockReturnValue(now);

    const score = service.calculateScore(
      { deadline: new Date(now + 15 * 86_400_000), criticality: 3 },
      2,
      4,
      weights,
    );

    expect(score).toBeCloseTo(0.53);
  });

  it('recalculateForProject throws when project does not exist', async () => {
    projectRepository.findOne?.mockResolvedValue(null);

    await expect(
      service.recalculateForProject('project-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('recalculateForProject recalculates and saves tasks', async () => {
    const now = new Date('2026-04-23T00:00:00.000Z').getTime();
    jest.spyOn(Date, 'now').mockReturnValue(now);

    projectRepository.findOne?.mockResolvedValue({
      id: 'project-1',
      weightUrgency: 0.5,
      weightCriticality: 0.3,
      weightDependencies: 0.2,
    });
    taskRepository.find?.mockResolvedValue([
      {
        id: 'task-a',
        projectId: 'project-1',
        deadline: null,
        criticality: 3,
        dependents: [{ taskId: 'task-b', dependsOnTaskId: 'task-a' }],
      },
      {
        id: 'task-b',
        projectId: 'project-1',
        deadline: new Date(now + 10 * 86_400_000),
        criticality: 5,
        dependents: [],
      },
    ]);
    taskRepository.save?.mockResolvedValue([]);

    await service.recalculateForProject('project-1');

    expect(taskRepository.save).toHaveBeenCalledTimes(1);
    expect(taskRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ id: 'task-a', priorityScore: 0.38 }),
        expect.objectContaining({
          id: 'task-b',
          priorityScore: 0.6333333333333333,
        }),
      ]),
    );
  });

  it('recalculateForProject with no tasks saves empty array', async () => {
    projectRepository.findOne?.mockResolvedValue({
      id: 'project-1',
      weightUrgency: 0.5,
      weightCriticality: 0.3,
      weightDependencies: 0.2,
    });
    taskRepository.find?.mockResolvedValue([]);
    taskRepository.save?.mockResolvedValue([]);

    await service.recalculateForProject('project-1');

    expect(taskRepository.save).toHaveBeenCalledWith([]);
  });
});
