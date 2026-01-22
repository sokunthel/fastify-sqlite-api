# Fastify + SQLite CRUD API (CSV Import)

This project is a small, self-contained HTTP CRUD API built with **Fastify** and **SQLite**.
It loads records from a CSV file into a local SQLite database and exposes endpoints to create,
read, update, and delete those records.

The design intentionally favors **clarity, reliability, and minimal setup** to make it easy to
reason about during development and in an interview setting.

---

## Tech Stack

- **Node.js 18+**
- **Fastify** – lightweight, high-performance HTTP server
- **SQLite** (via `better-sqlite3`) – local embedded database
- **Zod** – runtime validation for requests
- **csv-parse** – CSV ingestion
- **Swagger / OpenAPI** – API documentation

---

## Project Structure

.
├── src/
│ └── server.js # Fastify app + routes
├── plugins/
│ └── db.js # SQLite initialization + schema
├── scripts/
│ └── importCsv.js # CSV → SQLite import script
├── dev.sqlite # Local database (created at runtime)
├── package.json
└── README.md

---

## Setup & Run

```bash
npm install
npm run dev

The server runs on: http://localhost:3000

Health check: GET /health

---

## Database
- SQLite database stored locally in dev.sqlite
- Schema is created automatically on server startup
- DB connection is registered as a Fastify plugin and shared across routes
- No ORM is used to keep data access explicit and easy to follow
- Schema initialization lives in:

Schema initialization lives in: plugins/db.js

---

## API Endpoints
Method	  Endpoint	      Description
GET	      /health	        Health check
POST	    /records	      Create a record
GET	      /records	      List records
GET	      /records/:id	  Get record by ID
PUT	      /records/:id	  Update a record
DELETE	  /records/:id	  Delete a record

## Query Parameters (GET /records)
- **limit** (default: 50)
- **offset** (default: 0)
- **name** (optional filter)

---

## Validation & Error Handling
- Request bodies and query parameters are validated using Zod
- Consistent HTTP status codes:
  - 201 for successful creation
  - 204 for successful deletion
  - 400 for invalid input
  - 404 for missing records

---

## CSV Import

Records are loaded from a CSV file using a standalone script.

npm run import:csv -- ./data.csv

- CSV headers are mapped directly to database columns
- Inserts run inside a transaction for performance
- Import logic lives in: scripts/importCsv.js
The mapping can be easily updated once the CSV format is known.

---

## Swagger / OpenAPI

Interactive API documentation is available via Swagger UI.

- Swagger UI: http://localhost:3000/docs
- OpenAPI JSON: http://localhost:3000/openapi.json
Swagger is generated from Fastify route schemas.

---

## Example curl Commands

curl http://localhost:3000/health

curl -X POST http://localhost:3000/records \
  -H "Content-Type: application/json" \
  -d '{"name":"example","value":"123"}'

curl http://localhost:3000/records
curl http://localhost:3000/records/1

curl -X PUT http://localhost:3000/records/1 \
  -H "Content-Type: application/json" \
  -d '{"value":"456"}'

curl -X DELETE http://localhost:3000/records/1

---

## Design Decisions
- Fastify over Express: faster, schema-driven, built-in OpenAPI support
- SQLite: no external dependencies, easy local persistence
- Explicit SQL: avoids ORM magic, makes data flow clear
- Minimal tooling: fewer moving parts, easier to debug under time pressure

---

## How This Scales

If this needed to grow beyond the exercise:
- Add indexes or unique constraints for upserts
- Add cursor-based pagination
- Add authentication middleware
- Swap SQLite for Postgres with minimal route changes
- Add automated tests

---

## Summary

This project demonstrates:
- API design fundamentals
- Data ingestion from CSV
- Clean server and database separation
- Practical validation and error handling
- Clear, explainable architecture
- The goal is correctness, clarity, and ease of iteration rather than over-engineering.
```
