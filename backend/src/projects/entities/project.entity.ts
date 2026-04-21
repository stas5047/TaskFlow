import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Task } from '../../tasks/entities/task.entity';
import { ProjectMember } from './project-member.entity';

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', unique: true, name: 'invite_code' })
  inviteCode: string;

  @Column({ type: 'uuid', name: 'owner_id' })
  ownerId: string;

  @Column({ type: 'float', default: 0.5, name: 'weight_urgency' })
  weightUrgency: number;

  @Column({ type: 'float', default: 0.3, name: 'weight_criticality' })
  weightCriticality: number;

  @Column({ type: 'float', default: 0.2, name: 'weight_dependencies' })
  weightDependencies: number;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.projects, {
    onDelete: 'RESTRICT',
    eager: false,
  })
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @OneToMany(() => ProjectMember, (projectMember) => projectMember.project, {
    eager: false,
  })
  members: ProjectMember[];

  @OneToMany(() => Task, (task) => task.project, { eager: false })
  tasks: Task[];
}
