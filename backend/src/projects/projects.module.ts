import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProjectRoleGuard } from '../common/guards/project-role.guard';
import { PriorityModule } from '../priority/priority.module';
import { Task } from '../tasks/entities/task.entity';
import { ProjectsController } from './projects.controller';
import { ProjectMember } from './entities/project-member.entity';
import { Project } from './entities/project.entity';
import { ProjectsService } from './projects.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Project, ProjectMember, Task]),
    PriorityModule,
  ],
  providers: [ProjectsService, ProjectRoleGuard],
  controllers: [ProjectsController],
  exports: [ProjectsService, ProjectRoleGuard, TypeOrmModule],
})
export class ProjectsModule {}
