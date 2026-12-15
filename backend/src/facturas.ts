import { randomInt } from "node:crypto";
import { consumidorFinal } from "./clientes.ts";
import { Router } from "express";
import { Prisma, type PrismaClient } from "@prisma/client";

function claveSimulada(fecha: Date, ruc: string, numero: string) {
  const dia = fecha.toLocaleDateString("en-GB", { timeZone: "America/Guayaquil" }).replaceAll("/", "");
  const codigo = String(randomInt(100_000_000)).padStart(8, "0");
  const base = dia + "01" + ruc + "1" + numero.replaceAll("-", "") + codigo + "1";
  let suma = 0;
  let factor = 2;
  for (let i = base.length - 1; i >= 0; i--) {
    suma += Number(base[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const digito = 11 - suma % 11;
  return base + (digito === 11 ? 0 : digito === 10 ? 1 : digito);
}

export function facturas(db: PrismaClient) {
  const router = Router();

  router.get("/", async (_req, res) => {
    const lista = await db.factura.findMany({
      where: { negocioId: res.locals.usuario.id }, orderBy: { secuencial: "desc" },
      select: { id: true, ventaId: true, fecha: true, numero: true, estado: true, cliente: true,
        venta: { select: { total: true } } },
    });
    res.json(lista.map(({ venta, ...f }) => ({ ...f, total: venta.total.toFixed(2) })));
  });

  router.get("/:id", async (req, res) => {
    const factura = await db.factura.findUnique({
      where: { id: req.params.id, negocioId: res.locals.usuario.id },
      omit: { negocioId: true },
      include: { venta: { select: {
        fecha: true, formaPago: true, descuento: true, subtotal: true, iva: true, total: true,
        lineas: { orderBy: { posicion: "asc" } },
      } } },
    });
    if (!factura) return res.status(404).json({ error: "Factura no disponible." });

    const { venta } = factura;
    const subtotales: Record<string, string> = { "15%": "0.00", "0%": "0.00", "No Objeto": "0.00", Exento: "0.00" };
    const lineas = venta.lineas.map(l => {
      subtotales[l.tarifa] = new Prisma.Decimal(subtotales[l.tarifa]).plus(l.subtotal).toFixed(2);
      return {
        nombre: l.nombre, cantidad: l.cantidad.toString(), tarifa: l.tarifa,
        precioUnitario: l.precioUnitario.toFixed(2), descuento: l.descuento.toFixed(2),
        subtotal: l.subtotal.toFixed(2), iva: l.iva.toFixed(2), total: l.total.toFixed(2),
      };
    });
    res.json({
      ...factura, subtotales, sello: "DOCUMENTO SIMULADO – SIN VALIDEZ TRIBUTARIA",
      venta: {
        ...venta, lineas, subtotal: venta.subtotal.toFixed(2), descuento: venta.descuento.toFixed(2),
        iva: venta.iva.toFixed(2), total: venta.total.toFixed(2),
      },
    });
  });

  router.post("/", async (req, res) => {
    const negocioId: string = res.locals.usuario.id;
    const ventaId = req.body?.ventaId;
    if (typeof ventaId !== "string") return res.status(400).json({ error: "Selecciona una Venta." });

    const resultado = await db.$transaction(async tx => {
      // Serializar la emisión con una segunda solicitud y con la anulación de la Venta.
      await tx.$queryRaw`SELECT id FROM "Venta" WHERE id = ${ventaId} AND "negocioId" = ${negocioId} FOR UPDATE`;
      const venta = await tx.venta.findUnique({
        where: { id: ventaId, negocioId }, include: { cliente: true, factura: true },
      });
      if (!venta) return { error: "Venta no disponible.", status: 404 };
      if (venta.estado === "Anulada") return { error: "La Venta está anulada.", status: 409 };
      if (venta.factura) return { error: "La Venta ya tiene una Factura.", status: 409 };

      await tx.$queryRaw`SELECT "usuarioId" FROM "Negocio" WHERE "usuarioId" = ${negocioId} FOR UPDATE`;
      const negocio = await tx.negocio.findUniqueOrThrow({ where: { usuarioId: negocioId } });
      const { establecimiento, puntoEmision, topeConsumidorFinal: tope } = negocio;
      if (venta.cliente.identificacion === consumidorFinal.identificacion && venta.total.gt(tope)) {
        return { status: 409, error: "El total supera el tope de $" + tope.toFixed(2) +
          " para Consumidor Final. Debes identificar al Cliente. Para corregir la Venta, anúlala antes de registrarla con el Cliente identificado." };
      }
      if (!/^\d{13}$/.test(negocio.ruc)) {
        return { status: 409, error: "Completa el RUC de 13 dígitos en Mi Negocio antes de emitir." };
      }
      const secuencial = negocio.ultimoSecuencial + 1;
      if (secuencial > 999999999) return { status: 409, error: "Se agotó el secuencial de nueve dígitos." };
      await tx.negocio.update({ where: { usuarioId: negocioId }, data: { ultimoSecuencial: secuencial } });
      const numero = [establecimiento, puntoEmision, String(secuencial).padStart(9, "0")].join("-");
      const { usuarioId, topeConsumidorFinal, ultimoSecuencial, ...emisor } = negocio;
      const { negocioId: propietario, id, ...cliente } = venta.cliente;
      const fecha = new Date();
      const claveAcceso = claveSimulada(fecha, emisor.ruc, numero);
      const factura = await tx.factura.create({
        data: { negocioId, ventaId, emisor, cliente, numero, secuencial, fecha, claveAcceso },
        select: { id: true, numero: true, estado: true, fecha: true, claveAcceso: true },
      });
      return { factura };
    });
    if (resultado.status !== undefined) return res.status(resultado.status).json({ error: resultado.error });
    res.status(201).json(resultado.factura);
  });

  return router;
}
