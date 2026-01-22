import { buildApp } from "./app.js";

const app = await buildApp({ dbFile: process.env.DB_FILE ?? "./dev.sqlite" });

const port = Number(process.env.PORT ?? 3000);
app.listen({ port, host: "0.0.0.0" });
