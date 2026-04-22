import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProjectRoleGuard } from '../common/guards/project-role.guard';
import { PriorityModule } from '../priority/priority.module';
import { ProjectMember } from '../projects/entities/project-member.entity';
import { Project } from '../projects/entities/project.entity';
import { TaskDependency } from './entities/task-dependency.entity';
import { Task } from './entities/task.entity';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Task, TaskDependency, Project, ProjectMember]),
    PriorityModule,
  ],
  providers: [TasksService, ProjectRoleGuard],
  controllers: [TasksController],
  exports: [TypeOrmModule],
})
export class TasksModule {}
