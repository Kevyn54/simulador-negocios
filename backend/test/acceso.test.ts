import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createApp } from "../src/app.ts";

const url = process.env.TEST_DATABASE_URL;
assert.ok(url && new URL(url).pathname.endsWith("_test"));
const server = createApp(url).listen(0, "127.0.0.1");
let base: string;

before(async () => {
  if (!server.listening) await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  base = "http://127.0.0.1:" + address.port;
});
after(() => server.close());

function api(path: string, body?: object, cookie = "") {
  return fetch(base + path, {
    method: body ? (path === "/negocio" ? "PUT" : "POST") : "GET",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(body),
  });
}

const cuenta = () => ({ correo: randomUUID() + "@example.org", clave: "UnaClaveDePrueba42" });

function sesion(response: Response) {
  const value = response.headers.get("set-cookie") ?? "";
  assert.match(value, /HttpOnly/i);
  assert.match(value, /SameSite=Strict/i);
  return value.split(";")[0];
}

test("el registro abre una sesión y reserva el correo sin distinguir mayúsculas", async () => {
  const datos = cuenta();
  const alta = await api("/registro", datos);
  assert.equal(alta.status, 201);
  sesion(alta);
  assert.equal((await api("/registro", { ...datos, correo: datos.correo.toUpperCase() })).status, 409);
});

test("el inicio rechaza una clave incorrecta y renueva la sesión con la correcta", async () => {
  const datos = cuenta();
  const anterior = sesion(await api("/registro", datos));
  const rechazo = await api("/ingreso", { ...datos, clave: "OtraClaveDistinta" });
  assert.equal(rechazo.status, 401);
  assert.equal(rechazo.headers.get("set-cookie"), null);
  const ingreso = await api("/ingreso", datos);
  assert.equal(ingreso.status, 204);
  assert.notEqual(sesion(ingreso), anterior);
});

const negocio = {
  nombreComercial: "Taller", razonSocial: "Taller del Centro", ruc: "0123456789001",
  direccion: "Riobamba", telefono: "0991234567", regimen: "Régimen General",
  establecimiento: "002", puntoEmision: "003", topeConsumidorFinal: "35.25",
};

test("cada sesión solo permite leer y actualizar su Negocio", async () => {
  const a = sesion(await api("/registro", cuenta()));
  const b = sesion(await api("/registro", cuenta()));
  assert.equal((await api("/negocio")).status, 401);
  assert.equal((await api("/negocio", negocio)).status, 401);
  assert.equal((await api("/negocio", negocio, a)).status, 200);
  const otro = await api("/negocio?usuarioId=1", undefined, b);
  assert.equal(otro.status, 200);
  const datos = await otro.json();
  assert.equal(datos.ruc, "");
  assert.equal(datos.establecimiento, "001");
  assert.equal(datos.puntoEmision, "001");
  assert.equal(datos.topeConsumidorFinal, "50.00");
  const cambio = { ...negocio, nombreComercial: "Otro", usuarioId: "1" };
  assert.equal((await api("/negocio", cambio, b)).status, 200);
  assert.deepEqual(await (await api("/negocio", undefined, a)).json(), negocio);
  assert.equal((await (await api("/negocio", undefined, b)).json()).nombreComercial, "Otro");
});

test("el RUC exige 13 dígitos y los datos inválidos conservan la configuración", async () => {
  const cookie = sesion(await api("/registro", cuenta()));
  await api("/negocio", negocio, cookie);
  for (const cambio of [
    { ruc: "123456789012" }, { ruc: "12345678901234" }, { ruc: "123456789012A" },
    { ruc: 1234567890123 }, { topeConsumidorFinal: "-1" }, { topeConsumidorFinal: "10.123" },
    { puntoEmision: "1" }, { nombreComercial: " " },
  ]) {
    assert.equal((await api("/negocio", { ...negocio, ...cambio }, cookie)).status, 400);
  }
  assert.deepEqual(await (await api("/negocio", undefined, cookie)).json(), negocio);
});

test("al entrar de nuevo o cerrar sesión se revoca la cookie anterior", async () => {
  const datos = cuenta();
  const primera = sesion(await api("/registro", datos));
  await api("/negocio", negocio, primera);
  const actual = sesion(await api("/ingreso", datos));
  assert.equal((await api("/negocio", undefined, primera)).status, 401);
  assert.deepEqual(await (await api("/negocio", undefined, actual)).json(), negocio);
  assert.equal((await api("/salir", {}, actual)).status, 204);
  assert.equal((await api("/negocio", undefined, actual)).status, 401);
});

test("un formulario abierto antes de cambiar de cuenta no sobrescribe otro Negocio", async () => {
  const a = sesion(await api("/registro", cuenta()));
  const b = sesion(await api("/registro", cuenta()));
  const perfil = await api("/negocio", undefined, a);
  const revision = perfil.headers.get("x-perfil");
  assert.ok(revision);
  const cambio = await fetch(base + "/negocio", {
    method: "PUT",
    headers: { "Content-Type": "application/json", cookie: b, "X-Perfil": revision },
    body: JSON.stringify(negocio),
  });
  assert.equal(cambio.status, 409);
  assert.equal((await (await api("/negocio", undefined, b)).json()).ruc, "");
});

test("el Negocio solo admite los tres regímenes disponibles", async () => {
  const cookie = sesion(await api("/registro", cuenta()));
  for (const regimen of ["Régimen General", "RIMPE Emprendedor", "RIMPE Negocio Popular"]) {
    const r = await api("/negocio", { ...negocio, regimen }, cookie);
    assert.equal(r.status, 200);
    assert.equal((await r.json()).regimen, regimen);
  }
  assert.equal((await api("/negocio", { ...negocio, regimen: "Otro" }, cookie)).status, 400);
});
