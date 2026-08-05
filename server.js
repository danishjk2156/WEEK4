const express = require("express");
const swaggerUi = require("swagger-ui-express");
const openapiDoc = require("./openapi.json");
const { pool, initDb, formatTask } = require("./lib/db");

const app = express();
app.use(express.json());

// --- Stage 0 & 1: Root & Health ---
app.get("/", (req, res) => {
  res.json({
    name: "Task API",
    version: "1.0",
    endpoints: ["/tasks", "/stats", "/health", "/docs"],
  });
});

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1;");
    res.json({ status: "ok", db: "ok" });
  } catch (err) {
    console.error("Health check DB failure:", err);
    res.status(500).json({ status: "error", db: "disconnected" });
  }
});

// --- Stage 1 & 2: Read Tasks ---
app.get("/tasks", async (req, res) => {
  try {
    const { search, done, sort } = req.query;
    let query = "SELECT * FROM tasks";
    const params = [];
    const conditions = [];

    if (search && typeof search === "string" && search.trim() !== "") {
      params.push(`%${search.trim()}%`);
      conditions.push(`title ILIKE $${params.length}`);
    }

    if (done !== undefined) {
      const isDone = done === "true" || done === "1";
      params.push(isDone);
      conditions.push(`done = $${params.length}`);
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    if (sort === "title") {
      query += " ORDER BY title ASC";
    } else {
      query += " ORDER BY id ASC";
    }

    const { rows } = await pool.query(query, params);
    const tasks = rows.map(formatTask);
    res.json(tasks);
  } catch (err) {
    console.error("Error reading tasks:", err);
    res.status(500).json({ error: "Failed to read tasks from database" });
  }
});

app.get("/tasks/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: `Invalid task ID: ${req.params.id}` });
  }

  try {
    const { rows } = await pool.query("SELECT * FROM tasks WHERE id = $1", [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: `Task ${id} not found` });
    }
    res.json(formatTask(rows[0]));
  } catch (err) {
    console.error("Error reading task by id:", err);
    res.status(500).json({ error: "Failed to read task from database" });
  }
});

// --- Stage 3: Create Task ---
app.post("/tasks", async (req, res) => {
  const { title, done } = req.body || {};
  if (!title || typeof title !== "string" || title.trim() === "") {
    return res.status(400).json({ error: "Title is required and must be a non-empty string" });
  }

  const cleanTitle = title.trim();
  const isDone = Boolean(done);

  try {
    const { rows } = await pool.query(
      "INSERT INTO tasks (title, done) VALUES ($1, $2) RETURNING *",
      [cleanTitle, isDone]
    );
    res.status(201).json(formatTask(rows[0]));
  } catch (err) {
    console.error("Error creating task:", err);
    res.status(500).json({ error: "Failed to create task in database" });
  }
});

// --- Stage 3: Update & Delete Tasks ---
app.put("/tasks/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: `Invalid task ID: ${req.params.id}` });
  }

  const { title, done } = req.body || {};
  if (title === undefined && done === undefined) {
    return res.status(400).json({ error: "At least one of 'title' or 'done' must be provided" });
  }

  if (title !== undefined && (typeof title !== "string" || title.trim() === "")) {
    return res.status(400).json({ error: "Title must be a non-empty string" });
  }

  try {
    const existingRes = await pool.query("SELECT * FROM tasks WHERE id = $1", [id]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: `Task ${id} not found` });
    }

    const existing = existingRes.rows[0];
    const updatedTitle = title !== undefined ? title.trim() : existing.title;
    const updatedDone = done !== undefined ? Boolean(done) : existing.done;

    const { rows } = await pool.query(
      "UPDATE tasks SET title = $1, done = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *",
      [updatedTitle, updatedDone, id]
    );

    res.json(formatTask(rows[0]));
  } catch (err) {
    console.error("Error updating task:", err);
    res.status(500).json({ error: "Failed to update task in database" });
  }
});

app.delete("/tasks/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: `Invalid task ID: ${req.params.id}` });
  }

  try {
    const existingRes = await pool.query("SELECT * FROM tasks WHERE id = $1", [id]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: `Task ${id} not found` });
    }

    await pool.query("DELETE FROM tasks WHERE id = $1", [id]);
    res.status(204).send();
  } catch (err) {
    console.error("Error deleting task:", err);
    res.status(500).json({ error: "Failed to delete task from database" });
  }
});

// --- Stretch Goal: Stats Endpoint ---
app.get("/stats", async (req, res) => {
  try {
    const totalRes = await pool.query("SELECT COUNT(*) AS count FROM tasks");
    const completedRes = await pool.query("SELECT COUNT(*) AS count FROM tasks WHERE done = true");
    const pendingRes = await pool.query("SELECT COUNT(*) AS count FROM tasks WHERE done = false");

    res.json({
      total: parseInt(totalRes.rows[0].count, 10),
      completed: parseInt(completedRes.rows[0].count, 10),
      pending: parseInt(pendingRes.rows[0].count, 10),
    });
  } catch (err) {
    console.error("Error computing stats:", err);
    res.status(500).json({ error: "Failed to compute stats" });
  }
});

// --- Swagger UI Documentation ---
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapiDoc));

const PORT = process.env.PORT || 3000;

// Initialize DB schema & seed before listening
initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to start server due to DB initialization error:", err);
    process.exit(1);
  });
