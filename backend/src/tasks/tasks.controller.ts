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
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ProjectRoleGuard } from '../common/guards/project-role.guard';
import { ProjectMemberRole } from '../projects/enums/project-member-role.enum';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskResponseDto } from './dto/task-response.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

@ApiTags('tasks')
@ApiBearerAuth()
@Controller('projects')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get(':id/tasks')
  @UseGuards(JwtAuthGuard, ProjectRoleGuard)
  @Roles(ProjectMemberRole.OWNER, ProjectMemberRole.MEMBER)
  @ApiOkResponse({ type: TaskResponseDto, isArray: true })
  async findAll(
    @Param('id') projectId: string,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<TaskResponseDto[]> {
    return this.tasksService.findAll(projectId, req.user.userId);
  }

  @Post(':id/tasks')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, ProjectRoleGuard)
  @Roles(ProjectMemberRole.OWNER)
  @ApiCreatedResponse({ type: TaskResponseDto })
  async create(
    @Param('id') projectId: string,
    @Body() dto: CreateTaskDto,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<TaskResponseDto> {
    return this.tasksService.create(projectId, req.user.userId, dto);
  }

  @Get(':id/tasks/:taskId')
  @UseGuards(JwtAuthGuard, ProjectRoleGuard)
  @Roles(ProjectMemberRole.OWNER, ProjectMemberRole.MEMBER)
  @ApiOkResponse({ type: TaskResponseDto })
  @ApiNotFoundResponse({ description: 'Task not found' })
  async findOne(
    @Param('id') projectId: string,
    @Param('taskId') taskId: string,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<TaskResponseDto> {
    return this.tasksService.findOne(projectId, taskId, req.user.userId);
  }

  @Patch(':id/tasks/:taskId')
  @UseGuards(JwtAuthGuard, ProjectRoleGuard)
  @Roles(ProjectMemberRole.OWNER)
  @ApiOkResponse({ type: TaskResponseDto })
  @ApiNotFoundResponse({ description: 'Task not found' })
  async update(
    @Param('id') projectId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<TaskResponseDto> {
    return this.tasksService.update(projectId, taskId, req.user.userId, dto);
  }

  @Delete(':id/tasks/:taskId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, ProjectRoleGuard)
  @Roles(ProjectMemberRole.OWNER)
  @ApiNoContentResponse({ description: 'Task deleted' })
  @ApiNotFoundResponse({ description: 'Task not found' })
  async delete(
    @Param('id') projectId: string,
    @Param('taskId') taskId: string,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<void> {
    await this.tasksService.delete(projectId, taskId, req.user.userId);
  }

  @Patch(':id/tasks/:taskId/status')
  @UseGuards(JwtAuthGuard, ProjectRoleGuard)
  @Roles(ProjectMemberRole.OWNER, ProjectMemberRole.MEMBER)
  @ApiOkResponse({ type: TaskResponseDto })
  @ApiNotFoundResponse({ description: 'Task not found' })
  async updateStatus(
    @Param('id') projectId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskStatusDto,
    @Req() req: Request & { user: { userId: string } },
  ): Promise<TaskResponseDto> {
    return this.tasksService.updateStatus(
      projectId,
      taskId,
      req.user.userId,
      dto,
    );
  }
}
