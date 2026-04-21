import { ApiProperty } from '@nestjs/swagger';

export class TaskProgressDto {
  @ApiProperty()
  done: number;

  @ApiProperty()
  total: number;
}

export class ProjectSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty({ enum: ['owner', 'member'] })
  role: 'owner' | 'member';

  @ApiProperty({ type: TaskProgressDto })
  taskProgress: TaskProgressDto;

  @ApiProperty()
  createdAt: string;
}
