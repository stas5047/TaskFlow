### [2026-04-22] Plan conflict with AGENTS.md not caught before execution
**Step:** Pre-flight (Phase 7)
**What happened:** plan.md had security violation (404 instead of 403 for non-member access).
No pre-flight scan run. Conflict surfaced only when user asked directly.
**How to avoid:** Always scan plan.md against AGENTS.md before Step 1.
Stop and report every conflict. No execution until resolved.