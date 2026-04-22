import { ApiProperty } from '@nestjs/swagger';
import { ProjectMemberSummaryDto } from './project-member-summary.dto';
import { ProjectSummaryDto, TaskProgressDto } from './project-summary.dto';

export class ProjectWeightsDto {
  @ApiProperty()
  urgency: number;

  @ApiProperty()
  criticality: number;

  @ApiProperty()
  dependencies: number;
}

export class ProjectDetailDto extends ProjectSummaryDto {
  @ApiProperty({ type: TaskProgressDto })
  declare taskProgress: TaskProgressDto;

  @ApiProperty({ required: false })
  inviteCode?: string;

  @ApiProperty({ type: ProjectWeightsDto })
  weights: ProjectWeightsDto;

  @ApiProperty({ type: () => ProjectMemberSummaryDto, isArray: true })
  members: ProjectMemberSummaryDto[];
}
