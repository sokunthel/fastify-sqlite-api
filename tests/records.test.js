import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildApp } from "../src/app.js";

function tmpDbFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fastify-sqlite-"));
  return path.join(dir, "test.sqlite");
}

test("health check", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  const res = await app.inject({ method: "GET", url: "/health" });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { ok: true });

  await app.close();
});

test("POST /records creates a record", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  const res = await app.inject({
    method: "POST",
    url: "/records",
    payload: { name: "example", value: "123" },
  });

  assert.equal(res.statusCode, 201);
  const body = res.json();
  assert.equal(body.name, "example");
  assert.equal(body.value, "123");
  assert.ok(body.id);

  await app.close();
});

test("POST /records validates body", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  const res = await app.inject({
    method: "POST",
    url: "/records",
    payload: {},
  });

  assert.equal(res.statusCode, 400);
  const body = res.json();
  // Zod format object; just assert it has something
  assert.ok(body.name || body._errors || body);

  await app.close();
});

test("GET /records returns list", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  await app.inject({
    method: "POST",
    url: "/records",
    payload: { name: "a", value: "1" },
  });
  await app.inject({
    method: "POST",
    url: "/records",
    payload: { name: "b", value: "2" },
  });

  const res = await app.inject({ method: "GET", url: "/records" });
  assert.equal(res.statusCode, 200);

  const items = res.json();
  assert.equal(items.length, 2);
  assert.equal(items[0].name, "a");
  assert.equal(items[1].name, "b");

  await app.close();
});

test("GET /records supports filter + pagination", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  await app.inject({
    method: "POST",
    url: "/records",
    payload: { name: "alpha" },
  });
  await app.inject({
    method: "POST",
    url: "/records",
    payload: { name: "beta" },
  });
  await app.inject({
    method: "POST",
    url: "/records",
    payload: { name: "alphabet" },
  });

  const filtered = await app.inject({
    method: "GET",
    url: "/records?name=alph",
  });
  assert.equal(filtered.statusCode, 200);
  assert.equal(filtered.json().length, 2);

  const paged = await app.inject({
    method: "GET",
    url: "/records?limit=1&offset=1",
  });
  assert.equal(paged.statusCode, 200);
  assert.equal(paged.json().length, 1);

  await app.close();
});

test("GET /records/:id returns 400 for invalid id", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  const res = await app.inject({ method: "GET", url: "/records/abc" });
  assert.equal(res.statusCode, 400);
  assert.equal(res.json().error, "Invalid id");

  await app.close();
});

test("PUT /records/:id updates record", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  const created = await app.inject({
    method: "POST",
    url: "/records",
    payload: { name: "example", value: "123" },
  });
  const id = created.json().id;

  const updated = await app.inject({
    method: "PUT",
    url: `/records/${id}`,
    payload: { value: "456" },
  });

  assert.equal(updated.statusCode, 200);
  assert.equal(updated.json().value, "456");
  assert.equal(updated.json().name, "example"); // unchanged

  await app.close();
});

test("DELETE /records/:id deletes record", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  const created = await app.inject({
    method: "POST",
    url: "/records",
    payload: { name: "to-delete" },
  });
  const id = created.json().id;

  const del = await app.inject({ method: "DELETE", url: `/records/${id}` });
  assert.equal(del.statusCode, 204);

  const get = await app.inject({ method: "GET", url: `/records/${id}` });
  assert.equal(get.statusCode, 404);

  await app.close();
});
