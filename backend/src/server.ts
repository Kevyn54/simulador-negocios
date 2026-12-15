import { createApp } from "./app.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Falta DATABASE_URL");

createApp(url).listen(4000, "0.0.0.0");
