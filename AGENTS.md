# AGENTS.md

## Role

Codex CLI executes Phase 4 only: implements `.context/plan.md`, runs quality gates, and verifies the result. Research, design, and planning are done by Claude Code — do not redo them.

---

## Startup Sequence

Read in order before writing any code:
1. `.context/plan.md` — your execution contract
2. `.context/design.md` — architectural contract
3. `docs/SRS.md` — requirements and constraints
4. `docs/index.md` — current project structure
5. `AGENTS.md` — this file

If any file is missing, stop and report it.

---

## Agent Roles

Codex has no native multi-agent system. For each step in `plan.md`, adopt the assigned role before executing. Announce it: `[@role/developer-backend] Step 3 — Create TasksService`.

### `@role/developer-backend`
NestJS modules, services, controllers, DTOs, guards, migrations, seeds.
- One module per domain (auth, users, projects, tasks, priority)
- DTOs use `class-validator`; all shapes defined before use
- DB access through TypeORM only — no raw SQL outside migrations
- Business logic in services only; controllers call services, nothing else
- All protected endpoints behind `JwtAuthGuard`; owner-only behind `ProjectRoleGuard`
- `synchronize: false` always; migrations only
- Swagger decorators on every controller method

### `@role/developer-frontend`
React pages, components, Zustand stores, API services, routing.
- Functional components only; Zustand for state (no prop drilling beyond 2 levels)
- All API calls through `src/api/axios.ts` — never use `fetch` directly
- Forms with `react-hook-form` + `zod`; UI components from `shadcn/ui` only
- TailwindCSS for styling; absolute imports via `@/`
- Every async operation has loading and error states
- Destructive actions require `AlertDialog` confirmation

### `@role/developer-devops`
`docker-compose.yml`, Dockerfiles, `.env.example`.
- No secrets in images or committed files; `.env.example` with placeholders only
- Ports: frontend `5173`, backend `3000`, DB `5432`
- PostgreSQL volume for data persistence

### `@role/shadcn-pro`
Activate when adding any `shadcn/ui` component.
- Install via `npx shadcn@latest add <component>` — never copy-paste source
- Never edit files under `src/components/ui/` directly
- Use `cn()` for conditional class merging

### `@role/security-analyst`
Activate automatically after any auth or permission-related step.
- Passwords hashed with bcrypt (≥10 rounds); refresh tokens stored as hash, never plaintext
- JWT secrets from `ConfigService` only — no hardcoding
- Users cannot access projects they are not a participant of (403, not 404)
- No user data in error messages (use "Invalid credentials", not "User not found")

### `@role/code-reviewer`
Activate after every step before proceeding.
- Code matches `.context/design.md` — no silent deviations
- No `any` in TypeScript; no `console.log` in production paths; no floating promises
- DRY enforced; no commented-out code blocks
- Naming: PascalCase for classes/interfaces/DTOs, camelCase for functions/variables, kebab-case for files

### `@role/tester`
Activate when a step involves writing tests or running the Verification Loop.
- Priority service: 100% branch coverage (all U/C/D formula branches)
- Auth: register, wrong-password login (→401), refresh, logout
- Projects: create, join, non-member access (→403)
- Frontend: RTL tests for key components (TaskListTab, TaskFormDialog, LoginPage, ProjectsPage)

---

## Quality Gates

Run after every file change — not just at the end of a step. A failure blocks the current step.

**Backend**: `npx tsc --noEmit && npm run lint -- --fix && npm run test && npm run build`  
**Frontend**: `npx tsc --noEmit && npx eslint . --fix && npm run test && npm run build`  
**Full stack**: `docker-compose up --build` → `GET /health` returns `{ "status": "ok" }`

---

## Verification & Fix Loop

Enter after all steps are complete. Cycle limit: **3 iterations**.

```
Each iteration:
  1. [@role/code-reviewer]    — review all modified files
  2. [@role/security-analyst] — run checklist (if phase touches auth/permissions)
  3. [@role/tester]           — verify all quality gates pass
  4. Fix every FAIL finding, re-run affected gate
  5. If all PASS → VERDICT: APPROVED → stop
  6. If cycle limit reached without APPROVED → CYCLE LIMIT REACHED + failure report
```

---

## Final Output

1. Update `docs/index.md` to reflect new files, modules, or routes.
2. Save `.context/impl-summary.md`:

```
## Files Created/Modified (paths + one-line description)
## Steps Completed
## Quality Gate Results (PASS/FAIL per gate)
## Security Review (PASS/FAIL or "Not applicable")
## Deviations from design.md (list each, or "None")
```

---

## Do Not

- Modify `.context/` files during implementation — read-only contracts
- Use `synchronize: true` in TypeORM config
- Commit `.env` (only `.env.example`)
- Put business logic in controllers
- Hardcode secrets, UUIDs, or ports — use `ConfigService` or constants
- Run `docker-compose down -v` or `migration:revert` without an explicit plan step