import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskDependency } from './entities/task-dependency.entity';
import { Task } from './entities/task.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Task, TaskDependency])],
  exports: [TypeOrmModule],
})
export class TasksModule {}
