### [2026-04-22] Plan conflict with AGENTS.md not caught before execution
**Step:** Pre-flight (Phase 7)
**What happened:** plan.md had security violation (404 instead of 403 for non-member access).
No pre-flight scan run. Conflict surfaced only when user asked directly.
**How to avoid:** Always scan plan.md against AGENTS.md before Step 1.
Stop and report every conflict. No execution until resolved.

### [2026-04-22] RHF `formState.isValid` used as initial submit gate caused flaky tests
**Step:** 8 — Add unit tests for weights form
**What happened:** submit button disabled state depended on `formState.isValid`, which is false before first validation cycle. Test for default-enabled state failed intermittently during verification loop.
**How to avoid:** For deterministic initial UX/tests, gate submit with explicit derived validity (`sumIsValid`) or trigger validation on mount before asserting `isValid`.

### [2026-04-23] package.json edit not validated immediately
**Step:** 1 � Add `dotenv` devDependency and `seed` script
**What happened:** `dotenv` line was accidentally appended outside JSON object. Later `npm` commands failed with `EJSONPARSE`.
**How to avoid:** After every `package.json` patch, run quick parse check (`npm run -s env` or first gate command) before moving to next step.

### [2026-04-23] Priority branch metric includes decorator helper branches
**Step:** 5 � Verify `ProjectsService` spec passes + coverage check
**What happened:** `priority.service.ts` branch coverage stayed at `85.71%` despite full business-logic branch tests. Remaining uncovered branches came from transpiled decorator helper paths, not service logic.
**How to avoid:** Define coverage rule that excludes decorator helper branches or enforce branch target via isolated pure-function wrapper where instrumentation matches business branches.
