import assert from "node:assert/strict";
import { test } from "node:test";
import { negocio } from "./http.ts";

const perfil = {
  nombreComercial: "Panadería", razonSocial: "Panadería del Centro", ruc: "0123456789001",
  direccion: "Riobamba", telefono: "0991234567", regimen: "Régimen General",
  establecimiento: "001", puntoEmision: "001", topeConsumidorFinal: "50.00",
};

async function preparar() {
  const api = await negocio();
  await api("/negocio", perfil, 200, "PUT");
  const [final] = await api("/clientes");
  const p = await api("/productos", { tipo: "SERVICIO", nombre: "Entrega", precioBase: "10", iva: "15%" }, 201);
  const vender = (precioUnitario = "10", clienteId = final.id, estado = "Pagada") =>
    api("/ventas", { clienteId, formaPago: "Tarjeta", estado,
      lineas: [{ productoId: p.id, cantidad: 1, precioUnitario }] }, 201);
  return { api, vender, p };
}

test("una Venta activa solo admite una Factura incluso si se emite en paralelo", async () => {
  const { api, vender } = await preparar();
  const v = await vender("10", undefined, "Pendiente");
  const emitir = () => api("/facturas", { ventaId: v.id }, 0);
  assert.deepEqual((await Promise.all([emitir(), emitir()])).sort(), [201, 409]);
  const lista = await api("/facturas");
  assert.equal(lista.length, 1);
  assert.equal(lista[0].ventaId, v.id);
  assert.equal(lista[0].estado, "Autorizada (Simulada)");
  assert.equal((await api("/ventas"))[0].factura.id, lista[0].id);
});

test("secuenciales consecutivos y clave de 49 dígitos con Módulo 11 en ambiente de pruebas", async () => {
  const { api, vender } = await preparar();
  const ventas = await Promise.all([vender(), vender(), vender()]);
  const facturas = await Promise.all(ventas.map(v => api("/facturas", { ventaId: v.id }, 201)));
  assert.deepEqual(facturas.map(f => f.numero).sort(), [
    "001-001-000000001", "001-001-000000002", "001-001-000000003",
  ]);
  for (const f of facturas) {
    const clave = f.claveAcceso;
    assert.match(clave, /^\d{49}$/);
    const fecha = new Date(f.fecha).toLocaleDateString("en-GB", { timeZone: "America/Guayaquil" }).replaceAll("/", "");
    assert.equal(clave.slice(0, 39), fecha + "01" + perfil.ruc + "1" + f.numero.replaceAll("-", ""));
    assert.equal(clave[47], "1");
    // Validación por residuo de la clave completa, con los pesos de izquierda a derecha.
    const pesos = [7, 6, 5, 4, 3, 2];
    let suma = Number(clave[48]);
    for (let i = 0; i < 48; i++) suma += Number(clave[i]) * pesos[i % 6];
    assert.ok(suma % 11 === 0 || (suma % 11 === 2 && clave[48] === "1"));
  }
});

test("el tope incluye IVA, admite la igualdad y no consume números al bloquear", async () => {
  const { api, vender } = await preparar();
  await api("/negocio", { ...perfil, establecimiento: "002", puntoEmision: "007",
    topeConsumidorFinal: "11.50" }, 200, "PUT");
  const alta = await vender("10.01");
  const rechazo = await api("/facturas", { ventaId: alta.id }, 409);
  assert.match(rechazo.error, /Consumidor Final/);
  assert.match(rechazo.error, /11\.50/);
  assert.match(rechazo.error, /identific/i);
  assert.deepEqual(await api("/facturas"), []);
  const limite = await vender();
  assert.equal((await api("/facturas", { ventaId: limite.id }, 201)).numero, "002-007-000000001");
  const cliente = await api("/clientes", { tipo: "Cédula", identificacion: "0123456789", nombre: "Ana" }, 201);
  const nominativa = await vender("100", cliente.id);
  assert.equal((await api("/facturas", { ventaId: nominativa.id }, 201)).numero, "002-007-000000002");
});

test("el RIDE conserva emisor, Cliente y desglose de la Venta al emitir", async () => {
  const { api } = await preparar();
  const cliente = { tipo: "Pasaporte", identificacion: "AB123", nombre: "Ana", direccion: "Centro" };
  const c = await api("/clientes", cliente, 201);
  const lineas = [];
  for (const iva of ["15%", "0%", "No Objeto", "Exento"]) {
    const p = await api("/productos", { tipo: "SERVICIO", nombre: "Curso", precioBase: "10", iva }, 201);
    lineas.push({ productoId: p.id, cantidad: 1, valorDescuento: "1.00" });
  }
  const v = await api("/ventas", { clienteId: c.id, formaPago: "Efectivo", estado: "Pagada", lineas }, 201);
  const f = await api("/facturas", { ventaId: v.id }, 201);
  await api("/negocio", { ...perfil, nombreComercial: "Otro" }, 200, "PUT");
  await api("/clientes/" + c.id, { ...cliente, nombre: "Otro" }, 200, "PUT");
  const ride = await api("/facturas/" + f.id);
  assert.equal(ride.sello, "DOCUMENTO SIMULADO – SIN VALIDEZ TRIBUTARIA");
  assert.equal(ride.emisor.nombreComercial, perfil.nombreComercial);
  assert.equal(ride.cliente.nombre, cliente.nombre);
  assert.equal(ride.claveAcceso, f.claveAcceso);
  assert.equal(ride.venta.formaPago, "Efectivo");
  assert.equal(ride.venta.lineas.length, 4);
  assert.equal(ride.venta.lineas[0].nombre, "Curso");
  assert.equal(ride.venta.lineas[0].costoUnitario, undefined);
  assert.deepEqual(ride.subtotales, { "15%": "9.00", "0%": "9.00", "No Objeto": "9.00", Exento: "9.00" });
  assert.equal(ride.venta.descuento, "4.00");
  assert.equal(ride.venta.iva, "1.35");
  assert.equal(ride.venta.total, "37.35");
});

test("anular la Venta anula la Factura y no permite emitir de nuevo ni reutilizar su número", async () => {
  const { api, vender } = await preparar();
  const v = await vender();
  const f = await api("/facturas", { ventaId: v.id }, 201);
  await api("/ventas/" + v.id + "/anular", {});
  assert.equal((await api("/facturas/" + f.id)).estado, "Anulada");
  assert.equal((await api("/facturas"))[0].estado, "Anulada");
  await api("/facturas", { ventaId: v.id }, 409);
  const otra = await vender();
  await api("/ventas/" + otra.id + "/anular", {});
  await api("/facturas", { ventaId: otra.id }, 409);
  const siguiente = await vender();
  assert.equal((await api("/facturas", { ventaId: siguiente.id }, 201)).numero, "001-001-000000002");
});

test("cada Negocio inicia en uno y no puede emitir ni consultar Facturas ajenas", async () => {
  const a = await preparar();
  const b = await preparar();
  const venta = await a.vender();
  await b.api("/facturas", { ventaId: venta.id }, 404);
  const f = await a.api("/facturas", { ventaId: venta.id }, 201);
  assert.equal(f.numero, "001-001-000000001");
  assert.deepEqual(await b.api("/facturas"), []);
  await b.api("/facturas/" + f.id, undefined, 404);
  const propia = await b.vender();
  assert.equal((await b.api("/facturas", { ventaId: propia.id }, 201)).numero, "001-001-000000001");
  await b.api("/ventas/" + venta.id + "/anular", {}, 404);
  assert.equal((await a.api("/facturas/" + f.id)).estado, "Autorizada (Simulada)");
});

test("una emisión concurrente con la anulación nunca deja una Factura autorizada", async () => {
  const { api, vender } = await preparar();
  const v = await vender();
  const [estado] = await Promise.all([
    api("/facturas", { ventaId: v.id }, 0),
    api("/ventas/" + v.id + "/anular", {}),
  ]);
  assert.ok(estado === 201 || estado === 409);
  const lista = await api("/facturas");
  assert.equal(lista.length, estado === 201 ? 1 : 0);
  if (lista.length) assert.equal(lista[0].estado, "Anulada");
});

test("sin RUC configurado se orienta al usuario y no se genera una clave incompleta", async () => {
  const api = await negocio();
  const [cliente] = await api("/clientes");
  const p = await api("/productos", { nombre: "Clase", tipo: "SERVICIO", precioBase: "2", iva: "0%" }, 201);
  const venta = await api("/ventas", { clienteId: cliente.id, formaPago: "Efectivo", estado: "Pagada",
    lineas: [{ productoId: p.id, cantidad: 1 }] }, 201);
  const rechazo = await api("/facturas", { ventaId: venta.id }, 409);
  assert.match(rechazo.error, /RUC.*Mi Negocio/);
  assert.deepEqual(await api("/facturas"), []);
});
