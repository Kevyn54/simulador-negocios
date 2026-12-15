import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { createApp } from "../src/app.ts";

test("GET /health confirma la conexión con PostgreSQL", async (t) => {
  const url = process.env.TEST_DATABASE_URL;
  assert.ok(url, "Define TEST_DATABASE_URL para las pruebas");
  const server = createApp(url).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const response = await fetch(`http://127.0.0.1:${address.port}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "OK", database: "connected" });
});
