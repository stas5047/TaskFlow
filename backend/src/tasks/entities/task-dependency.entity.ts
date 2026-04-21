import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Task } from './task.entity';

@Entity('task_dependencies')
export class TaskDependency {
  @PrimaryColumn({ type: 'uuid', name: 'task_id' })
  taskId: string;

  @PrimaryColumn({ type: 'uuid', name: 'depends_on_task_id' })
  dependsOnTaskId: string;

  @ManyToOne(() => Task, (task) => task.dependencies, {
    onDelete: 'CASCADE',
    eager: false,
  })
  @JoinColumn({ name: 'task_id' })
  task: Task;

  @ManyToOne(() => Task, (task) => task.dependents, {
    onDelete: 'CASCADE',
    eager: false,
  })
  @JoinColumn({ name: 'depends_on_task_id' })
  dependsOnTask: Task;
}
