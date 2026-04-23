# TaskFlow

TaskFlow is a local full-stack PoC for project task management with automatic task priority calculation.

## Prerequisites

- Node.js 20
- Docker
- Docker Compose

## Setup

```bash
cp backend/.env.example .env
```

Fill values in `.env`, then start the stack:

```bash
docker-compose up --build
docker compose exec backend npm run migration:run
docker-compose exec backend npm run seed
```

## Environment Variables

| Variable | Description |
|---|---|
| `DB_HOST` | Database host used by backend (`db` in Docker Compose). |
| `DB_PORT` | PostgreSQL port used by backend. |
| `DB_USER` | PostgreSQL username used by backend. |
| `DB_PASSWORD` | PostgreSQL password used by backend. |
| `DB_NAME` | PostgreSQL database name used by backend. |
| `JWT_ACCESS_SECRET` | Secret used to sign access tokens. |
| `JWT_ACCESS_EXPIRES_IN` | Access token TTL (for example `15m`). |
| `JWT_REFRESH_SECRET` | Secret used to sign refresh tokens. |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL (for example `7d`). |

## Development URLs

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`
- Swagger: `http://localhost:3000/api/docs`
- Health: `http://localhost:3000/health`
