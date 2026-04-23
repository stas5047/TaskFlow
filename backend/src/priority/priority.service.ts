import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from '../projects/entities/project.entity';
import { Task } from '../tasks/entities/task.entity';

@Injectable()
export class PriorityService {
  constructor(
    /* istanbul ignore next */
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    /* istanbul ignore next */
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
  ) {}

  calculateScore(
    task: { deadline: Date | null; criticality: number },
    dependentCount: number,
    maxDependentCount: number,
    weights: {
      weightUrgency: number;
      weightCriticality: number;
      weightDependencies: number;
    },
  ): number {
    let urgency = 0;

    if (task.deadline !== null) {
      const daysUntilDeadline =
        (task.deadline.getTime() - Date.now()) / 86_400_000;
      urgency =
        daysUntilDeadline < 0 ? 1 : Math.max(0, 1 - daysUntilDeadline / 30);
    }

    const criticality = task.criticality * 0.2;
    const dependencies = dependentCount / Math.max(1, maxDependentCount);

    return (
      weights.weightUrgency * urgency +
      weights.weightCriticality * criticality +
      weights.weightDependencies * dependencies
    );
  }

  async recalculateForProject(projectId: string): Promise<void> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const tasks = await this.taskRepository.find({
      where: { projectId },
      relations: ['dependents'],
    });
    const maxDependentCount = Math.max(
      0,
      ...tasks.map((t) => t.dependents.length),
    );

    tasks.forEach((task) => {
      task.priorityScore = this.calculateScore(
        task,
        task.dependents.length,
        maxDependentCount,
        project,
      );
    });

    await this.taskRepository.save(tasks);
  }
}
