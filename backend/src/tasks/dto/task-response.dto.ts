import { ApiProperty } from '@nestjs/swagger';
import { TaskStatus } from '../enums/task-status.enum';

export class AssigneeDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class DependsOnDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;
}

export class TaskResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty({ enum: TaskStatus })
  status: TaskStatus;

  @ApiProperty({ nullable: true })
  deadline: string | null;

  @ApiProperty({ type: () => AssigneeDto, nullable: true })
  assignee: AssigneeDto | null;

  @ApiProperty()
  criticality: number;

  @ApiProperty()
  priorityScore: number;

  @ApiProperty({ type: () => DependsOnDto, isArray: true })
  dependsOn: DependsOnDto[];

  @ApiProperty()
  createdAt: string;
}
