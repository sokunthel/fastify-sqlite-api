import Fastify from "fastify";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";
import { z } from "zod";
import dbPlugin from "../plugins/db.js";

const app = Fastify({ logger: true });

await app.register(dbPlugin, {
  filename: process.env.DB_FILE ?? "./dev.sqlite",
});

// Health check
app.get(
  "/health",
  {
    schema: {
      summary: "Health check",
      response: {
        200: {
          type: "object",
          properties: {
            ok: { type: "boolean" },
          },
        },
      },
    },
  },
  async () => ({ ok: true }),
);

// Swagger / OpenAPI
await app.register(swagger, {
  openapi: {
    info: {
      title: "Fastify SQLite API",
      description: "CRUD API backed by SQLite",
      version: "1.0.0",
    },
  },
});

await app.register(swaggerUI, {
  routePrefix: "/docs",
  uiConfig: {
    docExpansion: "list",
    deepLinking: false,
  },
});

const CreateRecordSchema = z.object({
  name: z.string().min(1),
  value: z.string().optional(),
});

// Create
app.post(
  "/records",
  {
    schema: {
      summary: "Create a record",
      body: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string" },
          value: { type: "string" },
        },
      },
      response: {
        201: {
          type: "object",
          properties: {
            id: { type: "number" },
            name: { type: "string" },
            value: { type: "string", nullable: true },
            created_at: { type: "string" },
            updated_at: { type: "string" },
          },
        },
      },
    },
  },
  async (req, reply) => {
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
  },
);

// Read (list)
app.get(
  "/records",
  {
    schema: {
      summary: "List records",
      querystring: {
        type: "object",
        properties: {
          limit: { type: "number", default: 50 },
          offset: { type: "number", default: 0 },
          name: { type: "string" },
        },
      },
      response: {
        200: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "number" },
              name: { type: "string" },
              value: { type: "string", nullable: true },
              created_at: { type: "string" },
              updated_at: { type: "string" },
            },
          },
        },
      },
    },
  },
  async (req) => {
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
  },
);

// Read (single)
app.get(
  "/records/:id",
  {
    schema: {
      summary: "Get record by ID",
      params: {
        type: "object",
        properties: {
          id: { type: "number" },
        },
        required: ["id"],
      },
    },
  },
  async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id))
      return reply.code(400).send({ error: "Invalid id" });

    const row = app.db.prepare(`SELECT * FROM records WHERE id = ?`).get(id);
    if (!row) return reply.code(404).send({ error: "Not found" });
    return row;
  },
);

// Update
app.put(
  "/records/:id",
  {
    schema: {
      summary: "Update a record (partial body allowed)",
      params: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "Record ID (path param)" },
        },
      },
      body: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          value: { type: "string" },
        },
      },
      response: {
        200: {
          type: "object",
          properties: {
            id: { type: "number" },
            name: { type: "string" },
            value: { type: "string", nullable: true },
            created_at: { type: "string" },
            updated_at: { type: "string" },
          },
        },
        400: {
          description: "Invalid id OR body validation error",
          oneOf: [
            {
              type: "object",
              required: ["error"],
              properties: { error: { type: "string" } },
            },
            {
              type: "object",
              additionalProperties: true,
            },
          ],
        },
        404: {
          type: "object",
          required: ["error"],
          properties: { error: { type: "string" } },
        },
      },
    },
  },
  async (req, reply) => {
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
  },
);

// Delete
app.delete(
  "/records/:id",
  {
    schema: {
      summary: "Delete a record",
      params: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "number", description: "Record ID" },
        },
      },
      response: {
        204: {
          description: "Deleted successfully",
        },
        400: {
          description: "Invalid ID",
          type: "object",
          properties: {
            error: { type: "string" },
          },
          example: { error: "Invalid id" },
        },
        404: {
          description: "Record not found",
          type: "object",
          properties: {
            error: { type: "string" },
          },
          example: { error: "Not found" },
        },
      },
    },
  },
  async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return reply.code(400).send({ error: "Invalid id" });
    }

    const result = app.db.prepare(`DELETE FROM records WHERE id = ?`).run(id);
    if (result.changes === 0) {
      return reply.code(404).send({ error: "Not found" });
    }

    return reply.code(204).send();
  },
);

const port = Number(process.env.PORT ?? 3000);
app.listen({ port, host: "0.0.0.0" });
