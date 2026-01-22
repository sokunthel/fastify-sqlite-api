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

    // TODO: insert record into DB
    // TODO: return created record

    return reply.code(501).send({
      error: "Not implemented yet",
    });
  });

  // Read (list)
  app.get("/records", async (req) => {
    // TODO: fetch list of records
    return [];
  });

  // Read (single)
  app.get("/records/:id", async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return reply.code(400).send({ error: "Invalid id" });
    }

    // TODO: fetch record by id

    return reply.code(404).send({ error: "Not found" });
  });

  // Update
  app.put("/records/:id", async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return reply.code(400).send({ error: "Invalid id" });
    }

    const parsed = CreateRecordSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send(parsed.error.format());
    }

    // TODO: update record
    // TODO: return updated record

    return reply.code(501).send({
      error: "Not implemented yet",
    });
  });

  // Delete
  app.delete("/records/:id", async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return reply.code(400).send({ error: "Invalid id" });
    }

    // TODO: delete record

    return reply.code(204).send();
  });

  return app;
}
