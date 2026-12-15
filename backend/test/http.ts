import { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createApp } from "../src/app.ts";

const url = process.env.TEST_DATABASE_URL;
assert.ok(url && new URL(url).pathname.endsWith("_test"));
const server = createApp(url).listen(0, "127.0.0.1");
export let base: string;

before(async () => {
  if (!server.listening) await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  base = "http://127.0.0.1:" + address.port;
});
after(() => server.close());

export async function negocio() {
  const alta = await fetch(base + "/registro", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo: randomUUID() + "@example.org", clave: "UnaClaveDePrueba42" }),
  });
  const cookie = alta.headers.get("set-cookie")!.split(";")[0];
  return async (ruta: string, datos?: object, estado = 200, metodo = datos ? "POST" : "GET") => {
    const r = await fetch(base + ruta, {
      method: metodo, headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!estado) return r.status;
    assert.equal(r.status, estado, ruta + ": " + r.status);
    if (r.headers.get("content-type")?.includes("application/json")) return r.json();
  };
}
