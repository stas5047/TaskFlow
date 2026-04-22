import { ApiProperty } from '@nestjs/swagger';
import { ProjectMemberRole } from '../enums/project-member-role.enum';

export class ProjectMemberSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ enum: ProjectMemberRole })
  role: ProjectMemberRole;
}
