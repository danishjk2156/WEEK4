const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL || 'postgres://postgres:dev@localhost:5432/tasks';

const pool = new Pool({
  connectionString
});

// Helper formatting function to return consistent JSON output
function formatTask(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    title: row.title,
    done: Boolean(row.done),
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

// Stage 0 & 1: Initialize database table & seed 3 initial tasks ONLY if table is empty
async function initDb() {
  const client = await pool.connect();
  try {
    // Create tasks table if missing
    await client.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        done BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Stretch goal: create index on done column for optimized filtering
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_tasks_done ON tasks(done);
    `);

    // Check if table is empty
    const res = await client.query('SELECT COUNT(*) AS count FROM tasks;');
    const count = parseInt(res.rows[0].count, 10);

    if (count === 0) {
      await client.query('BEGIN');
      await client.query('INSERT INTO tasks (id, title, done) VALUES ($1, $2, $3)', [1, 'Buy milk', false]);
      await client.query('INSERT INTO tasks (id, title, done) VALUES ($1, $2, $3)', [2, 'Walk the dog', true]);
      await client.query('INSERT INTO tasks (id, title, done) VALUES ($1, $2, $3)', [3, 'Read a book', false]);
      // Reset sequence so next auto-generated id is 4
      await client.query("SELECT setval(pg_get_serial_sequence('tasks', 'id'), 3, true)");
      await client.query('COMMIT');
      console.log('Seeded 3 initial tasks into PostgreSQL database');
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Error initializing database:', err);
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  pool,
  initDb,
  formatTask
};
