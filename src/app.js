import Fastify from "fastify";
import { z } from "zod";
import dbPlugin from "../plugins/db.js";

export async function buildApp({ dbFile } = {}) {
  const app = Fastify({ logger: false });

  await app.register(dbPlugin, { filename: dbFile ?? "./dev.sqlite" });

  app.get("/health", async () => ({ ok: true }));

  const CreateRecordSchema = z.object({
    name: z.string().min(1),
    value: z.string().optional(),
  });

  // Create
  app.post("/records", async (req, reply) => {
    const parsed = CreateRecordSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send(parsed.error.format());

    const result = app.db
      .prepare(
        `INSERT INTO records (name, value, updated_at)
         VALUES (?, ?, datetime('now'))`,
      )
      .run(parsed.data.name, parsed.data.value ?? null);

    const record = app.db
      .prepare(`SELECT * FROM records WHERE id = ?`)
      .get(result.lastInsertRowid);

    return reply.code(201).send(record);
  });

  // Read (list)
  app.get("/records", async (req) => {
    const Query = z.object({
      limit: z.coerce.number().default(50),
      offset: z.coerce.number().default(0),
      name: z.string().optional(),
    });

    const q = Query.parse(req.query);

    if (q.name) {
      return app.db
        .prepare(
          `SELECT * FROM records
           WHERE name LIKE ?
           ORDER BY id ASC
           LIMIT ? OFFSET ?`,
        )
        .all(`%${q.name}%`, q.limit, q.offset);
    }

    return app.db
      .prepare(
        `SELECT * FROM records
         ORDER BY id ASC
         LIMIT ? OFFSET ?`,
      )
      .all(q.limit, q.offset);
  });

  // Read (single)
  app.get("/records/:id", async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id))
      return reply.code(400).send({ error: "Invalid id" });

    const row = app.db.prepare(`SELECT * FROM records WHERE id = ?`).get(id);
    if (!row) return reply.code(404).send({ error: "Not found" });
    return row;
  });

  // Update
  app.put("/records/:id", async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return reply.code(400).send({ error: "Invalid id" });
    }

    const parsed = CreateRecordSchema.partial().safeParse(req.body);
    if (!parsed.success) return reply.code(400).send(parsed.error.format());

    const existing = app.db
      .prepare(`SELECT * FROM records WHERE id = ?`)
      .get(id);
    if (!existing) return reply.code(404).send({ error: "Not found" });

    const name = parsed.data.name ?? existing.name;
    const value = parsed.data.value ?? existing.value;

    app.db
      .prepare(
        `UPDATE records
         SET name = ?, value = ?, updated_at = datetime('now')
         WHERE id = ?`,
      )
      .run(name, value, id);

    return app.db.prepare(`SELECT * FROM records WHERE id = ?`).get(id);
  });

  // Delete
  app.delete("/records/:id", async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return reply.code(400).send({ error: "Invalid id" });
    }

    const result = app.db.prepare(`DELETE FROM records WHERE id = ?`).run(id);
    if (result.changes === 0) {
      return reply.code(404).send({ error: "Not found" });
    }

    return reply.code(204).send();
  });

  return app;
}
