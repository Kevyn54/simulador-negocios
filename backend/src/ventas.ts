import { Router, type ErrorRequestHandler } from "express";
import { Prisma, type PrismaClient } from "@prisma/client";
import { calcular, ErrorVenta, validar } from "./calculo-venta.ts";

export function ventas(db: PrismaClient) {
  const router = Router();

  router.post("/calcular", async (req, res) => {
    const lineas: unknown = req.body?.lineas;
    validar(lineas);
    const productos = await db.producto.findMany({
      where: { negocioId: res.locals.usuario.id, id: { in: lineas.map(l => l.productoId) } },
    });
    res.json(calcular(lineas, productos));
  });

  router.get("/ingresos", async (_req, res) => {
    const { _sum } = await db.venta.aggregate({
      where: { negocioId: res.locals.usuario.id, estado: { in: ["Pagada", "Pendiente"] } },
      _sum: { subtotal: true },
    });
    res.json({ ingresosNetos: _sum.subtotal?.toFixed(2) ?? "0.00" });
  });

  router.get("/", async (_req, res) => {
    const lista = await db.venta.findMany({
      where: { negocioId: res.locals.usuario.id },
      orderBy: { fecha: "desc" }, omit: { negocioId: true },
      include: {
        factura: { select: { id: true, estado: true, numero: true } },
        cliente: { select: { nombre: true, identificacion: true } },
        lineas: { orderBy: { posicion: "asc" } },
      },
    });
    res.json(lista.map(v => ({
      ...v, total: v.total.toFixed(2), subtotal: v.subtotal.toFixed(2),
      descuento: v.descuento.toFixed(2), iva: v.iva.toFixed(2),
      lineas: v.lineas.map(l => ({
        ...l, costoUnitario: l.costoUnitario.toFixed(4), precioUnitario: l.precioUnitario.toFixed(2),
        total: l.total.toFixed(2), subtotal: l.subtotal.toFixed(2), iva: l.iva.toFixed(2),
        descuento: l.descuento.toFixed(2),
      })),
    })));
  });

  router.post("/", async (req, res) => {
    const negocioId: string = res.locals.usuario.id;
    const { clienteId, formaPago, estado } = req.body ?? {};
    const entradas: unknown = req.body?.lineas;
    validar(entradas);
    if (typeof clienteId !== "string") throw new ErrorVenta("Selecciona un Cliente.");

    if (!["Efectivo", "Transferencia", "Tarjeta"].includes(formaPago) ||
        !["Pagada", "Pendiente"].includes(estado)) {
      throw new ErrorVenta("Selecciona una forma de pago y un estado válidos.");
    }
    const venta = await db.$transaction(async tx => {
      const cliente = await tx.cliente.findUnique({ where: { id: clienteId, negocioId } });
      if (!cliente) throw new ErrorVenta("Cliente no disponible.", 404);

      // Bloquear en orden estable antes de calcular para conservar el costo y el saldo vigentes.
      const ids = entradas.map(l => l.productoId);
      await tx.$queryRaw`SELECT id FROM "Producto" WHERE "negocioId" = ${negocioId}
        AND id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
      const productos = await tx.producto.findMany({ where: { negocioId, id: { in: ids } } });
      const { lineas, subtotales, ...importes } = calcular(entradas, productos);
      const { totalPrevisto, tarifas } = req.body;
      if ((totalPrevisto !== undefined && totalPrevisto !== importes.total) ||
          (tarifas !== undefined && (!Array.isArray(tarifas) || tarifas.length !== lineas.length ||
            lineas.some((l, i) => l.tarifa !== tarifas[i])))) {
        throw new ErrorVenta("El cálculo cambió. Revisa los importes y vuelve a confirmar.", 409);
      }
      const creada = await tx.venta.create({
        data: { negocioId, clienteId, formaPago, estado, ...importes, lineas: { create: lineas } },
      });
      for (const p of productos) {
        if (p.tipo === "SERVICIO") continue;
        const salida = lineas.filter(l => l.productoId === p.id)
          .reduce((suma, linea) => suma.plus(linea.cantidad), new Prisma.Decimal(0));
        if (salida.gt(p.stock)) throw new ErrorVenta("Stock insuficiente para " + p.nombre + ".", 409);
        const actualizado = await tx.producto.update({
          where: { id: p.id, negocioId }, data: { stock: { decrement: salida } },
        });
        await tx.movimientoKardex.create({
          data: {
            productoId: p.id, ventaId: creada.id, motivo: "Venta directa", tipo: "SALIDA",
            entrada: 0, salida, saldo: actualizado.stock, costoUnitario: p.costoPromedioPonderado,
          },
        });
      }
      return { id: creada.id, clienteId, estado, formaPago, lineas, subtotales, ...importes };
    });
    res.status(201).json(venta);
  });

  router.post(["/:id/cobrar", "/:id/anular"], (req, _res, next) => {
    if (Array.isArray(req.body) || Object.keys(req.body ?? {}).length) {
      throw new ErrorVenta("Una Venta confirmada no admite cambios en sus datos.");
    }
    next();
  });

  router.post("/:id/cobrar", async (req, res) => {
    const where = { id: req.params.id, negocioId: res.locals.usuario.id };
    const { count } = await db.venta.updateMany({
      where: { ...where, estado: "Pendiente" }, data: { estado: "Pagada" },
    });
    if (!count) {
      if (!await db.venta.findUnique({ where })) throw new ErrorVenta("Venta no disponible.", 404);
      throw new ErrorVenta("Solo puedes cobrar una Venta pendiente.", 409);
    }
    res.json({ id: where.id, estado: "Pagada" });
  });

  router.post("/:id/anular", async (req, res) => {
    const negocioId: string = res.locals.usuario.id;
    const id = req.params.id;
    await db.$transaction(async tx => {
      const where = { id, negocioId };
      const { count } = await tx.venta.updateMany({
        where: { ...where, estado: { in: ["Pendiente", "Pagada"] } },
        data: { estado: "Anulada" },
      });
      if (!count) {
        if (!await tx.venta.findUnique({ where })) throw new ErrorVenta("Venta no disponible.", 404);
        throw new ErrorVenta("La Venta ya está anulada.", 409);
      }

      await tx.factura.updateMany({ where: { ventaId: id, negocioId }, data: { estado: "Anulada" } });

      // Revertir cada salida real una vez, en el mismo orden de bloqueo que al vender.
      const salidas = await tx.movimientoKardex.findMany({
        where: { ventaId: id, tipo: "SALIDA", producto: { negocioId } },
        orderBy: { productoId: "asc" },
      });
      for (const { productoId, salida, costoUnitario } of salidas) {
        const producto = await tx.producto.update({
          where: { id: productoId, negocioId }, data: { stock: { increment: salida } },
          select: { stock: true },
        });
        await tx.movimientoKardex.create({
          data: {
            productoId, ventaId: id, tipo: "ENTRADA", motivo: "Anulación de Venta",
            entrada: salida, costoUnitario, saldo: producto.stock,
          },
        });
      }
    });
    res.json({ id, estado: "Anulada" });
  });

  const errores: ErrorRequestHandler = (error, _req, res, next) => {
    if (error instanceof ErrorVenta) return res.status(error.estado).json({ error: error.message });
    next(error);
  };
  router.use(errores);
  return router;
}
