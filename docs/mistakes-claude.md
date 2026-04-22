### [2026-04-22] Security rule from AGENTS.md not cross-checked during planning
**Phase:** plan
**What happened:** plan.md specified verifyMembership throws NotFoundException (404).
Contradicts AGENTS.md @role/security-analyst: non-participant access must return 403.
Caught manually, not automatically.
**How to avoid:** Before writing plan.md, read AGENTS.md security rules.
Cross-check every permission-related step. Flag violations as ⚠️ CONFLICT inline in plan.md.

### [2026-04-22] Plan quality gates weaker than AGENTS.md contract
**Phase:** implementation (found by Codex)
**What happened:** `.context/plan.md` step gates mostly required only `npx tsc --noEmit`, while `AGENTS.md` requires full lint+test+build gate after each file change, plus explicit full-stack health validation.
Also plan verification text used `docker-compose up` without explicit `GET /health` requirement from AGENTS.
**How to avoid:** In plan phase, treat AGENTS quality-gate section as hard baseline.
Any lighter gate in plan must be marked as conflict and resolved before Step 1.

### [2026-04-22] Shell command style in plan not aligned with execution environment
**Phase:** implementation (found by Codex)
**What happened:** quality-gate commands in `.context/plan.md` used bash chaining (`&&`). In this workspace shell (PowerShell), `&&` parsing failed and blocked gate execution until command was rewritten with explicit `$LASTEXITCODE` checks.
**How to avoid:** In planning phase, match command syntax to declared environment (`powershell`) or provide shell-agnostic alternatives for quality gates.

### [2026-04-22] Class-level @Validate instruction incompatible with installed class-validator API
**Phase:** implementation (found by Codex)
**What happened:** plan/design required `@Validate(WeightsSumConstraint)` on DTO class. In current backend dependency version, `@Validate` resolved as property/method decorator and failed TypeScript compile when used at class level (`TS1238`).
**How to avoid:** In planning phase, verify decorator usage against actual project dependency versions; for cross-field validation prefer tested pattern (constraint on one field using `ValidationArguments.object`, or custom class decorator helper).
