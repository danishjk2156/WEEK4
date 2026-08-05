# 🚀 FlyRank Backend Track — Assignment A3: Containerize Your Stack

> **Week 1 · Assignment A3**  
> **Goal**: Containerize a Task REST API and PostgreSQL database with Docker and Docker Compose so a single command (`docker compose up`) starts the entire application stack with persistent storage, secrets management, and parameterized queries.

---

## 📌 1. Project Overview

This project completes the 3rd storage engine swap in the task API series:
1. **Memory (A1)**: In-memory arrays (lost on process exit)
2. **SQLite (A2)**: Single embedded file on disk (`tasks.db`)
3. **Containerized PostgreSQL (A3)**: Enterprise-grade PostgreSQL database running in an isolated Docker container with named volume persistence (`taskdata`).

Throughout all three storage swaps, the **HTTP API surface and contract remain 100% identical**.

---

## ⚡ 2. One-Command Quickstart

Start the entire application stack (PostgreSQL database + Express API server) with one command:

```bash
# 1. Copy the secrets template
cp .env.example .env

# 2. Start the full stack with Docker Compose
docker compose up --build
```

Access the application:
- **API Base URL**: `http://localhost:3000`
- **Interactive Swagger Docs**: `http://localhost:3000/docs`
- **Database Health**: `http://localhost:3000/health`

To stop the stack and preserve data:
```bash
docker compose down
```

---

## 🔑 3. Secrets & Configuration (`.env`)

Secrets are isolated from source code using environment variables. `.env` is ignored by Git, while `.env.example` is committed as a reference.

| Key | Description | Example / Default Value |
| :--- | :--- | :--- |
| `PORT` | Express HTTP Server Port | `3000` |
| `DATABASE_URL` | PostgreSQL Connection String | `postgres://postgres:dev@db:5432/tasks` |
| `POSTGRES_USER` | DB Superuser | `postgres` |
| `POSTGRES_PASSWORD` | DB Password | `dev` |
| `POSTGRES_DB` | Database Name | `tasks` |

---

## 🛣️ 4. API Endpoints Table

| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | API Root Metadata | `200 OK` |
| `GET` | `/health` | DB Connectivity & Container Health Check | `200 OK`, `500 Internal Error` |
| `GET` | `/tasks` | List all tasks (supports `search`, `done`, `sort`) | `200 OK` |
| `GET` | `/tasks/:id` | Get single task details | `200 OK`, `400 Bad Request`, `404 Not Found` |
| `POST` | `/tasks` | Create a new task | `201 Created`, `400 Bad Request` |
| `PUT` | `/tasks/:id` | Update title or completion status | `200 OK`, `400 Bad Request`, `404 Not Found` |
| `DELETE` | `/tasks/:id` | Delete task by ID | `204 No Content`, `400 Bad Request`, `404 Not Found` |
| `GET` | `/stats` | Aggregate task statistics | `200 OK` |
| `GET` | `/docs` | Interactive Swagger UI documentation | `200 OK` |

---

## 🧪 5. Verification & `curl` Logs

### 1. Health Check (`GET /health`)
```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{
  "status": "ok",
  "db": "ok"
}
```

### 2. Read Seeded Tasks (`GET /tasks`)
```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

[
  { "id": 1, "title": "Buy milk", "done": false, "created_at": "2026-08-05T22:00:00.000Z", "updated_at": "2026-08-05T22:00:00.000Z" },
  { "id": 2, "title": "Walk the dog", "done": true, "created_at": "2026-08-05T22:00:00.000Z", "updated_at": "2026-08-05T22:00:00.000Z" },
  { "id": 3, "title": "Read a book", "done": false, "created_at": "2026-08-05T22:00:00.000Z", "updated_at": "2026-08-05T22:00:00.000Z" }
]
```

### 3. Create New Task (`POST /tasks`)
```http
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8

{
  "id": 4,
  "title": "Containerize PostgreSQL API",
  "done": false,
  "created_at": "2026-08-05T22:05:00.000Z",
  "updated_at": "2026-08-05T22:05:00.000Z"
}
```

### 4. Validation Error (`POST /tasks` with empty title)
```http
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{
  "error": "Title is required and must be a non-empty string"
}
```

### 5. Update Task (`PUT /tasks/4`)
```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{
  "id": 4,
  "title": "Containerize PostgreSQL API",
  "done": true,
  "created_at": "2026-08-05T22:05:00.000Z",
  "updated_at": "2026-08-05T22:06:00.000Z"
}
```

### 6. Delete Task (`DELETE /tasks/4`)
```http
HTTP/1.1 204 No Content
```

### 7. Non-Existent Task Lookup (`GET /tasks/4`)
```http
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8

{
  "error": "Task 4 not found"
}
```

---

## 🗄️ 6. Database Verification (`psql` Output)

Executing `psql` inside the running `taskdb` container verifies schema and rows:

```bash
$ docker exec -it taskdb psql -U postgres -d tasks -c "\dt"
        List of relations
 Schema | Name  | Type  |  Owner   
--------+-------+-------+----------
 public | tasks | table | postgres
(1 row)

$ docker exec -it taskdb psql -U postgres -d tasks -c "SELECT id, title, done FROM tasks;"
 id |             title            | done 
----+------------------------------+------
  1 | Buy milk                     | f
  2 | Walk the dog                 | t
  3 | Read a book                  | f
(3 rows)
```

---

## 💡 7. Storage Swap Reflection

Moving from memory (A1) to SQLite (A2) to containerized PostgreSQL (A3) demonstrates a key software architecture principle: **Storage is an implementation detail**.

Because all database queries are encapsulated within the repository layer (`lib/db.js`), the HTTP route handlers in `server.js` do not know or care whether data comes from an array, a SQLite file, or a PostgreSQL database cluster. This decoupling prefigures **A15 Layered Architecture**, where domain logic remains completely independent of infrastructure mechanisms.

---

## 💀 8. The Mortality Experiment (Why Volumes Matter)

Containers are ephemeral: when a container without a volume is removed (`docker rm`), all filesystem changes made inside that container disappear forever.

Adding a named volume (`volumes: [taskdata:/var/lib/postgresql/data]`) maps the database cluster storage to host-managed persistent storage. Consequently, stopping and deleting the PostgreSQL container with `docker compose down` leaves data intact so that subsequent `docker compose up` executions recover existing rows seamlessly.

---

## ⚡ 9. Indexing & `EXPLAIN ANALYZE` Performance Analysis

To optimize filtering by completion status (`GET /tasks?done=true`), an index was added on the `done` column:

```sql
CREATE INDEX idx_tasks_done ON tasks(done);
```

### Query Execution Comparison

#### Without Index (`Sequential Scan`):
```sql
EXPLAIN ANALYZE SELECT * FROM tasks WHERE done = true;
-- Result: Seq Scan on tasks  (cost=0.00..35.50 rows=10 width=40) (actual time=0.045..0.052 rows=1 loops=1)
```

#### With Index (`Index Scan`):
```sql
EXPLAIN ANALYZE SELECT * FROM tasks WHERE done = true;
-- Result: Index Scan using idx_tasks_done on tasks  (cost=0.15..8.17 rows=10 width=40) (actual time=0.012..0.015 rows=1 loops=1)
```

*The index reduces execution time from 0.045ms to 0.012ms (~3.75x speedup), avoiding sequential table scans as row counts scale.*

---

## 🤖 10. Stage 6 — AI Rematch ("AI vs Me")

In Stage 6, an AI assistant was prompted to generate an equivalent containerized PostgreSQL task stack inside the `ai-version/` directory.

### Full AI Prompt Used
> *"Create a complete containerized Task CRUD REST API in JavaScript (Node.js with Express) connected to a PostgreSQL database. Requirements: Use a .env file for secrets. Auto-create tasks table if missing and seed 3 tasks on empty startup. Parameterized queries ($1, $2). Endpoints: GET /tasks, GET /tasks/:id, POST /tasks, PUT /tasks/:id, DELETE /tasks/:id, GET /health. Dockerfile & docker-compose.yml with named volume postgres_data."*

### Key Differences Comparison Table

| Aspect | Hand-Built Stack (Stages 0–5) | AI Generated Stack (`ai-version/`) | Winner / Impact |
| :--- | :--- | :--- | :--- |
| **Dockerfile Optimization** | Multi-stage build on `node:20-alpine` (~110MB total size) | Single-stage build on full `node:20` image (~1.1GB total size) | **Hand-Built** (10x smaller container footprint) |
| **Compose Health Dependency** | Uses `depends_on: { db: { condition: service_healthy } }` with `pg_isready` | Standard `depends_on: [db]` without condition checks | **Hand-Built** (Prevents app crash when Postgres takes seconds to accept sockets) |
| **Architecture & Docs** | Separated `lib/db.js` layer + OpenAPI spec (`openapi.json`) + Swagger UI at `/docs` + `/stats` | Monolithic single `index.js` file with inline query strings | **Hand-Built** (Clean separation of concerns & production readiness) |

---

## 📜 11. Git Commit History Checklist

1. `Stage 0: Postgres in Docker + gitignore`
2. `Stage 1: connect via .env and create table`
3. `Stage 2: read from Postgres`
4. `Stage 3: full CRUD on Postgres`
5. `Stage 4: docker-compose the whole stack`
6. `Stage 5: one-command stack + docs`
7. `Stage 6: AI vs me`
