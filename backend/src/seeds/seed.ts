import 'reflect-metadata';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { PriorityService } from '../priority/priority.service';
import { ProjectMember } from '../projects/entities/project-member.entity';
import { Project } from '../projects/entities/project.entity';
import { ProjectMemberRole } from '../projects/enums/project-member-role.enum';
import { TaskDependency } from '../tasks/entities/task-dependency.entity';
import { Task } from '../tasks/entities/task.entity';
import { TaskStatus } from '../tasks/enums/task-status.enum';
import { User } from '../users/entities/user.entity';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { nanoid } = require('nanoid') as { nanoid: (size?: number) => string };

const DAY_MS = 86_400_000;

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * DAY_MS);
}

async function runSeed(): Promise<void> {
  const dataSource = new DataSource({
    type: 'postgres',
    host: requiredEnv('DB_HOST'),
    port: parseInt(requiredEnv('DB_PORT'), 10),
    username: requiredEnv('DB_USER'),
    password: requiredEnv('DB_PASSWORD'),
    database: requiredEnv('DB_NAME'),
    entities: [
      User,
      RefreshToken,
      Project,
      ProjectMember,
      Task,
      TaskDependency,
    ],
    synchronize: false,
    migrationsRun: false,
  });

  await dataSource.initialize();

  try {
    const userRepository = dataSource.getRepository(User);
    const projectRepository = dataSource.getRepository(Project);
    const memberRepository = dataSource.getRepository(ProjectMember);
    const taskRepository = dataSource.getRepository(Task);
    const taskDependencyRepository = dataSource.getRepository(TaskDependency);

    const passwordHash = await bcrypt.hash('password123', 12);
    async function ensureUser(name: string, email: string): Promise<User> {
      const existing = await userRepository.findOne({ where: { email } });
      if (existing) return existing;
      return userRepository.save(userRepository.create({ name, email, passwordHash }));
    }

    async function ensureProject(title: string, ownerId: string): Promise<Project> {
      const existing = await projectRepository.findOne({ where: { title, ownerId } });
      if (existing) return existing;
      return projectRepository.save(
        projectRepository.create({
          title,
          description: null,
          ownerId,
          inviteCode: nanoid(10),
          weightUrgency: 0.5,
          weightCriticality: 0.3,
          weightDependencies: 0.2,
        }),
      );
    }

    async function ensureMember(projectId: string, userId: string, role: ProjectMemberRole): Promise<void> {
      const existing = await memberRepository.findOne({ where: { projectId, userId } });
      if (existing) return;
      await memberRepository.save(memberRepository.create({ projectId, userId, role }));
    }

    async function ensureTask(input: {
      projectId: string;
      title: string;
      status: TaskStatus;
      deadline: Date | null;
      assigneeId: string | null;
      criticality: number;
    }): Promise<Task> {
      const existing = await taskRepository.findOne({ where: { projectId: input.projectId, title: input.title } });
      if (existing) return existing;
      return taskRepository.save(
        taskRepository.create({
          projectId: input.projectId,
          title: input.title,
          description: null,
          status: input.status,
          deadline: input.deadline,
          assigneeId: input.assigneeId,
          criticality: input.criticality,
        }),
      );
    }

    async function ensureDependency(taskId: string, dependsOnTaskId: string): Promise<void> {
      const existing = await taskDependencyRepository.findOne({ where: { taskId, dependsOnTaskId } });
      if (existing) return;
      await taskDependencyRepository.save(taskDependencyRepository.create({ taskId, dependsOnTaskId }));
    }

    const [user1, user2, user3] = await Promise.all([
      ensureUser('User One', 'user1@example.com'),
      ensureUser('User Two', 'user2@example.com'),
      ensureUser('User Three', 'user3@example.com'),
    ]);

    const [project1, project2] = await Promise.all([
      ensureProject('Alpha Project', user1.id),
      ensureProject('Beta Project', user1.id),
    ]);

    await Promise.all([
      ensureMember(project1.id, user1.id, ProjectMemberRole.OWNER),
      ensureMember(project1.id, user2.id, ProjectMemberRole.MEMBER),
      ensureMember(project2.id, user1.id, ProjectMemberRole.OWNER),
      ensureMember(project2.id, user3.id, ProjectMemberRole.MEMBER),
    ]);

    const now = new Date();
    await ensureTask({
      projectId: project1.id,
      title: 'Design UI',
      status: TaskStatus.TODO,
      deadline: addDays(now, 5),
      assigneeId: null,
      criticality: 5,
    });
    const task2 = await ensureTask({
      projectId: project1.id,
      title: 'Setup DB',
      status: TaskStatus.DONE,
      deadline: addDays(now, 2),
      assigneeId: user2.id,
      criticality: 4,
    });
    const task3 = await ensureTask({
      projectId: project1.id,
      title: 'Write API',
      status: TaskStatus.IN_PROGRESS,
      deadline: addDays(now, 10),
      assigneeId: user1.id,
      criticality: 3,
    });
    const task4 = await ensureTask({
      projectId: project1.id,
      title: 'Write tests',
      status: TaskStatus.TODO,
      deadline: addDays(now, 20),
      assigneeId: user2.id,
      criticality: 3,
    });
    const task5 = await ensureTask({
      projectId: project1.id,
      title: 'Deploy staging',
      status: TaskStatus.TODO,
      deadline: null,
      assigneeId: null,
      criticality: 2,
    });
    await ensureTask({
      projectId: project1.id,
      title: 'Code review',
      status: TaskStatus.TODO,
      deadline: addDays(now, -2),
      assigneeId: user2.id,
      criticality: 1,
    });
    const task7 = await ensureTask({
      projectId: project2.id,
      title: 'Init repo',
      status: TaskStatus.DONE,
      deadline: addDays(now, 1),
      assigneeId: user1.id,
      criticality: 5,
    });
    const task8 = await ensureTask({
      projectId: project2.id,
      title: 'Architecture doc',
      status: TaskStatus.IN_PROGRESS,
      deadline: addDays(now, 7),
      assigneeId: user3.id,
      criticality: 4,
    });
    const task9 = await ensureTask({
      projectId: project2.id,
      title: 'Security audit',
      status: TaskStatus.TODO,
      deadline: addDays(now, 14),
      assigneeId: null,
      criticality: 5,
    });
    const task10 = await ensureTask({
      projectId: project2.id,
      title: 'Final report',
      status: TaskStatus.TODO,
      deadline: null,
      assigneeId: user3.id,
      criticality: 2,
    });

    await ensureDependency(task3.id, task2.id);
    await ensureDependency(task4.id, task3.id);
    await ensureDependency(task5.id, task4.id);
    await ensureDependency(task8.id, task7.id);
    await ensureDependency(task10.id, task8.id);
    await ensureDependency(task10.id, task9.id);

    const priorityService = new PriorityService(
      taskRepository,
      projectRepository,
    );
    await priorityService.recalculateForProject(project1.id);
    await priorityService.recalculateForProject(project2.id);
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

void runSeed().catch((error: unknown) => {
  const message =
    error instanceof Error ? (error.stack ?? error.message) : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});
