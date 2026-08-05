# Stage 6: AI Rematch Prompt

```markdown
Create a complete containerized Task CRUD REST API in JavaScript (Node.js with Express) connected to a PostgreSQL database.

Requirements:
1. Environment & Configuration:
   - Use a `.env` file for secrets (`DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`).
   - Provide a `.env.example` with default placeholders.
   - Do NOT hardcode credentials anywhere in code or Docker files.

2. Database Setup:
   - Connect using the `pg` driver with parameterized queries (`$1`, `$2`, etc.) to prevent SQL injection.
   - Automatically create the `tasks` table if it does not exist (`id SERIAL PRIMARY KEY`, `title TEXT NOT NULL`, `done BOOLEAN NOT NULL DEFAULT FALSE`, `created_at TIMESTAMP`).
   - Seed rule: Seed exactly 3 example tasks ('Buy milk', 'Walk the dog', 'Read a book') ONLY if the table is empty on initial startup.

3. Endpoints (Strict CRUD API behavior):
   - `GET /tasks`: Return all tasks (200 OK).
   - `GET /tasks/:id`: Return single task by ID (200 OK) or 404 `{ "error": "Task not found" }`.
   - `POST /tasks`: Create task with title validation (201 Created). If title is missing/empty, return 400 `{ "error": "Title is required" }`.
   - `PUT /tasks/:id`: Update task title/done state (200 OK) or 404. Validation on title if supplied.
   - `DELETE /tasks/:id`: Delete task (204 No Content) or 404 `{ "error": "Task not found" }`.
   - `GET /health`: Healthcheck endpoint testing database connectivity.

4. Containerization & Docker Compose:
   - Write a production Dockerfile for the Express app.
   - Write a `docker-compose.yml` file defining two services (`api` and `db`).
   - The database service must use the official `postgres` image with a named volume `postgres_data` mounted to `/var/lib/postgresql/data` for row persistence across container restarts.
   - The stack must spin up with a single command: `docker compose up`.
```
