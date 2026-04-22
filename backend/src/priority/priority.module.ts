import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Project } from '../projects/entities/project.entity';
import { Task } from '../tasks/entities/task.entity';
import { PriorityService } from './priority.service';

@Module({
  imports: [TypeOrmModule.forFeature([Task, Project])],
  providers: [PriorityService],
  exports: [PriorityService],
})
export class PriorityModule {}
