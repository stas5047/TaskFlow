### [2026-04-22] Security rule from AGENTS.md not cross-checked during planning
**Phase:** plan
**What happened:** plan.md specified verifyMembership throws NotFoundException (404).
Contradicts AGENTS.md @role/security-analyst: non-participant access must return 403.
Caught manually, not automatically.
**How to avoid:** Before writing plan.md, read AGENTS.md security rules.
Cross-check every permission-related step. Flag violations as ⚠️ CONFLICT inline in plan.md.