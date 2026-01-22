import fs from "node:fs";
import { parse } from "csv-parse";
import Database from "better-sqlite3";

async function readCsv(path) {
  const rows = [];

  await new Promise((resolve, reject) => {
    fs.createReadStream(path)
      .pipe(parse({ columns: true, skip_empty_lines: true, trim: true }))
      .on("data", (r) => rows.push(r))
      .on("end", resolve)
      .on("error", reject);
  });

  return rows;
}

async function main() {
  const csvPath = process.argv[2];
  if (!csvPath) {
    throw new Error("Usage: npm run import:csv -- <path-to-csv>");
  }

  const db = new Database(process.env.DB_FILE ?? "./dev.sqlite");
  const rows = await readCsv(csvPath);

  // Adjust mapping once CSV headers are known
  const insert = db.prepare(`
    INSERT INTO records (name, value, updated_at)
    VALUES (?, ?, datetime('now'))
  `);

  const tx = db.transaction((items) => {
    for (const r of items) {
      insert.run(r.name, r.value ?? null);
    }
  });

  tx(rows);

  console.log(`Imported ${rows.length} rows`);
  db.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
