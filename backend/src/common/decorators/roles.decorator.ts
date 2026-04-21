import { SetMetadata } from '@nestjs/common';
import { ProjectMemberRole } from '../../projects/enums/project-member-role.enum';

export const ROLES_KEY = 'project_roles';
export const Roles = (...roles: ProjectMemberRole[]) =>
  SetMetadata(ROLES_KEY, roles);
