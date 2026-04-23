### [2026-04-22] Security rule from AGENTS.md not cross-checked during planning
**Phase:** plan
**What happened:** plan.md specified verifyMembership throws NotFoundException (404).
Contradicts AGENTS.md @role/security-analyst: non-participant access must return 403.
Caught manually, not automatically.
**How to avoid:** Before writing plan.md, read AGENTS.md security rules.
Cross-check every permission-related step. Flag violations as ⚠️ CONFLICT inline in plan.md.

### [2026-04-22] Shell command style in plan not aligned with execution environment
**Phase:** implementation (found by Codex)
**What happened:** quality-gate commands in `.context/plan.md` used bash chaining (`&&`). In this workspace shell (PowerShell), `&&` parsing failed and blocked gate execution until command was rewritten with explicit `$LASTEXITCODE` checks.
**How to avoid:** In planning phase, match command syntax to declared environment (`powershell`) or provide shell-agnostic alternatives for quality gates.

### [2026-04-22] Class-level @Validate instruction incompatible with installed class-validator API
**Phase:** implementation (found by Codex)
**What happened:** plan/design required `@Validate(WeightsSumConstraint)` on DTO class. In current backend dependency version, `@Validate` resolved as property/method decorator and failed TypeScript compile when used at class level (`TS1238`).
**How to avoid:** In planning phase, verify decorator usage against actual project dependency versions; for cross-field validation prefer tested pattern (constraint on one field using `ValidationArguments.object`, or custom class decorator helper).

### [2026-04-23] Seed cleanup assumption conflicts with FK behavior
**Phase:** implementation (found by Codex)
**What happened:** plan/design implied deleting seed users by email would cascade all related records. Actual schema has `projects.owner_id` with `ON DELETE RESTRICT`, so user delete cannot clean owned projects directly.
**How to avoid:** During planning, validate idempotency flow against migration FKs. For this schema, delete owned projects first (or reassign owners), then delete users.

### [2026-04-23] Coverage gate planned without required Vitest provider package
**Phase:** implementation (found by Codex)
**What happened:** plan required `npm run test -- --coverage`, but frontend devDependencies did not include `@vitest/coverage-v8`. Gate failed with `MISSING DEPENDENCY  Cannot find dependency '@vitest/coverage-v8'` until package was installed.
**How to avoid:** During planning, verify coverage provider dependency exists before adding coverage gate command, or include explicit install step in plan.

### [2026-04-23] CSS hide rule masked Shadcn built-in X button
**Phase:** planning / research
**What happened:** A previous CSS rule `.create-project-dialog > button { display: none }` was added to suppress an unwanted button but it silently also hid Shadcn's auto-rendered close (X) button inside DialogContent. The bug was invisible until browser verification.
**How to avoid:** When writing CSS rules that target generic selectors like `> button` on a Shadcn component, always check whether that selector also matches Shadcn's built-in interactive elements (close button, trigger, etc.).

### [2026-04-23] Phase items already implemented not detected without source-reading
**Phase:** research
**What happened:** Phase.md listed 7 items. Of those, 5 were already fully implemented by a prior Codex run. Without reading the actual source files, Claude would have produced a plan that re-implements done work, wasting Codex cycles.
**How to avoid:** Always read all referenced source files during Phase 1 research before writing the plan. Cross-check each phase item against current code, not just the phase spec.

### [2026-04-23] Design import path for `ProjectMemberRole` incorrect for `tasks.service.ts`
**Phase:** implementation (found by Codex)
**What happened:** `.context/design.md` specified import path `../../projects/enums/project-member-role.enum` for `backend/src/tasks/tasks.service.ts`. Correct relative path from that file is `../projects/enums/project-member-role.enum`.
**How to avoid:** In planning/design phase, validate every proposed import path against real file location before finalizing snippets.
