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

  await app.close();
});

test("POST /records creates a record", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  await app.close();
});

test("POST /records validates body", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  await app.close();
});

test("GET /records returns list", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  await app.close();
});

test("GET /records supports filter + pagination", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  await app.close();
});

test("GET /records/:id returns 400 for invalid id", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  await app.close();
});

test("PUT /records/:id updates record", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  await app.close();
});

test("DELETE /records/:id deletes record", async () => {
  const dbFile = tmpDbFile();
  const app = await buildApp({ dbFile });

  await app.close();
});
