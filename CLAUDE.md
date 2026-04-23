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

## Core Principles

- If uncertain — state it clearly. Never guess or fabricate.
- Ask one clarifying question at a time when requirements are ambiguous.
- Base all decisions on verified facts from the codebase and SRS. Do not invent APIs, files, or behaviors.
- Use Context7 MCP for library/API docs without being asked.
- Output must be minimal and actionable — no verbosity. `.context/` files must be precise enough for Codex to implement without ambiguity.