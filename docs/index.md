# TaskFlow — Documentation Index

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
| [backend/src/app.module.ts](../backend/src/app.module.ts) | Root module — registers `ConfigModule` and `HealthModule` |
| [backend/src/health/health.controller.ts](../backend/src/health/health.controller.ts) | Health check controller (`GET /health`) |
| [backend/src/common/filters/http-exception.filter.ts](../backend/src/common/filters/http-exception.filter.ts) | Global HTTP exception response formatter |
| [backend/Dockerfile](../backend/Dockerfile) | Backend dev container image definition |
| [backend/.env.example](../backend/.env.example) | Template for backend environment variables (copy to root `.env`) |
| [frontend/](../frontend/) | React + Vite SPA |
| [frontend/src/App.tsx](../frontend/src/App.tsx) | Root route component (`TaskFlow` app shell with React Router) |
| [frontend/src/lib/utils.ts](../frontend/src/lib/utils.ts) | `cn()` utility for conditional Tailwind class merging (shadcn) |
| [frontend/vite.config.ts](../frontend/vite.config.ts) | Vite config — `@` alias and Vitest jsdom environment |
| [frontend/Dockerfile](../frontend/Dockerfile) | Frontend dev container image definition |
| [docker-compose.yml](../docker-compose.yml) | Orchestrates backend + frontend + PostgreSQL services |
| [.gitignore](../.gitignore) | Root ignore rules for env files, dist, and node_modules |
| [README.md](../README.md) | Setup instructions, environment variable table, and dev URLs |
| [CLAUDE.md](../CLAUDE.md) | Agentic workflow, coding principles, and project conventions |
| [docs/](.) | Documentation (you are here) |
| [docs/SRS.md](SRS.md) | Full functional and non-functional requirements, data model, API spec |
| [docs/ROADMAP.md](ROADMAP.md) | Development phases with implementation checklists |