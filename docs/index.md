# TaskFlow - Documentation Index

## Overview

Full-stack PoC for managing project tasks with automatic priority calculation.

**Stack**: React + Vite (TypeScript) · NestJS · PostgreSQL · Docker Compose  
**Thesis topic**: Development of an Information System for Project Task Management

---

## Documentation

- [Software Requirements Specification (SRS)](SRS.md)
- [Roadmap](ROADMAP.md)

---

## Project Structure

| Path | Description |
|------|-------------|
| [backend/](../backend/) | NestJS REST API application |
| [backend/src/main.ts](../backend/src/main.ts) | Bootstrap: CORS, validation pipe, exception filter, Swagger, port 3000 |
| [backend/src/app.module.ts](../backend/src/app.module.ts) | Root module with `ConfigModule`, `TypeOrmModule`, `HealthModule`, `ProjectsModule`, `TasksModule`, `AuthModule`, `UsersModule` |
| [backend/src/health/health.controller.ts](../backend/src/health/health.controller.ts) | Health check controller (`GET /health`) |
| [backend/src/common/filters/http-exception.filter.ts](../backend/src/common/filters/http-exception.filter.ts) | Global HTTP exception response formatter |
| [backend/src/common/guards/jwt-auth.guard.ts](../backend/src/common/guards/jwt-auth.guard.ts) | Shared JWT guard extending `AuthGuard('jwt')` |
| [backend/src/common/decorators/roles.decorator.ts](../backend/src/common/decorators/roles.decorator.ts) | `@Roles()` decorator and `ROLES_KEY` metadata key for project role checks |
| [backend/src/common/guards/project-role.guard.ts](../backend/src/common/guards/project-role.guard.ts) | Project membership/role guard (`403` for non-members and insufficient role) |
| [backend/src/common/guards/project-role.guard.spec.ts](../backend/src/common/guards/project-role.guard.spec.ts) | Unit tests for `ProjectRoleGuard` behavior |
| [backend/src/auth/auth.module.ts](../backend/src/auth/auth.module.ts) | Auth module wiring: `AuthService`, `TokenService`, `JwtStrategy`, `AuthController`, `JwtModule`, `PassportModule` |
| [backend/src/auth/auth.controller.ts](../backend/src/auth/auth.controller.ts) | Auth endpoints: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` |
| [backend/src/auth/auth.service.ts](../backend/src/auth/auth.service.ts) | Auth orchestration for register, login, refresh rotation, logout |
| [backend/src/auth/auth.service.spec.ts](../backend/src/auth/auth.service.spec.ts) | Unit tests for `AuthService` register/login/refresh/logout flows with mocked dependencies |
| [backend/src/auth/token.service.ts](../backend/src/auth/token.service.ts) | JWT pair generation, refresh token verify/revoke |
| [backend/src/auth/strategies/jwt.strategy.ts](../backend/src/auth/strategies/jwt.strategy.ts) | Passport JWT strategy mapping access token payload to `req.user` |
| [backend/src/auth/dto/register.dto.ts](../backend/src/auth/dto/register.dto.ts) | Register request DTO with validators and Swagger metadata |
| [backend/src/auth/dto/login.dto.ts](../backend/src/auth/dto/login.dto.ts) | Login request DTO with validators and Swagger metadata |
| [backend/src/auth/dto/refresh.dto.ts](../backend/src/auth/dto/refresh.dto.ts) | Refresh request DTO |
| [backend/src/auth/dto/logout.dto.ts](../backend/src/auth/dto/logout.dto.ts) | Logout request DTO |
| [backend/src/auth/dto/auth-response.dto.ts](../backend/src/auth/dto/auth-response.dto.ts) | Auth response DTO `{ accessToken, refreshToken, user }` |
| [backend/src/auth/entities/refresh-token.entity.ts](../backend/src/auth/entities/refresh-token.entity.ts) | `refresh_tokens` table entity |
| [backend/src/users/users.module.ts](../backend/src/users/users.module.ts) | Users module wiring with `UsersService`, `UsersController` |
| [backend/src/users/users.controller.ts](../backend/src/users/users.controller.ts) | Users endpoint: `GET /users/me` |
| [backend/src/users/users.service.ts](../backend/src/users/users.service.ts) | Users repository wrapper methods (`findByEmail`, `findById`, `create`) |
| [backend/src/users/dto/user-profile.dto.ts](../backend/src/users/dto/user-profile.dto.ts) | User profile response DTO |
| [backend/src/users/entities/user.entity.ts](../backend/src/users/entities/user.entity.ts) | `users` table entity |
| [backend/src/projects/projects.module.ts](../backend/src/projects/projects.module.ts) | Projects feature module wiring (`ProjectsService`, `ProjectsController`, `ProjectRoleGuard`, repositories for `Project`, `ProjectMember`, `Task`, plus `PriorityModule` import for recalculation) |
| [backend/src/projects/projects.controller.ts](../backend/src/projects/projects.controller.ts) | Projects endpoints: `GET /projects`, `POST /projects`, `POST /projects/join`, `GET/PATCH/DELETE /projects/:id`, `GET /projects/:id/invite-code`; detail response now includes `members[]` |
| [backend/src/projects/projects.service.ts](../backend/src/projects/projects.service.ts) | Projects business logic: create/update/delete, join by invite code, role-aware access checks, task progress aggregation, `getMembers(projectId)` mapper, and conditional priority recalculation on weights update |
| [backend/src/projects/projects.service.spec.ts](../backend/src/projects/projects.service.spec.ts) | Unit tests for `ProjectsService`, including weights update/recalculation scenarios |
| [backend/src/projects/dto/create-project.dto.ts](../backend/src/projects/dto/create-project.dto.ts) | Request DTO for project creation (`title`, `description`) |
| [backend/src/projects/dto/update-project.dto.ts](../backend/src/projects/dto/update-project.dto.ts) | Request DTOs for project updates (`title?`, `description?`, `weights?`) plus `WeightsSumConstraint` |
| [backend/src/projects/dto/update-project.dto.spec.ts](../backend/src/projects/dto/update-project.dto.spec.ts) | Unit tests for `WeightsSumConstraint` tolerance and sum validation cases |
| [backend/src/projects/dto/join-project.dto.ts](../backend/src/projects/dto/join-project.dto.ts) | Request DTO for joining by invite code |
| [backend/src/projects/dto/project-summary.dto.ts](../backend/src/projects/dto/project-summary.dto.ts) | Response DTOs: `TaskProgressDto`, `ProjectSummaryDto` |
| [backend/src/projects/dto/project-detail.dto.ts](../backend/src/projects/dto/project-detail.dto.ts) | Response DTOs: `ProjectWeightsDto`, `ProjectDetailDto` (owner-only optional `inviteCode`, plus `members[]`) |
| [backend/src/projects/dto/project-member-summary.dto.ts](../backend/src/projects/dto/project-member-summary.dto.ts) | Response DTO for project member summary (`id` as userId, `name`, `email`, `role`) |
| [backend/src/projects/dto/invite-code-response.dto.ts](../backend/src/projects/dto/invite-code-response.dto.ts) | Response DTO for invite code endpoint |
| [backend/src/projects/entities/project.entity.ts](../backend/src/projects/entities/project.entity.ts) | `projects` table entity |
| [backend/src/projects/entities/project-member.entity.ts](../backend/src/projects/entities/project-member.entity.ts) | `project_members` table entity (owner/member role, unique project+user) |
| [backend/src/projects/enums/project-member-role.enum.ts](../backend/src/projects/enums/project-member-role.enum.ts) | `ProjectMemberRole` enum: `owner` / `member` |
| [backend/src/priority/priority.module.ts](../backend/src/priority/priority.module.ts) | Priority feature module wiring (`PriorityService`, repositories for `Task` and `Project`) |
| [backend/src/priority/priority.service.ts](../backend/src/priority/priority.service.ts) | Priority score calculator and project-wide synchronous recalculation |
| [backend/src/priority/priority.service.spec.ts](../backend/src/priority/priority.service.spec.ts) | Unit tests for priority formula branches and project recalculation behavior |
| [backend/src/tasks/tasks.module.ts](../backend/src/tasks/tasks.module.ts) | Tasks feature module wiring (`TasksService`, `TasksController`, `ProjectRoleGuard`, repositories for `Task`, `TaskDependency`, `Project`, `ProjectMember`) |
| [backend/src/tasks/tasks.controller.ts](../backend/src/tasks/tasks.controller.ts) | Task endpoints: `GET/POST /projects/:id/tasks`, `GET/PATCH/DELETE /projects/:id/tasks/:taskId`, `PATCH /projects/:id/tasks/:taskId/status` (OWNER or MEMBER) |
| [backend/src/tasks/tasks.service.ts](../backend/src/tasks/tasks.service.ts) | Task business logic: membership check, CRUD, dependency validation/replacement, status update (OWNER or assignee), priority recalculation |
| [backend/src/tasks/dto/create-task.dto.ts](../backend/src/tasks/dto/create-task.dto.ts) | Request DTO for task creation (`title`, `description?`, `deadline?`, `assigneeId?`, `criticality`, `dependsOnTaskIds?`) |
| [backend/src/tasks/dto/update-task.dto.ts](../backend/src/tasks/dto/update-task.dto.ts) | Request DTO for task update (`PartialType(CreateTaskDto)`) |
| [backend/src/tasks/dto/update-task-status.dto.ts](../backend/src/tasks/dto/update-task-status.dto.ts) | Request DTO for task status update (`status`) |
| [backend/src/tasks/dto/task-response.dto.ts](../backend/src/tasks/dto/task-response.dto.ts) | Response DTOs for tasks API (`AssigneeDto`, `DependsOnDto`, `TaskResponseDto`) |
| [backend/src/tasks/entities/task.entity.ts](../backend/src/tasks/entities/task.entity.ts) | `tasks` table entity |
| [backend/src/tasks/entities/task-dependency.entity.ts](../backend/src/tasks/entities/task-dependency.entity.ts) | `task_dependencies` table entity (composite PK) |
| [backend/src/tasks/enums/task-status.enum.ts](../backend/src/tasks/enums/task-status.enum.ts) | `TaskStatus` enum: `todo` / `in_progress` / `done` |
| [backend/src/migrations/1776771872800-InitialSchema.ts](../backend/src/migrations/1776771872800-InitialSchema.ts) | Initial DB migration - creates all 6 tables, 2 enums, uuid-ossp extension |
| [backend/src/seeds/seed.ts](../backend/src/seeds/seed.ts) | Standalone TypeORM seed script for demo users/projects/tasks/dependencies with priority recalculation |
| [backend/data-source.ts](../backend/data-source.ts) | TypeORM CLI DataSource config (used by `migration:*` scripts) |
| [backend/tsconfig.migrations.json](../backend/tsconfig.migrations.json) | TypeScript config override for TypeORM CLI (CommonJS output) |
| [backend/Dockerfile](../backend/Dockerfile) | Backend dev container image definition with entrypoint startup flow (migrations + seed + `start:dev`) |
| [backend/docker-entrypoint.sh](../backend/docker-entrypoint.sh) | Container startup script: runs migrations, idempotent seed, then launches Nest dev server |
| [backend/.env.example](../backend/.env.example) | Template for backend environment variables (copy to root `.env`) |
| [frontend/](../frontend/) | React + Vite SPA |
| [frontend/src/App.tsx](../frontend/src/App.tsx) | App router + session-restore flow (`/login`, `/register`, `/projects`, `/projects/:id` -> `ProjectDetailPage`, `/projects/:id/settings`) |
| [frontend/src/components/layout/ProtectedRoute.tsx](../frontend/src/components/layout/ProtectedRoute.tsx) | Auth gate component with session-restore loading UI |
| [frontend/src/components/layout/Navbar.tsx](../frontend/src/components/layout/Navbar.tsx) | Fixed top navigation with user name and logout action |
| [frontend/src/components/tasks/TaskBoardTab.tsx](../frontend/src/components/tasks/TaskBoardTab.tsx) | Kanban board tab with `@dnd-kit` `rectIntersection`, optimistic status update, rollback on API error, and member drag restriction to own assigned tasks |
| [frontend/src/components/tasks/KanbanColumn.tsx](../frontend/src/components/tasks/KanbanColumn.tsx) | Droppable status column with sortable context, task count badge, empty-state rendering, and `currentUserId` prop pass-through to cards |
| [frontend/src/components/tasks/KanbanCard.tsx](../frontend/src/components/tasks/KanbanCard.tsx) | Sortable task card with assignee-aware drag lock, deadline/criticality display, and read-only `TaskFormDialog` for non-owners |
| [frontend/src/components/tasks/TaskListTab.tsx](../frontend/src/components/tasks/TaskListTab.tsx) | Project detail list tab with assignee filter, sort menu spacing fix, status color badges, criticality badge parity with board, owner actions, and mutation refresh handlers |
| [frontend/src/components/tasks/TaskFormDialog.tsx](../frontend/src/components/tasks/TaskFormDialog.tsx) | Create/edit/read-only task dialog (react-hook-form + zod) with assignee/criticality/dependency controls and outside-click close prevention |
| [frontend/src/components/tasks/DeleteTaskDialog.tsx](../frontend/src/components/tasks/DeleteTaskDialog.tsx) | Destructive task delete confirmation using `AlertDialog` with async delete/error handling |
| [frontend/src/components/ui/alert-dialog.tsx](../frontend/src/components/ui/alert-dialog.tsx) | shadcn/ui alert dialog primitives (generated) |
| [frontend/src/components/ui/command.tsx](../frontend/src/components/ui/command.tsx) | shadcn/ui command palette primitives (generated) |
| [frontend/src/components/ui/dropdown-menu.tsx](../frontend/src/components/ui/dropdown-menu.tsx) | shadcn/ui dropdown menu primitives (generated) |
| [frontend/src/components/ui/popover.tsx](../frontend/src/components/ui/popover.tsx) | shadcn/ui popover primitives (generated) |
| [frontend/src/components/ui/select.tsx](../frontend/src/components/ui/select.tsx) | shadcn/ui select primitives (generated) |
| [frontend/src/components/ui/skeleton.tsx](../frontend/src/components/ui/skeleton.tsx) | shadcn/ui skeleton primitive used for page loading placeholders |
| [frontend/src/components/ui/sonner.tsx](../frontend/src/components/ui/sonner.tsx) | shadcn/ui sonner wrapper exporting global toaster component |
| [frontend/src/components/ui/table.tsx](../frontend/src/components/ui/table.tsx) | shadcn/ui table primitives (generated) |
| [frontend/src/components/ui/tooltip.tsx](../frontend/src/components/ui/tooltip.tsx) | shadcn/ui tooltip primitives (generated) |
| [frontend/src/components/projects/CreateProjectDialog.tsx](../frontend/src/components/projects/CreateProjectDialog.tsx) | New project dialog with prototype-aligned copy/styling, zod/react-hook-form validation, API submit, label spacing class, and outside-click close prevention |
| [frontend/src/components/projects/JoinProjectDialog.tsx](../frontend/src/components/projects/JoinProjectDialog.tsx) | Join project dialog with prototype-aligned copy/styling, invite-code validation, API error handling, label spacing class, and outside-click close prevention |
| [frontend/src/components/projects/ProjectCard.tsx](../frontend/src/components/projects/ProjectCard.tsx) | Clickable project summary card with prototype-matched structure, role badge, and task progress |
| [frontend/src/components/projects/RoleBadge.tsx](../frontend/src/components/projects/RoleBadge.tsx) | Owner/member badge element styled to match dashboard card prototype |
| [frontend/src/components/projects/TaskProgressBar.tsx](../frontend/src/components/projects/TaskProgressBar.tsx) | Task progress row (`done/total` + percent) and fill bar for project cards |
| [frontend/src/components/ui/badge.tsx](../frontend/src/components/ui/badge.tsx) | shadcn/ui badge primitive (generated) |
| [frontend/src/components/ui/dialog.tsx](../frontend/src/components/ui/dialog.tsx) | shadcn/ui dialog primitives (generated) |
| [frontend/src/components/ui/progress.tsx](../frontend/src/components/ui/progress.tsx) | shadcn/ui progress primitive (generated) |
| [frontend/src/components/ui/separator.tsx](../frontend/src/components/ui/separator.tsx) | shadcn/ui separator primitive (generated) |
| [frontend/src/index.css](../frontend/src/index.css) | Global prototype-aligned styles for auth/projects/settings/task pages, including separate modal window surfaces, project dialog close-button visibility, select indicator spacing, equal-width task form controls, status badges, weights/success styles, form-date styling, and Kanban column scroll behavior |
| [frontend/src/store/auth.store.ts](../frontend/src/store/auth.store.ts) | Zustand auth state + token localStorage lifecycle |
| [frontend/src/store/projects.store.ts](../frontend/src/store/projects.store.ts) | Zustand projects state (`projects`, `currentProject`) and CRUD-oriented actions |
| [frontend/src/api/axios.ts](../frontend/src/api/axios.ts) | Main axios client with auth header + 401 refresh/retry interceptors |
| [frontend/src/api/refresh.ts](../frontend/src/api/refresh.ts) | Isolated refresh-token caller + shared refresh promise |
| [frontend/src/services/auth.service.ts](../frontend/src/services/auth.service.ts) | Frontend auth API wrappers (`register`, `login`, `refresh`, `logout`, `getMe`) |
| [frontend/src/services/projects.service.ts](../frontend/src/services/projects.service.ts) | Frontend projects API wrappers (`getAll`, `create`, `getOne`, `update`, `remove`, `join`, `getInviteCode`) |
| [frontend/src/pages/LoginPage.tsx](../frontend/src/pages/LoginPage.tsx) | Login form page (zod + react-hook-form + shadcn) |
| [frontend/src/pages/ProjectDetailPage.tsx](../frontend/src/pages/ProjectDetailPage.tsx) | Project detail route (`/projects/:id`) with back link to projects, list tab + Kanban board tab, owner settings link, and project+tasks bootstrap loading |
| [frontend/src/pages/ProjectsPage.tsx](../frontend/src/pages/ProjectsPage.tsx) | Projects dashboard route (`/projects`) with prototype-matched actions, card grid, and loading/empty/error states |
| [frontend/src/pages/ProjectSettingsPage.tsx](../frontend/src/pages/ProjectSettingsPage.tsx) | Project settings route (`/projects/:id/settings`) with back link to project detail, invite section, styled weights grid/sum/success states, and `AlertDialog` delete confirmation |
| [frontend/src/pages/RegisterPage.tsx](../frontend/src/pages/RegisterPage.tsx) | Register form page (zod + react-hook-form + shadcn) |
| [frontend/src/schemas/auth.schemas.ts](../frontend/src/schemas/auth.schemas.ts) | Zod schemas + inferred form types for auth pages |
| [frontend/src/schemas/projects.schemas.ts](../frontend/src/schemas/projects.schemas.ts) | Zod schemas + inferred form types for project create/join forms |
| [frontend/src/schemas/tasks.schemas.ts](../frontend/src/schemas/tasks.schemas.ts) | Zod schema + inferred form values for task create/edit dialog |
| [frontend/src/types/auth.types.ts](../frontend/src/types/auth.types.ts) | Shared TypeScript interfaces for auth payload/state |
| [frontend/src/types/projects.types.ts](../frontend/src/types/projects.types.ts) | Shared TypeScript interfaces for project DTOs and request payloads (includes `members[]` and `weights` in update payload) |
| [frontend/src/types/tasks.types.ts](../frontend/src/types/tasks.types.ts) | Shared TypeScript interfaces/constants for task DTOs, status options (with `cssClass`), and criticality badge options |
| [frontend/src/services/tasks.service.ts](../frontend/src/services/tasks.service.ts) | Frontend task API wrappers (`getAll`, `getOne`, `create`, `update`, `updateStatus`, `remove`) |
| [frontend/src/store/tasks.store.ts](../frontend/src/store/tasks.store.ts) | Zustand tasks state (`tasks`, `sortBy`, `filterAssigneeId`) with mutation helpers |
| [frontend/src/types/axios.d.ts](../frontend/src/types/axios.d.ts) | Axios module augmentation for `_retry` interceptor flag |
| [frontend/src/lib/utils.ts](../frontend/src/lib/utils.ts) | `cn()` utility for conditional Tailwind class merging (shadcn) |
| [frontend/src/tests/setup.ts](../frontend/src/tests/setup.ts) | Vitest setup (`jest-dom` matchers and RTL cleanup hook) |
| [frontend/src/tests/LoginPage.test.tsx](../frontend/src/tests/LoginPage.test.tsx) | RTL tests for login validation, submit payload, and server error rendering |
| [frontend/src/tests/ProjectSettingsPage.weights.test.tsx](../frontend/src/tests/ProjectSettingsPage.weights.test.tsx) | RTL coverage for weights form validation, submit payload, and success state |
| [frontend/src/tests/ProjectsPage.test.tsx](../frontend/src/tests/ProjectsPage.test.tsx) | RTL tests for loading skeleton state, project card rendering, and empty state copy |
| [frontend/src/tests/TaskListTab.test.tsx](../frontend/src/tests/TaskListTab.test.tsx) | RTL tests for table rendering, priority sorting, and assignee filtering |
| [frontend/src/tests/TaskFormDialog.test.tsx](../frontend/src/tests/TaskFormDialog.test.tsx) | RTL tests for task form validation, criticality default, and create payload |
| [frontend/vite.config.ts](../frontend/vite.config.ts) | Vite config - `@` alias, Vitest jsdom environment, and test setup file wiring |
| [frontend/Dockerfile](../frontend/Dockerfile) | Frontend dev container image definition |
| [docker-compose.yml](../docker-compose.yml) | Orchestrates backend + frontend + PostgreSQL services |
| [.gitignore](../.gitignore) | Root ignore rules for env files, dist, and node_modules |
| [README.md](../README.md) | Setup instructions, environment variable table, and dev URLs |
| [CLAUDE.md](../CLAUDE.md) | Agentic workflow, coding principles, and project conventions |
| [docs/](.) | Documentation (you are here) |
| [docs/SRS.md](SRS.md) | Full functional and non-functional requirements, data model, API spec |
| [docs/ROADMAP.md](ROADMAP.md) | Development phases with implementation checklists |
