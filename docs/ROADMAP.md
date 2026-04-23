# ROADMAP.md

## TaskFlow — Project Task Management System

**Version:** 1.0
**Date:** April 2026
**Thesis Topic:** Development of an Information System for Project Task Management

---

## Implementation Phases

---

### Phase 1 — Project Scaffolding & Docker Setup

**Scope**: Initialize both applications and wire up the full Docker Compose environment. No business logic yet — just a running, connected stack.

- [ ] Initialize NestJS backend: `nest new backend`
  - Configure `src/app.module.ts` with `ConfigModule.forRoot({ isGlobal: true })`
  - Install core dependencies: `@nestjs/typeorm`, `typeorm`, `pg`, `@nestjs/config`, `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`, `bcrypt`, `class-validator`, `class-transformer`
  - Install dev dependencies: `@nestjs/swagger`, `@nestjs/testing`, `jest`, `supertest`
  - Add global `ValidationPipe` in `main.ts`
  - Add global `HttpExceptionFilter` in `common/filters/http-exception.filter.ts`
  - Configure Swagger at `/api/docs` in `main.ts`
  - Create `src/health/health.controller.ts` → `GET /health` returns `{ status: 'ok' }`
- [ ] Initialize React frontend: `npm create vite@latest frontend -- --template react-ts`
  - Install core dependencies: `tailwindcss`, `@shadcn/ui`, `zustand`, `axios`, `react-router-dom`
  - Install dev dependencies: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`
  - Configure TailwindCSS + Shadcn/ui base setup
  - Create placeholder `App.tsx` with a single route `/` rendering "TaskFlow"
- [ ] Create `docker-compose.yml` with three services:
  - `db`: `postgres:16-alpine`, port `5432`, volume for persistence
  - `backend`: builds from `./backend`, port `3000`, depends on `db`
  - `frontend`: builds from `./frontend`, port `5173`, depends on `backend`
- [ ] Create `backend/.env.example` with all required variables:
DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
JWT_ACCESS_SECRET, JWT_ACCESS_EXPIRES_IN
JWT_REFRESH_SECRET, JWT_REFRESH_EXPIRES_IN
- [ ] Create `README.md` documenting setup steps and environment variables
- [ ] Quality gate: `docker-compose up --build` → all three services start, `GET /health` returns 200

**Commit**: `chore: project scaffolding, Docker Compose setup, and health check`
**Agent**: `@agents/developer-devops`, `@agents/developer-backend`, `@agents/developer-frontend`

---

### Phase 2 — Database Schema & Migrations

**Scope**: Define all TypeORM entities and generate the initial database migration. No API endpoints yet.

- [ ] Configure `TypeOrmModule` in `app.module.ts`:
  - `synchronize: false`, `migrationsRun: true`
  - Point to `src/migrations/*.ts`
- [ ] Create entity `src/users/entities/user.entity.ts`:
  - `id` (uuid PK), `name` (varchar), `email` (varchar, unique), `password_hash` (varchar), `created_at` (timestamptz)
- [ ] Create entity `src/auth/entities/refresh-token.entity.ts`:
  - `id` (uuid PK), `user_id` (FK → users), `token_hash` (varchar), `expires_at` (timestamptz)
- [ ] Create entity `src/projects/entities/project.entity.ts`:
  - `id` (uuid PK), `title` (varchar), `description` (text, nullable), `invite_code` (varchar, unique), `owner_id` (FK → users), `weight_urgency` (float, default 0.5), `weight_criticality` (float, default 0.3), `weight_dependencies` (float, default 0.2), `created_at` (timestamptz)
- [ ] Create entity `src/projects/entities/project-member.entity.ts`:
  - `id` (uuid PK), `project_id` (FK → projects), `user_id` (FK → users), `role` (enum: 'owner' | 'member'), `joined_at` (timestamptz)
- [ ] Create entity `src/tasks/entities/task.entity.ts`:
  - `id` (uuid PK), `project_id` (FK → projects), `title` (varchar), `description` (text, nullable), `status` (enum: 'todo' | 'in_progress' | 'done', default 'todo'), `deadline` (timestamptz, nullable), `assignee_id` (FK → users, nullable), `criticality` (integer, 1–5), `priority_score` (float, default 0), `created_at` (timestamptz)
- [ ] Create entity `src/tasks/entities/task-dependency.entity.ts`:
  - `task_id` (FK → tasks), `depends_on_task_id` (FK → tasks), composite PK
- [ ] Generate initial migration: `npm run migration:generate -- src/migrations/InitialSchema`
- [ ] Add `migration:generate`, `migration:run`, `migration:revert` scripts to `package.json`
- [ ] Quality gate: `docker-compose up` → migration runs, all tables exist in DB

**Commit**: `feat(db): all TypeORM entities and initial schema migration`
**Agent**: `@agents/developer-backend`

---

### Phase 3 — Authentication Backend

**Scope**: Full auth flow — register, login, token refresh, logout. JWT access token + rotating refresh token.

- [ ] Create `src/users/users.module.ts` and `src/users/users.service.ts`:
  - `findByEmail(email: string)`, `findById(id: string)`, `create(dto)` methods
- [ ] Create `src/auth/dto/register.dto.ts`: `name`, `email`, `password` with `class-validator` decorators
- [ ] Create `src/auth/dto/login.dto.ts`: `email`, `password`
- [ ] Create `src/auth/dto/auth-response.dto.ts`: `accessToken`, `refreshToken`, `user: { id, name, email }`
- [ ] Create `src/auth/auth.service.ts`:
  - `register(dto)`: hash password with bcrypt, create user, call `generateTokenPair()`
  - `login(dto)`: validate credentials, call `generateTokenPair()`
  - `refresh(token)`: find hashed token in DB, validate expiry, rotate — delete old, issue new pair
  - `logout(token)`: delete refresh token from DB
  - `generateTokenPair(userId)`: sign access JWT (15m) + refresh JWT (7d), store hash of refresh token in `refresh_tokens` table
- [ ] Create `src/auth/strategies/jwt.strategy.ts`: validates Bearer token, attaches `{ userId }` to request
- [ ] Create `src/common/guards/jwt-auth.guard.ts`
- [ ] Create `src/auth/auth.controller.ts`:
  - `POST /auth/register` → `AuthResponseDto`
  - `POST /auth/login` → `AuthResponseDto`
  - `POST /auth/refresh` → `AuthResponseDto`
  - `POST /auth/logout` → `JwtAuthGuard`, `204 No Content`
- [ ] Create `src/users/users.controller.ts`:
  - `GET /users/me` → `JwtAuthGuard`, returns `{ id, name, email }`
- [ ] Quality gate: `npx tsc --noEmit && npm run test`
- [ ] Manual test: Swagger → register → login → `GET /users/me` with access token → refresh → logout

**Commit**: `feat(auth): register, login, JWT access + rotating refresh tokens, logout`
**Agent**: `@agents/developer-backend`
**Security gate**: `@agents/security-analyst` — check bcrypt rounds, token storage, endpoint protection

---

### Phase 4 — Authentication Frontend

**Scope**: Login and Register pages, Zustand auth store, axios interceptors for token management.

- [ ] Create `frontend/src/store/auth.store.ts` (Zustand):
  - State: `user: { id, name, email } | null`, `accessToken: string | null`, `isAuthenticated: boolean`
  - Actions: `setAuth(user, accessToken)`, `clearAuth()`
  - Persist `accessToken` to `localStorage`
- [ ] Create `frontend/src/api/axios.ts`:
  - Axios instance with `baseURL` from env
  - Request interceptor: attach `Authorization: Bearer <accessToken>` from store
  - Response interceptor: on 401, call `POST /auth/refresh`, retry original request; on refresh failure → `clearAuth()` + redirect to `/login`
  - Store `refreshToken` in `localStorage` separately
- [ ] Create `frontend/src/services/auth.service.ts`:
  - `register(name, email, password)`, `login(email, password)`, `refresh(token)`, `logout(token)`, `getMe()`
- [ ] Install and configure Shadcn components: `@agents/shadcn-pro`
  - `npx shadcn@latest add button input label card form`
- [ ] Create `frontend/src/pages/RegisterPage.tsx`:
  - Form: name, email, password with validation (react-hook-form + zod)
  - On success: `setAuth()` → redirect to `/projects`
- [ ] Create `frontend/src/pages/LoginPage.tsx`:
  - Form: email, password
  - On success: `setAuth()` → redirect to `/projects`
- [ ] Create `frontend/src/components/layout/ProtectedRoute.tsx`:
  - Redirects to `/login` if not authenticated
- [ ] Configure routes in `App.tsx`:
  - `/login` → `LoginPage` (public)
  - `/register` → `RegisterPage` (public)
  - `/projects` → placeholder, wrapped in `ProtectedRoute`
- [ ] On app init: call `GET /users/me` to restore session; if fails → try refresh → if fails → `clearAuth()`
- [ ] Quality gate: `npx tsc --noEmit && npm run test`
- [ ] Manual test: register → login → reload page (session preserved) → logout → redirect to `/login`

**Commit**: `feat(auth): login/register pages, Zustand auth store, axios interceptors`
**Agent**: `@agents/developer-frontend`, `@agents/shadcn-pro`
**Review**: `@agents/code-reviewer`

---

### Phase 5 — Projects Backend

**Scope**: Full projects API — CRUD, invite code generation, join by invite code, role enforcement.

- [ ] Create `src/projects/dto/create-project.dto.ts`: `title` (required), `description` (optional)
- [ ] Create `src/projects/dto/update-project.dto.ts`: `title?`, `description?`
- [ ] Create `src/projects/dto/project-response.dto.ts`:
  - `ProjectSummaryDto`: `id`, `title`, `description`, `role`, `taskProgress: { done, total }`, `createdAt`
  - `ProjectDetailDto`: extends summary + `inviteCode?` (only for owner), `weights: { urgency, criticality, dependencies }`
- [ ] Create `src/projects/projects.service.ts`:
  - `create(userId, dto)`: generate unique `inviteCode` (nanoid or uuid-based), create project + owner `project_member` record
  - `findAllForUser(userId)`: return all projects where user is owner or member, include task progress aggregation
  - `findOne(projectId, userId)`: verify membership, return project detail
  - `update(projectId, userId, dto)`: owner-only, update title/description
  - `delete(projectId, userId)`: owner-only, cascade delete tasks + members
  - `joinByInviteCode(userId, inviteCode)`: find project, check user not already member, create `project_member` with role 'member'
  - `getInviteCode(projectId, userId)`: owner-only, return invite code
- [ ] Create `src/common/guards/project-role.guard.ts`:
  - Reads required role from decorator (`@Roles('owner')`)
  - Checks `project_members` table for current user's role in `:id` project
  - Returns 403 if role mismatch or user not a member
- [ ] Create `src/projects/projects.controller.ts` with all endpoints from SRS Section 8.2
- [ ] Quality gate: `npx tsc --noEmit && npm run test`
- [ ] Manual test: Swagger → create project → get invite code → join with second user → verify roles

**Commit**: `feat(projects): projects CRUD, invite code, join by code, role guard`
**Agent**: `@agents/developer-backend`
**Review**: `@agents/code-reviewer`

---

### Phase 6 — Projects Frontend

**Scope**: Projects dashboard, create/join project dialogs, project settings page with invite code.

- [ ] Install Shadcn components: `@agents/shadcn-pro`
  - `npx shadcn@latest add dialog badge progress separator`
- [ ] Create `frontend/src/services/projects.service.ts`:
  - `getAll()`, `create(dto)`, `getOne(id)`, `update(id, dto)`, `delete(id)`, `join(inviteCode)`, `getInviteCode(id)`
- [ ] Create `frontend/src/store/projects.store.ts` (Zustand):
  - State: `projects: ProjectSummary[]`, `currentProject: ProjectDetail | null`
  - Actions: `setProjects()`, `setCurrentProject()`, `addProject()`, `removeProject()`
- [ ] Create `frontend/src/pages/ProjectsPage.tsx`:
  - Fetch and display project list: title, role badge (Owner/Member), task progress bar (`done/total`)
  - "New Project" button → `CreateProjectDialog`
  - "Join Project" button → `JoinProjectDialog`
  - Click on project card → navigate to `/projects/:id`
- [ ] Create `frontend/src/components/projects/CreateProjectDialog.tsx`:
  - Form: title (required), description (optional)
  - On success: add to store, close dialog
- [ ] Create `frontend/src/components/projects/JoinProjectDialog.tsx`:
  - Input for invite code
  - On success: add to store, navigate to new project
- [ ] Create `frontend/src/pages/ProjectSettingsPage.tsx` (Owner only):
  - Display invite code with copy button
  - "Regenerate" not needed (out of scope)
  - Delete project button with confirm dialog
- [ ] Create `frontend/src/components/layout/Navbar.tsx`:
  - App name/logo, link to `/projects`, user name + logout button
- [ ] Update routes in `App.tsx`:
  - `/projects` → `ProjectsPage`
  - `/projects/:id/settings` → `ProjectSettingsPage` (ProtectedRoute)
- [ ] Quality gate: `npx tsc --noEmit && npm run test`

**Commit**: `feat(projects): projects dashboard, create/join dialogs, settings page`
**Agent**: `@agents/developer-frontend`, `@agents/shadcn-pro`
**Review**: `@agents/code-reviewer`

---

### Phase 7 — Tasks Backend + Priority Calculation Service

**Scope**: Full tasks API, dependency management, and the priority score calculation service.

- [ ] Create `src/priority/priority.service.ts`:
  - `calculateScore(task, allTasksInProject, weights)`:
    - **U** (Urgency): `max(0, 1 - (daysUntilDeadline / 30))`, U = 0 if no deadline, U = 1 if past deadline
    - **C** (Criticality): map integer 1–5 → normalized 0.20 / 0.40 / 0.60 / 0.80 / 1.00
    - **D** (Dependencies): `dependentCount / max(1, maxDependentCountInProject)`
    - **P** = `W₁ × U + W₂ × C + W₃ × D`
  - `recalculateForProject(projectId)`: load all tasks + their dependency counts + project weights, update `priority_score` on each task, bulk save
- [ ] Create `src/tasks/dto/create-task.dto.ts`:
  - `title` (required), `description?`, `deadline?`, `assigneeId?`, `criticality` (1–5), `dependsOnTaskIds?: string[]`
- [ ] Create `src/tasks/dto/update-task.dto.ts`: partial of create-task fields
- [ ] Create `src/tasks/dto/update-task-status.dto.ts`: `status: 'todo' | 'in_progress' | 'done'`
- [ ] Create `src/tasks/dto/task-response.dto.ts`:
  - `id`, `title`, `description`, `status`, `deadline`, `assignee: { id, name }`, `criticality`, `priorityScore`, `dependsOn: { id, title }[]`, `createdAt`
- [ ] Create `src/tasks/tasks.service.ts`:
  - `findAll(projectId, userId)`: verify membership, return all tasks with assignee + dependencies
  - `findOne(projectId, taskId, userId)`: verify membership, return task detail
  - `create(projectId, userId, dto)`: owner-only — validate assignee is project member, create task, create dependency records, call `priorityService.recalculateForProject()`
  - `update(projectId, taskId, userId, dto)`: owner-only — update fields, replace dependencies if provided, recalculate
  - `updateStatus(projectId, taskId, userId, dto)`: owner-only — update status only, recalculate
  - `delete(projectId, taskId, userId)`: owner-only — delete task + its dependency records, recalculate
- [ ] Create `src/tasks/tasks.controller.ts` with all endpoints from SRS Section 8.3
- [ ] Quality gate: `npx tsc --noEmit && npm run test`
- [ ] Manual test: Swagger → create tasks → add dependencies → verify priority scores calculated

**Commit**: `feat(tasks): tasks CRUD, dependency management, priority score calculation service`
**Agent**: `@agents/developer-backend`
**Review**: `@agents/code-reviewer`

---

### Phase 8 — Tasks Frontend: List View

**Scope**: Project detail page with List tab — task table, sorting, filtering, and task create/edit/delete modals.

- [ ] Install Shadcn components: `@agents/shadcn-pro`
  - `npx shadcn@latest add table select dropdown-menu tooltip alert-dialog`
- [ ] Create `frontend/src/services/tasks.service.ts`:
  - `getAll(projectId)`, `getOne(projectId, taskId)`, `create(projectId, dto)`, `update(projectId, taskId, dto)`, `updateStatus(projectId, taskId, status)`, `delete(projectId, taskId)`
- [ ] Create `frontend/src/store/tasks.store.ts` (Zustand):
  - State: `tasks: TaskResponse[]`, `sortBy: 'priority' | 'deadline' | 'assignee'`, `filterAssigneeId: string | null`
  - Actions: `setTasks()`, `addTask()`, `updateTask()`, `removeTask()`, `setSortBy()`, `setFilterAssignee()`
- [ ] Create `frontend/src/pages/ProjectDetailPage.tsx`:
  - Fetch project + tasks on mount
  - Two tabs: **List** (default) and **Board** (Phase 9)
  - Owner vs Member role detection — conditionally render create/edit/delete controls
- [ ] Create `frontend/src/components/tasks/TaskListTab.tsx`:
  - Table columns: Title, Status, Assignee, Deadline, Criticality label, Priority Score
  - Sort controls: Priority (default desc) / Deadline / Assignee
  - Assignee filter: dropdown of project participants + "All"
  - Owner sees Edit (pencil icon) and Delete (trash icon) per row
- [ ] Create `frontend/src/components/tasks/TaskFormDialog.tsx` (create + edit, same component):
  - Fields: title, description, status, deadline (date picker), assignee (select from project members), criticality (Low / Medium / High / Extra High / Max), depends on (multi-select from project tasks)
  - `@agents/shadcn-pro` for Popover + Command for multi-select dependencies
  - On success: update store, recalculate visible priority scores (values come from backend response)
- [ ] Create `frontend/src/components/tasks/DeleteTaskDialog.tsx`:
  - Confirm `AlertDialog` — "Are you sure? This action cannot be undone."
- [ ] Quality gate: `npx tsc --noEmit && npm run test`
- [ ] Manual test: create task → sort by priority → filter by assignee → edit → delete

**Commit**: `feat(tasks): project detail page, task list view with sorting and filtering, task CRUD dialogs`
**Agent**: `@agents/developer-frontend`, `@agents/shadcn-pro`
**Review**: `@agents/code-reviewer`

---

### Phase 9 — Kanban Board Frontend

**Scope**: Board tab on the project detail page — three-column Kanban with drag-and-drop for Owner, read-only for Member.

- [ ] Install: `npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities`
- [ ] Create `frontend/src/components/tasks/TaskBoardTab.tsx`:
  - Three columns: **To Do**, **In Progress**, **Done** — filter tasks from store by status
  - Wrap in `DndContext` (from `@dnd-kit/core`) with `onDragEnd` handler
  - `onDragEnd`: call `tasksService.updateStatus(projectId, taskId, newStatus)` → update store optimistically
  - If user is Member: disable `DndContext` (no drag events), render read-only cards
- [ ] Create `frontend/src/components/tasks/KanbanColumn.tsx`:
  - Column header with status label + task count badge
  - `useDroppable` from `@dnd-kit/core`
  - Renders list of `<KanbanCard>` inside `SortableContext`
- [ ] Create `frontend/src/components/tasks/KanbanCard.tsx`:
  - Displays: title, assignee avatar/name, deadline (colored red if past), priority score badge
  - `useSortable` from `@dnd-kit/sortable` — only active when user is Owner
  - Click on card → opens `TaskFormDialog` in view/edit mode
- [ ] Connect **Board** tab in `ProjectDetailPage.tsx` → render `<TaskBoardTab />`
- [ ] Quality gate: `npx tsc --noEmit && npm run test`
- [ ] Manual test: drag card To Do → In Progress → verify status updated in both List and Board tabs

**Commit**: `feat(tasks): Kanban board tab with @dnd-kit drag-and-drop and read-only member view`
**Agent**: `@agents/developer-frontend`
**Review**: `@agents/code-reviewer`

---

### Phase 10 — Weight Configuration

**Scope**: Owner can configure priority weights per project. Saving weights triggers recalculation of all task scores.

- [ ] Backend — extend `PATCH /projects/:id` in `projects.service.ts`:
  - Accept optional `weights: { urgency, criticality, dependencies }` in `UpdateProjectDto`
  - Validate: all three must be provided together, sum must equal 1.0 (± 0.001 tolerance for float precision)
  - If valid: update weight columns on project, call `priorityService.recalculateForProject(projectId)`
  - Return 400 with descriptive error if sum ≠ 1.0
- [ ] Frontend — add weights form to `ProjectSettingsPage.tsx`:
  - Install Shadcn: `@agents/shadcn-pro` → `npx shadcn@latest add slider`
  - Three number inputs for W₁ (Urgency), W₂ (Criticality), W₃ (Dependencies)
  - Show real-time sum validation: "Sum: 0.95 — must equal 1.0" in red if invalid
  - "Save Weights" button — disabled if sum ≠ 1.0
  - On success: show toast "Weights updated. Priority scores recalculated."
  - Reload task list to reflect updated scores
- [ ] Quality gate: `npx tsc --noEmit && npm run test`
- [ ] Manual test: change weights → save → verify all priority scores changed in task list

**Commit**: `feat(weights): owner weight configuration, validation, and automatic priority recalculation`
**Agent**: `@agents/developer-backend`, `@agents/developer-frontend`, `@agents/shadcn-pro`
**Review**: `@agents/code-reviewer`

---

### Phase 11 — Seeds & Backend Tests

**Scope**: Seed data for development and demo; Jest unit + integration tests for core backend services.

- [ ] Create `src/seeds/seed.ts`:
  - 3 seed users (user1@example.com / user2@example.com / user3@example.com, password: `password123`)
  - 2 seed projects: user1 is Owner of both; user2 is Member of project 1; user3 is Member of project 2
  - 10 seed tasks across projects with varied statuses, criticalities, deadlines, and dependencies
  - Priority scores calculated on seed run via `PriorityService`
- [ ] Add `seed` script to `package.json`: `ts-node src/seeds/seed.ts`
- [ ] Write unit tests for `src/priority/priority.service.ts`:
  - Test U calculation: no deadline, future deadline, past deadline, exactly 30 days
  - Test C calculation: all 5 criticality levels → correct normalized values
  - Test D calculation: no dependents, some dependents, max dependents
  - Test P formula: known inputs → expected score
- [ ] Write integration tests for `src/auth/auth.service.ts`:
  - Register → creates user, returns tokens
  - Login with wrong password → 401
  - Refresh → rotates token
  - Logout → invalidates token
- [ ] Write integration tests for `src/projects/projects.service.ts`:
  - Create project → owner record created, invite code generated
  - Join by invite code → member record created
  - Non-member cannot access project → 403
- [ ] Quality gate: `npm run test -- --coverage` → priority service 100% coverage

**Commit**: `feat(seeds): seed data for demo; test(backend): unit + integration tests for priority, auth, projects`
**Agent**: `@agents/developer-backend`, `@agents/tester`
**Review**: `@agents/code-reviewer`

---

### Phase 12 — Frontend Tests, UI Polish & Final QA

**Scope**: Vitest + React Testing Library tests for key components; responsive design pass; edge case handling; final smoke test of the full flow.

- [ ] Configure Vitest in `frontend/vite.config.ts`:
  - `test: { environment: 'jsdom', setupFiles: ['./src/tests/setup.ts'] }`
  - Setup file imports `@testing-library/jest-dom`
- [ ] Write component tests:
  - `TaskListTab.test.tsx`: renders tasks, sorts by priority correctly, filters by assignee
  - `TaskFormDialog.test.tsx`: validation — title required, criticality required, submit calls service
  - `LoginPage.test.tsx`: shows errors on invalid input, calls auth service on submit
  - `ProjectsPage.test.tsx`: renders project list with role badges and progress
- [ ] UI polish pass:
  - Verify all pages are responsive on mobile (375px) and desktop (1280px)
  - Empty states: no projects yet ("Create your first project"), no tasks yet ("No tasks in this project")
  - Loading skeletons for project list and task list during fetch
  - Error toasts on API failures (network error, 500)
  - Deadline displayed in red on task cards and table rows when past due
  - Criticality displayed as colored label (Low = gray, Medium = blue, High = orange, Extra High = red, Max = purple)
- [ ] Final end-to-end smoke test (manual):
  - Register two users
  - User 1: create project → copy invite code → create 5 tasks with different properties and dependencies
  - User 2: join by invite code → view task list (read-only) → view Kanban (read-only)
  - User 1: drag task on board → change weights in settings → verify priority scores update
  - User 1: delete task → delete project → confirm both users lose access
- [ ] Quality gate: `npm run test -- --coverage` (frontend), `docker-compose up --build` full stack passes smoke test

**Commit**: `test(frontend): Vitest + RTL component tests; fix: UI polish, responsive layout, empty states`
**Agent**: `@agents/developer-frontend`, `@agents/tester`
**Review**: `@agents/code-reviewer`

---

### Phase 13 — Bug Fixes & UI Polish

**Scope**: Fix functionality bugs found during manual QA, automate Docker startup, and resolve UI/style inconsistencies across all pages.

#### 1. Functionality

- [ ] **1.1 — Back button navigation**
  - Add `← Back to projects` button to `/projects/:id` page (left of Settings link)
  - Change `/projects/:id/settings` back button label to `← Back to project` and target to `/projects/:id`

- [ ] **1.2 — Board: member restrictions**
  - Members can only drag cards assigned to them specifically (not all cards)
  - Members open task cards in read-only view (cannot edit fields)
  - Read-only dialog shows "Task details" title with all fields disabled and only a "Close" button

- [ ] **1.3 — Board: drag detection fix**
  - Change `DndContext` collision detection from `closestCenter` to `rectIntersection`
  - In `handleDragEnd`, resolve target status when `over.id` is a task UUID (not a column ID) by looking up that task's current status

#### 2. Docker

- [ ] **2.1 — Auto migrations + seed on startup**
  - Create `backend/docker-entrypoint.sh` that runs `migration:run` then `seed` then starts the server
  - Update `backend/Dockerfile` to use the entrypoint script as `CMD`
  - Verify seed script is idempotent (guards each insert with a `findOne` check)

#### 3. UI

- [ ] **3.1 — Project dialogs: backdrop + close behavior**
  - Add `onInteractOutside={e => e.preventDefault()}` to `DialogContent` in `CreateProjectDialog` and `JoinProjectDialog`
  - Dialog only closeable via the X button (top-right)
  - Verify semi-transparent dark overlay renders behind modal
  - Fix label-to-input spacing in project dialogs

- [ ] **3.2 — List view: style fixes**
  - Fix Sort dropdown checkmark overlap — add `mr-2` to `Check` icon in each `DropdownMenuItem`
  - Verify Assignee filter `SelectItem` checkmark does not overlap option text

- [ ] **3.3 — Task form dialog: style consistency**
  - Add `onInteractOutside={e => e.preventDefault()}` to `DialogContent` in `TaskFormDialog`
  - Fix Status / Assignee / Criticality select checkmark overlap (same fix as 3.2)
  - Style `<input type="date">` to match `.form-input` via `.form-date` CSS class
  - Fix `DependencySelect` trigger height/font to match other Select fields

- [ ] **3.4 — Criticality badges: List = Board style**
  - Replace inline Tailwind classes with `kanban-card__criticality` CSS class in `TaskListTab`

- [ ] **3.5 — Status colored badges**
  - Add `cssClass` field to `TASK_STATUS_OPTIONS` in `tasks.types.ts`
  - To Do: no color (plain text badge), In Progress: amber, Done: green
  - Add `.status-badge`, `.status-in-progress`, `.status-done` CSS classes
  - Render status in List view inside a `<span className="status-badge ...">` element

- [ ] **3.6 — Settings page: weights + danger zone styles**
  - Add CSS classes: `.weights-grid`, `.weights-field`, `.weights-sum-display`, `.settings-success`, `.settings-success.visible`
  - Update `ProjectSettingsPage.tsx` to use these classes (replace Tailwind utilities in weights section)
  - Apply `className="settings-delete-btn"` to delete project button for prototype match
  - Page must visually match `docs/index.html` prototype

- [ ] **3.7 — Board: column overflow scrolling**
  - Update `.kanban-column` CSS: add `display: flex; flex-direction: column; max-height: calc(100vh - 7rem)`
  - Update `.kanban-column__cards` CSS: add `overflow-y: auto; flex: 1`
  - Columns cap at viewport height and scroll internally

- [ ] Quality gate: `npx tsc --noEmit && npm run test` — zero errors, no test failures
- [ ] Manual test: full QA checklist from `.context/plan.md`

**Commit**: `fix: navigation back buttons, board member restrictions, drag detection, docker entrypoint, UI/style polish`
**Agent**: `@agents/developer-frontend`, `@agents/developer-devops`
**Review**: `@agents/code-reviewer`

---

### Phase 14 — Remaining fixes (second pass)

All items below were NOT completed in the first pass. Each UI step includes
the exact JSX change required — do not paraphrase, apply verbatim.

---

#### 1. Bug fix: Board member drag returns 403

**File:** `backend/src/tasks/tasks.controller.ts` (or equivalent update endpoint)

The backend task status-update endpoint currently rejects requests from
non-owners with 403. It must be changed to also allow updates when
`req.user.id === task.assignee.id`.

Find the guard/policy on the PATCH /tasks/:id endpoint and update the
condition from:
```ts
if (project.ownerId !== userId) throw new ForbiddenException();
```
to:
```ts
if (project.ownerId !== userId && task.assigneeId !== userId) {
  throw new ForbiddenException();
}
```
Adjust field names to match actual entity structure.

**Verify:** Log in as a member, open Board, drag a card assigned to that
member — it moves and persists. Dragging another user's card does nothing.

---

#### 2. Modal windows: backdrop + X button not working

**Root cause to investigate first:**
Run `grep -n "DialogContent" frontend/src/components/projects/CreateProjectDialog.tsx`
and `JoinProjectDialog.tsx`. If the component does not use Shadcn
`DialogContent` but a custom div, the X button will never render and
`onInteractOutside` has no effect.

**Fix A — if using Shadcn Dialog:**

In `CreateProjectDialog.tsx`, find `<DialogContent` and ensure it has:
```tsx
<DialogContent
  className="create-project-dialog"
  onInteractOutside={(e) => e.preventDefault()}
>
```
Do the same in `JoinProjectDialog.tsx` and `TaskFormDialog.tsx`.

**Fix B — if NOT using Shadcn Dialog (custom modal div):**

Replace the custom modal structure with Shadcn `Dialog`. Import:
```tsx
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
```
Wrap content:
```tsx
<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent onInteractOutside={(e) => e.preventDefault()}>
    <DialogHeader>
      <DialogTitle>Join a project</DialogTitle>
    </DialogHeader>
    {/* existing form content */}
  </DialogContent>
</Dialog>
```
Shadcn `DialogContent` renders the X button and dark overlay automatically.

**Verify:** Open Join Project — background darkens, X appears top-right,
clicking outside does nothing, clicking X closes the modal.

---

#### 3. Label-to-input spacing in project dialogs

In `CreateProjectDialog.tsx` and `JoinProjectDialog.tsx`, find each
`<FormLabel>` (or `<label>`) and add `className="form-label"` if not present:
```tsx
// before
<FormLabel>Title</FormLabel>
// after
<FormLabel className="form-label">Title</FormLabel>
```
CSS class `.form-label` already has `margin-bottom: 0.3125rem` in index.css.

**Verify:** Visible gap between label text and input field in both dialogs.

---

#### 4. Sort dropdown checkmark overlap

**File:** `frontend/src/components/tasks/TaskListTab.tsx`

Find all `<DropdownMenuItem` elements inside the Sort menu. Each one
contains a `<Check` icon. Add `mr-2` to each:
```tsx
// before
<Check className={cn('h-4 w-4', sortBy === 'priority' ? 'opacity-100' : 'opacity-0')} />
// after
<Check className={cn('h-4 w-4 mr-2', sortBy === 'priority' ? 'opacity-100' : 'opacity-0')} />
```
Apply to every `DropdownMenuItem` in the sort menu (there should be 2–3).

**Verify:** Sort dropdown options show checkmark with a gap before the label.

---

#### 5. Task form selects: checkmark overlap (Status, Assignee, Criticality)

**File:** `frontend/src/components/tasks/TaskFormDialog.tsx`

This affects Shadcn `SelectItem`. The fix is in the CSS, not JSX.
In `frontend/src/index.css`, find or add:
```css
[data-radix-select-item] [data-radix-select-item-indicator] {
  margin-right: 0.5rem;
}
```
If the above selector doesn't work, inspect the rendered HTML in DevTools
to find the actual class on the check indicator and add `margin-right: 0.5rem`
to that class.

**Verify:** Status/Assignee/Criticality dropdowns in New task and Edit task
show checkmark with gap before option text.

---

#### 6. DependencySelect visual alignment

**File:** `frontend/src/components/tasks/DependencySelect.tsx` (or wherever
the Popover trigger Button is defined)

Find the `<Button` that serves as the Popover trigger and set:
```tsx
// before
<Button variant="outline" ...>
// after
<Button
  variant="outline"
  className="w-full justify-between h-[2.375rem] font-normal text-sm"
  ...
>
```

**Verify:** "Select dependencies..." trigger matches the height and font
of the Status/Assignee/Criticality Select fields above it.

---

#### 7. Date input styling

**File:** `frontend/src/index.css`

Verify `.form-date` class exists with these exact properties. If missing
or incomplete, add/replace:
```css
.form-date {
  width: 100%;
  border: 1px solid var(--input);
  border-radius: var(--radius-md);
  font-family: inherit;
  font-size: 0.875rem;
  color: var(--foreground);
  background: var(--background);
  height: 2.375rem;
  padding: 0 0.75rem;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.form-date:focus {
  border-color: var(--foreground);
  box-shadow: 0 0 0 3px rgba(10, 10, 10, 0.06);
}
```

Then in `TaskFormDialog.tsx`, find the date input and confirm it has
`className="form-date"`:
```tsx
<input type="date" className="form-date" ... />
```

**Verify:** Deadline input field visually matches the height, border, and
font of other fields in the form.

---

#### Quality gate

- `npx tsc --noEmit` — zero errors
- Open each modal — backdrop darkens, X closes it, clicking outside does nothing
- Board member drag: own card moves, other card stays
- Sort dropdown: no checkmark overlap
- Task form: all selects have properly spaced checkmarks
- Dependency select: matches height of other selects
- Date input: matches style of other inputs