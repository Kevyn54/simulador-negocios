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

async function negocio() {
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
    if (r.ok) return r.json();
  };
}

const cliente = { tipo: "Cédula", identificacion: "0123456789", nombre: "Ana",
  telefono: "0991234567", correo: "ana@example.org", direccion: "Riobamba" };

test("cada directorio permite alta y edición y protege al Consumidor Final", async () => {
  const api = await negocio();
  const [final] = await api("/clientes");
  assert.equal(final.identificacion, "9999999999999");
  assert.equal(final.nombre, "Consumidor Final");
  await api("/clientes/" + final.id, cliente, 400, "PUT");
  const alta = await api("/clientes", cliente, 201);
  await api("/clientes", cliente, 409);
  await api("/clientes", { ...cliente, tipo: "RUC", identificacion: final.identificacion }, 400);
  const cambio = { ...cliente, nombre: "Ana Pérez" };
  await api("/clientes/" + alta.id, cambio, 200, "PUT");
  const lista = await api("/clientes");
  assert.deepEqual(lista.find((c: { id: string }) => c.id === alta.id), { ...cambio, id: alta.id });
});

const bien = { tipo: "BIEN", nombre: "Pan", precioBase: "1.05", iva: "15%",
  stockInicial: "3.1254", costoInicial: "0.4321" };
const pago = { formaPago: "Efectivo", estado: "Pagada" };

test("la vista previa redondea por línea y separa las tarifas sin consumir existencias", async () => {
  const api = await negocio();
  const lineas = [];
  for (const iva of ["15%", "0%", "Exento", "No Objeto"]) {
    const { id } = await api("/productos", { ...bien, iva }, 201);
    lineas.push({ productoId: id, cantidad: "1", tipoDescuento: iva === "15%" ? "%" : "$",
      valorDescuento: iva === "15%" ? "10" : "0.05" });
  }
  const r = await api("/ventas/calcular", { lineas });
  assert.equal(r.lineas[0].descuento, "0.11");
  assert.deepEqual(r.subtotales, { "15%": "0.94", "0%": "1.00", Exento: "1.00", "No Objeto": "1.00" });
  assert.equal(r.descuento, "0.26");
  assert.equal(r.subtotal, "3.94");
  assert.equal(r.iva, "0.14");
  assert.equal(r.total, "4.08");
  assert.equal((await api("/productos"))[0].stock, "3.1254");
  const mitad = await api("/ventas/calcular", { lineas: [
    { productoId: lineas[0].productoId, cantidad: "0.5", precioUnitario: "0.19" }] });
  assert.equal(mitad.subtotal, "0.10");
  assert.equal(mitad.iva, "0.02");
  for (const cambio of [{ cantidad: 0 }, { cantidad: "1.12345" }, { valorDescuento: 101 },
    { tipoDescuento: "$", valorDescuento: "1.06" }, { precioUnitario: "-1" }]) {
    await api("/ventas/calcular", { lineas: [{ ...lineas[0], ...cambio }] }, 400);
  }
});

test("la Venta confirmada congela costos y registra SALIDA solo para bienes", async () => {
  const api = await negocio();
  const [final] = await api("/clientes");
  const p = await api("/productos", bien, 201);
  const servicio = { tipo: "SERVICIO", nombre: "Entrega", precioBase: "2", iva: "Exento",
    codigo: "SER", costoReferencial: "0.7501" };
  const s = await api("/productos", servicio, 201);
  const lineas = [
    { productoId: p.id, cantidad: "1.1254", tipoDescuento: "%", valorDescuento: "10" },
    { productoId: s.id, cantidad: "1", tipoDescuento: "$", valorDescuento: "0.50" },
  ];
  const venta = await api("/ventas", { clienteId: final.id, ...pago, lineas, total: 0 }, 201);
  assert.equal(venta.total, "2.72");
  assert.equal(venta.descuento, "0.62");
  assert.equal(venta.iva, "0.16");
  assert.equal((await api("/productos?q=Pan"))[0].stock, "2.0000");
  const movimientos = await api("/productos/" + p.id + "/kardex");
  assert.equal(movimientos.length, 2);
  const salida = movimientos[1];
  assert.equal(salida.tipo, "SALIDA");
  assert.equal(salida.salida, "1.1254");
  assert.equal(salida.saldo, "2.0000");
  assert.equal(salida.costoUnitario, "0.4321");
  assert.equal(salida.ventaId, venta.id);
  assert.deepEqual(await api("/productos/" + s.id + "/kardex"), []);
  await api("/productos/" + s.id, { ...servicio, costoReferencial: "1.50" }, 200, "PUT");
  const [guardada] = await api("/ventas");
  assert.equal(guardada.cliente.nombre, "Consumidor Final");
  assert.equal(guardada.lineas[0].costoUnitario, "0.4321");
  assert.equal(guardada.lineas[1].costoUnitario, "0.7501");
  assert.equal(guardada.formaPago, "Efectivo");
  assert.equal(guardada.estado, "Pagada");
});

test("rechaza la sobreventa incluso con líneas repetidas y dos confirmaciones simultáneas", async () => {
  const api = await negocio();
  const [{ id: clienteId }] = await api("/clientes");
  const { id: productoId } = await api("/productos", { ...bien, stockInicial: "1" }, 201);
  const venta = { ...pago, clienteId };
  const linea = { productoId, cantidad: "0.6" };
  await api("/ventas", { ...venta, lineas: [linea, linea] }, 409);
  assert.deepEqual(await api("/ventas"), []);
  assert.equal((await api("/productos"))[0].stock, "1.0000");
  assert.equal((await api("/productos/" + productoId + "/kardex")).length, 1);
  const confirmar = () => api("/ventas", { ...venta, lineas: [{ productoId, cantidad: "1" }] }, 0);
  const estados = await Promise.all([confirmar(), confirmar()]);
  assert.deepEqual(estados.sort(), [201, 409]);
  assert.equal((await api("/productos"))[0].stock, "0.0000");
  assert.equal((await api("/ventas")).length, 1);
  assert.equal((await api("/productos/" + productoId + "/kardex")).length, 2);
});

test("admite solo las formas de pago y estados de Venta previstos", async () => {
  const api = await negocio();
  const { id: clienteId } = await api("/clientes", cliente, 201);
  const { id: productoId } = await api("/productos", bien, 201);
  const datos = { clienteId, lineas: [{ productoId, cantidad: "1" }] };
  await api("/ventas", { ...datos, ...pago, estado: "Anulada" }, 400);
  await api("/ventas", { ...datos, ...pago, formaPago: "Cheque" }, 400);
  for (const formaPago of ["Efectivo", "Transferencia", "Tarjeta"]) {
    await api("/ventas", { ...datos, formaPago, estado: "Pendiente" }, 201);
  }
  const ventas = await api("/ventas");
  assert.deepEqual(ventas.map((v: { formaPago: string }) => v.formaPago).sort(), ["Efectivo", "Tarjeta", "Transferencia"]);
  assert.ok(ventas.every((v: { estado: string }) => v.estado === "Pendiente"));
  assert.equal((await api("/productos"))[0].stock, "0.1254");
});

test("un Negocio no ve ni utiliza Clientes, Productos o Ventas de otro", async () => {
  const a = await negocio();
  const b = await negocio();
  const c = await a("/clientes", cliente, 201);
  const p = await a("/productos", bien, 201);
  const propio = await b("/productos", bien, 201);
  const [{ id: final }] = await b("/clientes");
  const lineas = [{ productoId: p.id, cantidad: "1" }];
  await a("/ventas", { ...pago, clienteId: c.id, lineas }, 201);
  assert.equal((await b("/clientes")).length, 1);
  await b("/clientes/" + c.id, cliente, 404, "PUT");
  await b("/ventas/calcular", { lineas }, 404);
  await b("/ventas", { ...pago, clienteId: final, lineas }, 404);
  await b("/ventas", { ...pago, clienteId: c.id, lineas: [{ productoId: propio.id, cantidad: 1 }] }, 404);
  assert.deepEqual(await b("/ventas"), []);
  assert.equal((await b("/productos"))[0].stock, "3.1254");
  assert.equal((await a("/productos"))[0].stock, "2.1254");
  for (const ruta of ["/clientes", "/ventas"]) assert.equal((await fetch(base + ruta)).status, 401);
});

test("si cambia la tarifa después del cálculo se exige revisar antes de confirmar", async () => {
  const api = await negocio();
  const [{ id: clienteId }] = await api("/clientes");
  const p = await api("/productos", bien, 201);
  const lineas = [{ productoId: p.id, cantidad: "1" }];
  const calculo = await api("/ventas/calcular", { lineas });
  const editar = { nombre: p.nombre, tipo: p.tipo, codigo: p.codigo, precioBase: p.precioBase, iva: "0%" };
  await api("/productos/" + p.id, editar, 200, "PUT");
  const venta = { ...pago, clienteId, lineas, totalPrevisto: calculo.total, tarifas: ["15%"] };
  await api("/ventas", venta, 409);
  assert.deepEqual(await api("/ventas"), []);
  assert.equal((await api("/productos"))[0].stock, "3.1254");
  await api("/ventas", { ...venta, totalPrevisto: "1.05", tarifas: ["0%"] }, 201);
});

async function ventaConfirmada(estado = "Pendiente") {
  const api = await negocio();
  const [{ id: clienteId }] = await api("/clientes");
  const p = await api("/productos", bien, 201);
  const servicio = await api("/productos", {
    tipo: "SERVICIO", nombre: "Entrega", precioBase: "2", iva: "Exento",
  }, 201);
  const lineas = [
    { productoId: p.id, cantidad: "1" },
    { productoId: p.id, cantidad: "0.1254" },
    { productoId: servicio.id, cantidad: "1" },
  ];
  const venta = await api("/ventas", { ...pago, estado, clienteId, lineas }, 201);
  return { api, ruta: "/ventas/" + venta.id, venta, kardex: "/productos/" + p.id + "/kardex",
    kardexServicio: "/productos/" + servicio.id + "/kardex" };
}

test("cobrar una Venta Pendiente cambia solo el estado y no admite un segundo cobro", async () => {
  const { api, ruta, kardex } = await ventaConfirmada();
  const [antes] = await api("/ventas");
  const movimientos = await api(kardex);
  const cobrada = await api(ruta + "/cobrar", {});
  assert.equal(cobrada.estado, "Pagada");
  await api(ruta + "/cobrar", {}, 409);
  assert.deepEqual(await api("/ventas"), [{ ...antes, estado: "Pagada" }]);
  assert.deepEqual(await api(kardex), movimientos);
});

test("anular una Venta pagada repone los bienes al costo de salida sin cambiar el documento", async () => {
  const { api, ruta, venta, kardex, kardexServicio } = await ventaConfirmada("Pagada");
  const [antes] = await api("/ventas");
  const originales = await api(kardex);
  const anulada = await api(ruta + "/anular", {});
  assert.equal(anulada.estado, "Anulada");
  await api(ruta + "/cobrar", {}, 409);
  await api(ruta + "/anular", {}, 409);
  assert.deepEqual(await api("/ventas"), [{ ...antes, estado: "Anulada" }]);
  const movimientos = await api(kardex);
  assert.deepEqual(movimientos.slice(0, 2), originales);
  assert.equal(movimientos.length, 3);
  const entrada = movimientos[2];
  assert.equal(entrada.tipo, "ENTRADA");
  assert.equal(entrada.motivo, "Anulación de Venta");
  assert.equal(entrada.ventaId, venta.id);
  assert.equal(entrada.entrada, "1.1254");
  assert.equal(entrada.costoUnitario, "0.4321");
  assert.equal(entrada.saldo, "3.1254");
  assert.equal((await api("/productos?q=Pan"))[0].stock, "3.1254");
  assert.deepEqual(await api(kardexServicio), []);
});

test("anular una pendiente en paralelo repone una sola vez y excluye su subtotal de ingresos", async () => {
  const { api, kardex, ruta } = await ventaConfirmada();
  const [{ id: clienteId }] = await api("/clientes");
  const [{ id: productoId }] = await api("/productos?q=Entrega");
  await api("/ventas", { ...pago, clienteId, lineas: [{ productoId, cantidad: 1 }] }, 201);
  assert.equal((await api("/ventas/ingresos")).ingresosNetos, "5.18");
  const anular = () => api(ruta + "/anular", {}, 0);
  assert.deepEqual((await Promise.all([anular(), anular()])).sort(), [200, 409]);
  assert.equal((await api("/ventas/ingresos")).ingresosNetos, "2.00");
  assert.equal((await api(kardex)).length, 3);
  assert.equal((await api("/productos?q=Pan"))[0].stock, "3.1254");
  await api(ruta + "/cobrar", {}, 409);
});

test("una Venta confirmada no acepta edición de líneas ni importes, tampoco al cobrar o anular", async () => {
  const { api, ruta, kardex } = await ventaConfirmada();
  const original = await api("/ventas");
  const cambio = { lineas: [], total: "0.00", estado: "Pagada" };
  for (const metodo of ["PUT", "PATCH"]) await api(ruta, cambio, 404, metodo);
  await api(ruta + "/cobrar", cambio, 400);
  await api(ruta + "/anular", cambio, 400);
  assert.deepEqual(await api("/ventas"), original);
  assert.equal((await api(kardex)).length, 2);
});

test("un Negocio ajeno no puede cobrar, anular ni sumar la Venta a sus ingresos", async () => {
  const { api, ruta, kardex } = await ventaConfirmada();
  const otro = await negocio();
  const original = await api("/ventas");
  const movimientos = await api(kardex);
  for (const accion of ["/cobrar", "/anular"]) {
    await otro(ruta + accion, {}, 404);
    const r = await fetch(base + ruta + accion, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
    });
    assert.equal(r.status, 401);
  }
  assert.equal((await otro("/ventas/ingresos")).ingresosNetos, "0.00");
  assert.deepEqual(await api("/ventas"), original);
  assert.deepEqual(await api(kardex), movimientos);
  assert.equal((await api("/ventas/ingresos")).ingresosNetos, "3.18");
});
