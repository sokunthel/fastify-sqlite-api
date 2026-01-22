import fp from "fastify-plugin";
import Database from "better-sqlite3";

export default fp(async function (app, opts) {
  const filename = opts?.filename ?? "./dev.sqlite";
  const db = new Database(filename);

  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      value TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_records_name ON records(name);
  `);

  app.decorate("db", db);

  app.addHook("onClose", async () => {
    db.close();
  });
});
