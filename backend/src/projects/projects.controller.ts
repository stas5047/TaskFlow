import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ProjectRoleGuard } from '../common/guards/project-role.guard';
import { CreateProjectDto } from './dto/create-project.dto';
import { InviteCodeResponseDto } from './dto/invite-code-response.dto';
import { JoinProjectDto } from './dto/join-project.dto';
import { ProjectDetailDto } from './dto/project-detail.dto';
import { ProjectMemberSummaryDto } from './dto/project-member-summary.dto';
import { ProjectSummaryDto } from './dto/project-summary.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project } from './entities/project.entity';
import { ProjectMemberRole } from './enums/project-member-role.enum';
import { ProjectsService } from './projects.service';

@ApiTags('projects')
@ApiBearerAuth()
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: ProjectSummaryDto, isArray: true })
  async findAll(
    @Req() req: Request & { user: { userId: string } },
  ): Promise<ProjectSummaryDto[]> {
    const projects = await this.projectsService.findAllForUser(req.user.userId);
    return projects.map((item) =>
      this.toSummaryDto(item.project, item.role, item.taskProgress),
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: ProjectDetailDto })
  async create(
    @Body() dto: CreateProjectDto,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<ProjectDetailDto> {
    const created = await this.projectsService.create(req.user.userId, dto);
    const members = await this.projectsService.getMembers(created.project.id);
    return this.toDetailDto(
      created.project,
      created.role,
      created.taskProgress,
      members,
    );
  }

  @Post('join')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: ProjectDetailDto })
  @ApiNotFoundResponse({ description: 'Invalid invite code' })
  async join(
    @Body() dto: JoinProjectDto,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<ProjectDetailDto> {
    const joined = await this.projectsService.joinByInviteCode(
      req.user.userId,
      dto.inviteCode,
    );
    const members = await this.projectsService.getMembers(joined.project.id);
    return this.toDetailDto(
      joined.project,
      joined.role,
      joined.taskProgress,
      members,
    );
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, ProjectRoleGuard)
  @Roles(ProjectMemberRole.OWNER, ProjectMemberRole.MEMBER)
  @ApiOkResponse({ type: ProjectDetailDto })
  @ApiNotFoundResponse({ description: 'Project not found' })
  @ApiForbiddenResponse({ description: 'Insufficient role' })
  async findOne(
    @Param('id') projectId: string,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<ProjectDetailDto> {
    const found = await this.projectsService.findOne(
      projectId,
      req.user.userId,
    );
    const members = await this.projectsService.getMembers(projectId);
    return this.toDetailDto(
      found.project,
      found.role,
      found.taskProgress,
      members,
    );
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, ProjectRoleGuard)
  @Roles(ProjectMemberRole.OWNER)
  @ApiOkResponse({ type: ProjectDetailDto })
  @ApiNotFoundResponse({ description: 'Project not found' })
  @ApiForbiddenResponse({ description: 'Insufficient role' })
  async update(
    @Param('id') projectId: string,
    @Body() dto: UpdateProjectDto,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<ProjectDetailDto> {
    const updated = await this.projectsService.update(
      projectId,
      req.user.userId,
      dto,
    );
    const members = await this.projectsService.getMembers(projectId);
    return this.toDetailDto(
      updated.project,
      updated.role,
      updated.taskProgress,
      members,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, ProjectRoleGuard)
  @Roles(ProjectMemberRole.OWNER)
  @ApiNoContentResponse({ description: 'Project deleted' })
  @ApiNotFoundResponse({ description: 'Project not found' })
  @ApiForbiddenResponse({ description: 'Insufficient role' })
  async delete(
    @Param('id') projectId: string,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<void> {
    await this.projectsService.delete(projectId, req.user.userId);
  }

  @Get(':id/invite-code')
  @UseGuards(JwtAuthGuard, ProjectRoleGuard)
  @Roles(ProjectMemberRole.OWNER)
  @ApiOkResponse({ type: InviteCodeResponseDto })
  @ApiNotFoundResponse({ description: 'Project not found' })
  @ApiForbiddenResponse({ description: 'Insufficient role' })
  async getInviteCode(
    @Param('id') projectId: string,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<InviteCodeResponseDto> {
    const inviteCode = await this.projectsService.getInviteCode(
      projectId,
      req.user.userId,
    );
    return { inviteCode };
  }

  private toSummaryDto(
    project: Project,
    role: ProjectMemberRole,
    taskProgress: { done: number; total: number },
  ): ProjectSummaryDto {
    return {
      id: project.id,
      title: project.title,
      description: project.description,
      role,
      taskProgress,
      createdAt: project.createdAt.toISOString(),
    };
  }

  private toDetailDto(
    project: Project,
    role: ProjectMemberRole,
    taskProgress: { done: number; total: number },
    members: ProjectMemberSummaryDto[],
  ): ProjectDetailDto {
    return {
      ...this.toSummaryDto(project, role, taskProgress),
      inviteCode:
        role === ProjectMemberRole.OWNER ? project.inviteCode : undefined,
      weights: {
        urgency: project.weightUrgency,
        criticality: project.weightCriticality,
        dependencies: project.weightDependencies,
      },
      members,
    };
  }
}
