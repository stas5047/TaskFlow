# CLAUDE.md

## Project Structure

TaskFlow/
├── backend/          # NestJS REST API (port 3000)
├── frontend/         # React + Vite SPA (port 5173)
├── docs/
│   ├── index.md
│   ├── ROADMAP.md
│   └── SRS.md
├── docker-compose.yml
├── .env
├── CLAUDE.md
└── AGENTS.md

**Backend root**: `backend/src/`  
**Frontend root**: `frontend/src/`  
**Migrations**: `backend/src/migrations/`  
**Seeds**: `backend/src/seeds/`  
**Docs**: `docs/`

---

## Agentic Workflow (Phases 1–3)

Claude Code owns the first three phases. All output goes to `.context/` only — no source code changes.

**Prompt**:
```
Let's implement tasks from @docs/ROADMAP.md (Phase N).
Use the Agentic Workflow from @CLAUDE.md. Output only to .context/ files, no code changes.
```

### Phase 1 — Research (`@agents/researcher`)
Crawl the repo. Identify relevant files, entities, and existing logic.
Output facts only — no proposals. Save to `.context/research.md`.

### Phase 2 — Design (`@agents/architect`)
Define the architectural contract: API changes, DB schema, business logic flow.
Document decisions with ADRs. **Await user approval before Phase 3.**
Save to `.context/design.md`.

### Phase 3 — Planning (`@agents/planner`)
Decompose the approved design into ordered, atomic, verifiable steps.
Assign each step to the appropriate Codex agent role (defined in `AGENTS.md`).
Save to `.context/plan.md`.

Phase 4 (implementation) is executed by Codex CLI — see `AGENTS.md`.

---

## Quality Gates (Every Phase)

1. `npm run build` passes
2. `npx tsc --noEmit` — zero errors
3. `npm run test` — no failures
4. Lint passes after auto-fix
5. `@agents/code-reviewer` runs after every implementation phase
6. `@agents/security-analyst` runs after any auth/permission changes
7. Final code matches `.context/design.md` and `docs/SRS.md`

---

## Core Principles

- If uncertain — state it clearly. Never guess or fabricate.
- Ask one clarifying question at a time when requirements are ambiguous.
- Base all decisions on verified facts from the codebase and SRS. Do not invent APIs, files, or behaviors.
- Use Context7 MCP for library/API docs without being asked.
- Output must be minimal and actionable — no verbosity. `.context/` files must be precise enough for Codex to implement without ambiguity.