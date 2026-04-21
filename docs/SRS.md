# Software Requirements Specification

## TaskFlow — Project Task Management System

**Version:** 1.0  
**Date:** April 2026
**Thesis Topic:** Development of an Information System for Project Task Management

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Overall Description](#2-overall-description)
3. [Functional Requirements](#3-functional-requirements)
4. [Non-Functional Requirements](#4-non-functional-requirements)
5. [Mathematical Model](#5-mathematical-model)
6. [System Architecture](#6-system-architecture)
7. [Database Design](#7-database-design)
8. [API Endpoints](#8-api-endpoints)

---

## 1. Introduction

### 1.1 Purpose

This document describes the software requirements for **TaskFlow** — a web-based information system for managing project tasks. It defines the functional and non-functional requirements, system architecture, data model, and mathematical model used for automatic task priority calculation.

### 1.2 Scope

TaskFlow allows users to create and manage projects, add and track tasks within those projects, collaborate with other users via invite codes, and receive automatically calculated task priorities based on a weighted scoring model. The system is intended as a proof-of-concept application developed as part of a university thesis.

### 1.3 Definitions and Abbreviations

| Term | Definition |
|------|------------|
| SRS | Software Requirements Specification |
| JWT | JSON Web Token — a standard for secure token-based authentication |
| ORM | Object-Relational Mapping |
| DTO | Data Transfer Object |
| API | Application Programming Interface |
| REST | Representational State Transfer |
| Owner | A user who created a specific project |
| Member | A user who joined a project via an invite code |
| Priority Score | A numeric value calculated automatically by the system based on task criteria |

### 1.4 Overview

The remainder of this document is organized as follows: Section 2 provides a general description of the system and its context. Section 3 defines the functional requirements. Section 4 covers non-functional requirements. Section 5 describes the mathematical model for priority calculation. Sections 6–8 cover architecture, database design, and API specification.

---

## 2. Overall Description

### 2.1 Product Perspective

TaskFlow is a standalone full-stack web application. It consists of three main components:

- A **React-based frontend** served via a browser.
- A **NestJS REST API backend** handling business logic and data access.
- A **PostgreSQL database** for persistent storage.

All three components are containerized and run locally via Docker Compose.

### 2.2 User Classes

There are two types of users in the system:

| User Type | Description |
|-----------|-------------|
| **Unauthenticated User** | Can access the registration and login pages only. |
| **Authenticated User** | Can create projects, manage their tasks, and join other projects via invite code. |

Within a project, authenticated users have one of two roles:

| Project Role | Description |
|--------------|-------------|
| **Owner** | The user who created the project. Has full control: create, edit, delete tasks and the project itself. Can generate and share the invite code. |
| **Member** | A user who joined the project via invite code. Can view all tasks and project progress in read-only mode. |

### 2.3 Operating Environment

- The application runs locally using Docker and Docker Compose.
- The frontend is accessible via a web browser (Chrome, Firefox, Edge — latest versions).
- No external hosting or cloud deployment is required.

### 2.4 Assumptions and Dependencies

- Users have Docker and Docker Compose installed on their machine.
- All configuration is provided via a `.env` file included in the repository.
- The system does not send email notifications or integrate with third-party services.

---

## 3. Functional Requirements

### 3.1 Authentication

| ID | Requirement |
|----|-------------|
| AUTH-01 | Users must be able to register using a name, email, and password. |
| AUTH-02 | Passwords must be securely hashed before storage (bcrypt). |
| AUTH-03 | Users must be able to log in using email and password. |
| AUTH-04 | The system must return an access token (JWT, 15 min TTL) and a refresh token (7 days TTL) upon successful login or registration. |
| AUTH-05 | Refresh tokens must be stored in the database in hashed form. |
| AUTH-06 | The `POST /auth/refresh` endpoint must accept a valid refresh token and return a new access token and a rotated refresh token. |
| AUTH-07 | The `POST /auth/logout` endpoint must invalidate the refresh token in the database. |
| AUTH-08 | The system must display appropriate error messages for invalid credentials (e.g., "Invalid email or password"). |
| AUTH-09 | Authenticated state must be preserved across page reloads using stored tokens. |

### 3.2 Projects

| ID | Requirement |
|----|-------------|
| PROJ-01 | An authenticated user must be able to create a new project by providing a title and optional description. |
| PROJ-02 | Upon project creation, the user is automatically assigned the **Owner** role for that project. |
| PROJ-03 | The system must generate a unique **invite code** for each project at creation time. |
| PROJ-04 | The Owner must be able to view and copy the invite code from the project settings. |
| PROJ-05 | An authenticated user must be able to join an existing project by submitting a valid invite code. |
| PROJ-06 | A user who joins via invite code is assigned the **Member** role for that project. |
| PROJ-07 | The main authenticated page must display a list of all projects the user is either Owner or Member of. |
| PROJ-08 | Each project in the list must show: project title, the user's role (Owner / Member), and overall task progress (e.g., 4/10 tasks done). |
| PROJ-09 | The Owner must be able to delete a project. A confirmation dialog must be shown before deletion. |
| PROJ-10 | Deleting a project must also delete all associated tasks and participant records. |

### 3.3 Task Management

| ID | Requirement |
|----|-------------|
| TASK-01 | The Owner must be able to create a task within a project. |
| TASK-02 | A task must include the following fields: title (required), description (optional), status, deadline (optional), assignee (optional), criticality, and dependencies. |
| TASK-03 | Task status must follow a Kanban model with three values: **To Do**, **In Progress**, **Done**. |
| TASK-04 | The assignee field must only allow selecting users who are participants (Owner or Members) of the project, or be left empty. |
| TASK-05 | The criticality field must allow the following values: **Low**, **Medium**, **High**, **Extra High**, **Max** — stored internally as integers 1–5. |
| TASK-06 | A task may declare one or more dependencies on other tasks within the same project ("depends on" relation). |
| TASK-07 | The Owner must be able to edit any task field after creation. |
| TASK-08 | The Owner must be able to delete a task. A confirmation dialog must be shown. |
| TASK-09 | Members may view task details but cannot create, edit, or delete tasks. |
| TASK-10 | The system must automatically calculate a **priority score** for each task based on the mathematical model described in Section 5. |
| TASK-11 | The priority score must be displayed as a separate column/field alongside each task. |

### 3.4 Project Detail Page — Task List View

| ID | Requirement |
|----|-------------|
| LIST-01 | The project detail page must contain two tabs: **List** and **Board**. |
| LIST-02 | The **List** tab must show all tasks of the project in a tabular or card layout. |
| LIST-03 | The list must support sorting by: **priority score** (default), **deadline**, and **assignee**. |
| LIST-04 | It must be possible to filter tasks by a specific participant (show only tasks assigned to a selected user). |
| LIST-05 | Each task row must display: title, status, assignee, deadline, criticality, and priority score. |

### 3.5 Project Detail Page — Kanban Board View

| ID | Requirement |
|----|-------------|
| BOARD-01 | The **Board** tab must display tasks organized into three columns: **To Do**, **In Progress**, **Done**. |
| BOARD-02 | Each task card on the board must show: title, assignee, deadline, and priority score. |
| BOARD-03 | The Owner must be able to drag and drop task cards between columns to change their status. |
| BOARD-04 | Members view the board in read-only mode (no drag-and-drop). |

### 3.6 Weight Configuration

| ID | Requirement |
|----|-------------|
| WEIGHT-01 | The Owner must be able to configure the weights used in the priority calculation formula from the project settings. |
| WEIGHT-02 | Three weights must be configurable: weight for urgency (W₁), weight for criticality (W₂), and weight for dependency count (W₃). |
| WEIGHT-03 | Default values must be provided (e.g., W₁ = 0.5, W₂ = 0.3, W₃ = 0.2). |
| WEIGHT-04 | The sum of all weights must equal 1.0. The system must validate this constraint and show an error if violated. |
| WEIGHT-05 | When weights are updated, the system must recalculate the priority scores of all tasks in the project. |

---

## 4. Non-Functional Requirements

### 4.1 Usability

- The interface must be responsive and functional on both desktop and mobile screen sizes.
- UI must be clean and consistent across all pages, using a unified color scheme and typography.
- All destructive actions (delete project, delete task) must require explicit user confirmation via a modal dialog.

### 4.2 Performance

- API responses for list endpoints must return within 500ms under normal local load.
- Priority score recalculation for a project must complete synchronously within the same request cycle.

### 4.3 Security

- All passwords must be hashed using bcrypt before storage.
- All protected endpoints must require a valid JWT access token in the `Authorization: Bearer` header.
- Refresh tokens must be stored as hashed values in the database.
- Users must not be able to access or modify projects they are not a participant of.

### 4.4 Maintainability

- The backend must follow NestJS modular architecture: each domain (auth, users, projects, tasks) is a separate module.
- All request/response shapes must be defined using DTOs with validation via `class-validator`.
- A global `HttpExceptionFilter` must be implemented to return standardized JSON error responses.
- Swagger documentation must be available at `/api/docs` when the backend is running.

### 4.5 Deployment

- The full application (frontend, backend, database) must be launchable with a single command: `docker-compose up`.
- A `.env` file with default configuration values must be included in the repository.
- A `README.md` must document setup steps and environment variables.

---

## 5. Mathematical Model

### 5.1 Overview

Each task in the system receives an automatically calculated **priority score** based on three criteria: urgency relative to the deadline, criticality assigned by the user, and the number of other tasks that depend on this task. This score is used to rank tasks and help the project team focus on what matters most.

### 5.2 Criteria and Score Derivation

**Criterion 1 — Urgency (U)**

Urgency is calculated automatically from the task's deadline and the current date:

U = max(0, 1 - (daysUntilDeadline / maxDays))

Where `maxDays` is a normalization constant (e.g., 30 days). If no deadline is set, U = 0. If the deadline has already passed, U = 1 (maximum urgency).

**Criterion 2 — Criticality (C)**

Criticality is assigned manually by the user at task creation or during editing. The user selects from a qualitative scale, which maps to a normalized numeric value:

| Label | Internal Value | Normalized Score |
|-------|----------------|-----------------|
| Low | 1 | 0.20 |
| Medium | 2 | 0.40 |
| High | 3 | 0.60 |
| Extra High | 4 | 0.80 |
| Max | 5 | 1.00 |

**Criterion 3 — Dependency Count (D)**

The dependency count is derived automatically from the database. It represents the number of other tasks within the same project that declare a "depends on" relationship pointing to this task (i.e., how many tasks are blocked by this one):

D = dependentTaskCount / max(1, maxDependentCount)

Where `maxDependentCount` is the highest dependency count among all tasks in the project, used for normalization.

### 5.3 Priority Score Formula

The final priority score is calculated as a weighted sum:

P = W₁ × U + W₂ × C + W₃ × D

Where:
- **W₁** — weight for urgency
- **W₂** — weight for criticality  
- **W₃** — weight for dependency count
- **W₁ + W₂ + W₃ = 1.0** (required constraint)

Default weights: W₁ = 0.5, W₂ = 0.3, W₃ = 0.2.

The resulting score **P** lies in the range [0, 1]. A higher value indicates higher priority.

### 5.4 Application in the System

- Priority scores are displayed as a separate column in the task list and on Kanban cards.
- The task list is sorted by priority score in descending order by default.
- Scores are recalculated whenever: a task's deadline, criticality, or dependencies change; a new task dependency is added or removed; or the project owner updates the weight configuration.

### 5.5 Experimental Validation

The experimental section of the thesis will compare automatically calculated priority scores with priorities assigned manually by project participants. This comparison will be conducted on a sample dataset to evaluate the relevance and accuracy of the model.

---

## 6. System Architecture

### 6.1 High-Level Overview

┌─────────────────────────────────────────────────────────────┐
│                        Docker Compose                        │
│                                                             │
│   ┌──────────────┐    ┌──────────────┐    ┌─────────────┐  │
│   │   Frontend   │    │   Backend    │    │  PostgreSQL │  │
│   │  React/Vite  │───▶│   NestJS     │───▶│  Database   │  │
│   │ TailwindCSS  │    │   REST API   │    │  TypeORM    │  │
│   │  Port: 5173  │    │  Port: 3000  │    │  Port: 5432 │  │
│   └──────────────┘    └──────────────┘    └─────────────┘  │
└─────────────────────────────────────────────────────────────┘

### 6.2 Frontend Structure

The frontend is a Single Page Application (SPA) built with React and Vite. Key pages:

| Route | Page | Access |
|-------|------|--------|
| `/login` | Login Page | Public |
| `/register` | Registration Page | Public |
| `/projects` | My Projects (dashboard) | Authenticated |
| `/join` | Join Project by Invite Code | Authenticated |
| `/projects/:id` | Project Detail (List + Board tabs) | Owner / Member |
| `/projects/:id/settings` | Project Settings (weights, invite code) | Owner only |

### 6.3 Backend Module Structure

src/
├── auth/           # Registration, login, refresh, logout
├── users/          # User profile, user lookup
├── projects/       # Project CRUD, invite code logic
├── tasks/          # Task CRUD, dependency management
├── priority/       # Priority score calculation service
├── health/         # Health check endpoint (e.g. GET /health)
├── common/         # Guards, filters, interceptors, DTOs
├── migrations/     # TypeORM database migrations
├── seeds/          # Database seeders (sample users, projects, tasks)
└── tests/          # Backend e2e and integration tests (run per phase)


### 6.4 Frontend Structure (tests)

src/
├── pages/
├── components/
├── store/
├── api/
└── tests/          # Frontend unit and component tests (run per phase)

---

## 7. Database Design

### 7.1 Entities

**users**

| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| name | VARCHAR | |
| email | VARCHAR | Unique |
| password_hash | VARCHAR | bcrypt |
| created_at | TIMESTAMP | |

**refresh_tokens**

| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| user_id | UUID | FK → users |
| token_hash | VARCHAR | hashed refresh token |
| expires_at | TIMESTAMP | |

**projects**

| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| title | VARCHAR | |
| description | TEXT | Nullable |
| invite_code | VARCHAR | Unique, generated |
| owner_id | UUID | FK → users |
| weight_urgency | FLOAT | Default 0.5 |
| weight_criticality | FLOAT | Default 0.3 |
| weight_dependencies | FLOAT | Default 0.2 |
| created_at | TIMESTAMP | |

**project_members**

| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| project_id | UUID | FK → projects |
| user_id | UUID | FK → users |
| role | ENUM | 'owner' / 'member' |
| joined_at | TIMESTAMP | |

**tasks**

| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| project_id | UUID | FK → projects |
| title | VARCHAR | |
| description | TEXT | Nullable |
| status | ENUM | 'todo' / 'in_progress' / 'done' |
| deadline | TIMESTAMP | Nullable |
| assignee_id | UUID | FK → users, Nullable |
| criticality | INTEGER | 1–5 |
| priority_score | FLOAT | Calculated, stored |
| created_at | TIMESTAMP | |

**task_dependencies**

| Column | Type | Notes |
|--------|------|-------|
| task_id | UUID | FK → tasks |
| depends_on_task_id | UUID | FK → tasks |

> Primary key is composite: (task_id, depends_on_task_id)

### 7.2 Relationships

- One **user** → many **projects** (as owner).
- One **project** → many **project_members** (many-to-many between users and projects).
- One **project** → many **tasks**.
- One **task** → many **task_dependencies** (self-referencing many-to-many within a project).
- One **user** → many **tasks** (as assignee).

---

## 8. API Endpoints

### 8.1 Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | No | Register a new user |
| POST | `/auth/login` | No | Log in, receive access + refresh tokens |
| POST | `/auth/refresh` | No | Exchange refresh token for new token pair |
| POST | `/auth/logout` | Yes | Invalidate refresh token |

### 8.2 Projects

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/projects` | Yes | Any | List all projects for current user |
| POST | `/projects` | Yes | — | Create a new project |
| GET | `/projects/:id` | Yes | Owner/Member | Get project details |
| PATCH | `/projects/:id` | Yes | Owner | Update project title, description, or weights |
| DELETE | `/projects/:id` | Yes | Owner | Delete project and all its tasks |
| POST | `/projects/join` | Yes | — | Join a project using invite code |
| GET | `/projects/:id/invite-code` | Yes | Owner | Retrieve the project's invite code |

### 8.3 Tasks

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/projects/:id/tasks` | Yes | Owner/Member | List all tasks in project |
| POST | `/projects/:id/tasks` | Yes | Owner | Create a new task |
| GET | `/projects/:id/tasks/:taskId` | Yes | Owner/Member | Get task details |
| PATCH | `/projects/:id/tasks/:taskId` | Yes | Owner | Edit task |
| DELETE | `/projects/:id/tasks/:taskId` | Yes | Owner | Delete task |
| PATCH | `/projects/:id/tasks/:taskId/status` | Yes | Owner | Update task status |

### 8.4 Users

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/users/me` | Yes | Get current user profile |
