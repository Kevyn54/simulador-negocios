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

async function catalogo() {
  const alta = await fetch(base + "/registro", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo: randomUUID() + "@example.org", clave: "UnaClaveDePrueba42" }),
  });
  const cookie = alta.headers.get("set-cookie")!.split(";")[0];
  return async (ruta = "", datos?: object, estado = datos ? (ruta ? 200 : 201) : 200) => {
    const respuesta = await fetch(base + "/productos" + ruta, {
      method: datos ? (ruta ? "PUT" : "POST") : "GET",
      headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    assert.equal(respuesta.status, estado);
    if (respuesta.ok) return respuesta.json();
  };
}

const bien = { tipo: "BIEN", nombre: "Café", codigo: "CAF", precioBase: "0.10", iva: "15%" };

test("calcula el precio final half-up y conserva las cuatro tarifas de IVA", async () => {
  const api = await catalogo();
  for (const iva of ["15%", "0%", "No Objeto", "Exento"]) {
    const producto = await api("", { ...bien, iva, codigo: "" });
    assert.ok(producto.codigo);
    assert.equal(producto.iva, iva);
    assert.equal(producto.precioFinal, iva === "15%" ? "0.12" : "0.10");
  }
  await api("", { ...bien, iva: "12%" }, 400);
});

test("la entrada inicial fija el Costo Promedio Ponderado y alerta al llegar al mínimo", async () => {
  const api = await catalogo();
  const p = await api("", { ...bien, stockInicial: "2.1234", costoInicial: "1.9876", stockMinimo: "2.1234" });
  assert.equal(p.stock, "2.1234");
  assert.equal(p.costoPromedioPonderado, "1.9876");
  assert.equal(p.stockBajo, true);
  const movimientos = await api("/" + p.id + "/kardex");
  assert.equal(movimientos.length, 1);
  assert.equal(movimientos[0].motivo, "Stock inicial");
  assert.equal(movimientos[0].entrada, "2.1234");
  assert.equal(movimientos[0].saldo, "2.1234");
  assert.equal(movimientos[0].costoUnitario, "1.9876");
  const vacio = await api("", { ...bien, codigo: "OTRO" });
  assert.deepEqual(await api("/" + vacio.id + "/kardex"), []);
  for (const stockInicial of ["-1", "0.00001", "abc"]) {
    await api("", { ...bien, codigo: "MAL", stockInicial }, 400);
  }
});

test("edita y busca por nombre, código o barras sin alterar existencias ni Kardex", async () => {
  const api = await catalogo();
  const p = await api("", { ...bien, stockInicial: "3", costoInicial: "1.5" });
  await api("", bien, 409);
  const cambio = { ...bien, nombre: "Cacao", codigo: "CAC1", precioBase: "10", iva: "0%",
    stockMinimo: "2", categoria: "Alimentos", unidad: "kg", codigoBarras: "501234" };
  await api("/" + p.id, cambio);
  for (const campo of ["stock", "stockInicial", "costoInicial", "costoPromedioPonderado"]) {
    await api("/" + p.id, { ...cambio, [campo]: "9" }, 400);
  }
  for (const q of ["cao", "cac1", "5012"]) {
    const lista = await api("?q=" + q);
    assert.equal(lista.length, 1);
    const [actual] = lista;
    assert.equal(actual.nombre, "Cacao");
    assert.equal(actual.precioFinal, "10.00");
    assert.equal(actual.unidad, "kg");
    assert.equal(actual.categoria, "Alimentos");
    assert.equal(actual.stock, "3.0000");
    assert.equal(actual.stockBajo, false);
    assert.equal(actual.costoPromedioPonderado, "1.5000");
  }
  assert.deepEqual(await api("?q=CAF"), []);
  assert.equal((await api("/" + p.id + "/kardex")).length, 1);
});

test("los servicios admiten costo referencial, sin stock, alerta ni movimientos", async () => {
  const api = await catalogo();
  const servicio = { ...bien, tipo: "SERVICIO" };
  const p = await api("", servicio);
  assert.equal(p.costoReferencial, "0.0000");
  assert.equal(p.stockBajo, false);
  const editado = await api("/" + p.id, { ...servicio, costoReferencial: "2.3456" });
  assert.equal(editado.costoReferencial, "2.3456");
  assert.deepEqual(await api("/" + p.id + "/kardex"), []);
  await api("", { ...servicio, codigo: "NO", stockInicial: "1" }, 400);
  await api("", { ...servicio, codigo: "NO", costoReferencial: "-1" }, 400);
  await api("/" + p.id, bien, 400);
});

test("cada Negocio tiene su propio catálogo, códigos y Kardex", async () => {
  const a = await catalogo();
  const b = await catalogo();
  const p = await a("", { ...bien, stockInicial: "1" });
  assert.equal((await fetch(base + "/productos")).status, 401);
  assert.deepEqual(await b("?q=CAF"), []);
  await b("/" + p.id + "/kardex", undefined, 404);
  await b("/" + p.id, { ...bien, nombre: "Ajeno" }, 404);
  await b("", { ...bien, nombre: "Otro" });
  assert.equal((await a())[0].nombre, "Café");
  assert.equal((await b())[0].nombre, "Otro");
});
