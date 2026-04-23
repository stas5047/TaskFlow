import 'reflect-metadata';
import * as bcrypt from 'bcrypt';
import { DataSource, In } from 'typeorm';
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

const SEED_EMAILS = [
  'user1@example.com',
  'user2@example.com',
  'user3@example.com',
];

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

    const existingUsers = await userRepository.find({
      where: { email: In(SEED_EMAILS) },
    });
    const existingUserIds = existingUsers.map((user) => user.id);

    if (existingUserIds.length > 0) {
      await projectRepository.delete({ ownerId: In(existingUserIds) });
      await userRepository.delete({ email: In(SEED_EMAILS) });
    }

    const passwordHash = await bcrypt.hash('password123', 12);

    const [user1, user2, user3] = await userRepository.save(
      userRepository.create([
        { name: 'User One', email: 'user1@example.com', passwordHash },
        { name: 'User Two', email: 'user2@example.com', passwordHash },
        { name: 'User Three', email: 'user3@example.com', passwordHash },
      ]),
    );

    const [project1, project2] = await projectRepository.save(
      projectRepository.create([
        {
          title: 'Alpha Project',
          description: null,
          ownerId: user1.id,
          inviteCode: nanoid(10),
          weightUrgency: 0.5,
          weightCriticality: 0.3,
          weightDependencies: 0.2,
        },
        {
          title: 'Beta Project',
          description: null,
          ownerId: user1.id,
          inviteCode: nanoid(10),
          weightUrgency: 0.5,
          weightCriticality: 0.3,
          weightDependencies: 0.2,
        },
      ]),
    );

    await memberRepository.save(
      memberRepository.create([
        {
          projectId: project1.id,
          userId: user1.id,
          role: ProjectMemberRole.OWNER,
        },
        {
          projectId: project1.id,
          userId: user2.id,
          role: ProjectMemberRole.MEMBER,
        },
        {
          projectId: project2.id,
          userId: user1.id,
          role: ProjectMemberRole.OWNER,
        },
        {
          projectId: project2.id,
          userId: user3.id,
          role: ProjectMemberRole.MEMBER,
        },
      ]),
    );

    const now = new Date();
    const [, task2, task3, task4, task5, , task7, task8, task9, task10] =
      await taskRepository.save(
        taskRepository.create([
          {
            projectId: project1.id,
            title: 'Design UI',
            description: null,
            status: TaskStatus.TODO,
            deadline: addDays(now, 5),
            assigneeId: null,
            criticality: 5,
          },
          {
            projectId: project1.id,
            title: 'Setup DB',
            description: null,
            status: TaskStatus.DONE,
            deadline: addDays(now, 2),
            assigneeId: user2.id,
            criticality: 4,
          },
          {
            projectId: project1.id,
            title: 'Write API',
            description: null,
            status: TaskStatus.IN_PROGRESS,
            deadline: addDays(now, 10),
            assigneeId: user1.id,
            criticality: 3,
          },
          {
            projectId: project1.id,
            title: 'Write tests',
            description: null,
            status: TaskStatus.TODO,
            deadline: addDays(now, 20),
            assigneeId: user2.id,
            criticality: 3,
          },
          {
            projectId: project1.id,
            title: 'Deploy staging',
            description: null,
            status: TaskStatus.TODO,
            deadline: null,
            assigneeId: null,
            criticality: 2,
          },
          {
            projectId: project1.id,
            title: 'Code review',
            description: null,
            status: TaskStatus.TODO,
            deadline: addDays(now, -2),
            assigneeId: user2.id,
            criticality: 1,
          },
          {
            projectId: project2.id,
            title: 'Init repo',
            description: null,
            status: TaskStatus.DONE,
            deadline: addDays(now, 1),
            assigneeId: user1.id,
            criticality: 5,
          },
          {
            projectId: project2.id,
            title: 'Architecture doc',
            description: null,
            status: TaskStatus.IN_PROGRESS,
            deadline: addDays(now, 7),
            assigneeId: user3.id,
            criticality: 4,
          },
          {
            projectId: project2.id,
            title: 'Security audit',
            description: null,
            status: TaskStatus.TODO,
            deadline: addDays(now, 14),
            assigneeId: null,
            criticality: 5,
          },
          {
            projectId: project2.id,
            title: 'Final report',
            description: null,
            status: TaskStatus.TODO,
            deadline: null,
            assigneeId: user3.id,
            criticality: 2,
          },
        ]),
      );

    await taskDependencyRepository.save(
      taskDependencyRepository.create([
        { taskId: task3.id, dependsOnTaskId: task2.id },
        { taskId: task4.id, dependsOnTaskId: task3.id },
        { taskId: task5.id, dependsOnTaskId: task4.id },
        { taskId: task8.id, dependsOnTaskId: task7.id },
        { taskId: task10.id, dependsOnTaskId: task8.id },
        { taskId: task10.id, dependsOnTaskId: task9.id },
      ]),
    );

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
