import { randomUUID } from "node:crypto";
import { Router } from "express";
import { Prisma, type PrismaClient, type Producto } from "@prisma/client";

const tarifas = ["15%", "0%", "No Objeto", "Exento"];

function decimal(valor: unknown) {
  return ["number", "string"].includes(typeof valor) && /^\d{1,10}(\.\d{1,4})?$/.test(String(valor));
}

function ficha({ negocioId, ...p }: Producto) {
  const factor = p.iva === "15%" ? "1.15" : "1";
  return {
    ...p,
    costoReferencial: p.costoReferencial.toFixed(4),
    stock: p.stock.toFixed(4),
    stockMinimo: p.stockMinimo.toFixed(4),
    stockBajo: p.tipo === "BIEN" && p.stock.lte(p.stockMinimo),
    costoPromedioPonderado: p.costoPromedioPonderado.toFixed(4),
    precioBase: p.precioBase.toFixed(2),
    precioFinal: p.precioBase.mul(factor).toFixed(2, Prisma.Decimal.ROUND_HALF_UP),
  };
}

export function productos(db: PrismaClient) {
  const router = Router();
  router.get("/:id/kardex", async (req, res) => {
    const p = await db.producto.findUnique({
      where: { id: req.params.id, negocioId: res.locals.usuario.id },
      select: { kardex: { orderBy: { fecha: "asc" } } },
    });
    if (!p) return res.sendStatus(404);
    res.json(p.kardex.map(m => ({
      ...m, salida: m.salida.toFixed(4), entrada: m.entrada.toFixed(4), saldo: m.saldo.toFixed(4),
      costoUnitario: m.costoUnitario.toFixed(4),
    })));
  });

  router.get("/", async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const filtro = { contains: q.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" as const };
    const lista = await db.producto.findMany({
      where: {
        negocioId: res.locals.usuario.id,
        OR: [{ nombre: filtro }, { codigo: filtro }, { codigoBarras: filtro }],
      },
      orderBy: [{ nombre: "asc" }, { codigo: "asc" }],
    });
    res.set("X-Perfil", res.locals.revision).json(lista.map(ficha));
  });

  const guardar: import("express").RequestHandler = async (req, res) => {
    const negocioId = res.locals.usuario.id;
    const id = req.params.id as string | undefined;
    const revision = req.get("X-Perfil");
    if (revision !== undefined && revision !== res.locals.revision) {
      return res.status(409).json({ error: "La sesión cambió. Recarga la página." });
    }
    const { nombre, codigo, precioBase, tipo, iva } = req.body ?? {};
    if (!tarifas.includes(iva) || !["BIEN", "SERVICIO"].includes(tipo) ||
        typeof nombre !== "string" || !nombre.trim() || nombre.length > 150 ||
        (codigo !== undefined && (typeof codigo !== "string" || codigo.length > 60)) ||
        !["number", "string"].includes(typeof precioBase) || !/^\d{1,10}(\.\d{1,2})?$/.test(String(precioBase))) {
      return res.status(400).json({ error: "Revisa los datos del Producto y la tarifa de IVA." });
    }
    const { stockInicial = 0, costoInicial = 0, stockMinimo = 0, costoReferencial = 0 } = req.body;
    if (![stockInicial, costoInicial, stockMinimo, costoReferencial].every(decimal)) {
      return res.status(400).json({ error: "Usa valores no negativos con hasta cuatro decimales." });
    }
    const { categoria = "", unidad = "", codigoBarras = "" } = req.body;
    if ([categoria, unidad, codigoBarras].some(v => typeof v !== "string" || v.length > 100)) {
      return res.status(400).json({ error: "Revisa la categoría, la unidad y el código de barras." });
    }
    if ("stock" in req.body || "costoPromedioPonderado" in req.body ||
        (id && ("stockInicial" in req.body || "costoInicial" in req.body))) {
      return res.status(400).json({ error: "Las existencias solo cambian mediante el Kardex." });
    }
    if (tipo === "SERVICIO" && [stockInicial, costoInicial, stockMinimo].some(v => Number(v) > 0)) {
      return res.status(400).json({ error: "Los servicios no manejan inventario." });
    }
    if (tipo === "BIEN" && Number(costoReferencial) > 0) {
      return res.status(400).json({ error: "El costo referencial solo corresponde a servicios." });
    }
    if (Number(costoInicial) > 0 && Number(stockInicial) === 0) {
      return res.status(400).json({ error: "Ingresa existencias para registrar el costo inicial." });
    }
    const datos = {
      nombre: nombre.trim(), codigo: codigo?.trim() || randomUUID().slice(0, 8).toUpperCase(),
      precioBase, iva, stockMinimo, costoReferencial, categoria, unidad, codigoBarras,
    };
    try {
      if (id) {
        const actual = await db.producto.findUnique({ where: { id, negocioId } });
        if (!actual) return res.sendStatus(404);
        if (actual.tipo !== tipo || !codigo?.trim()) {
          return res.status(400).json({ error: "Conserva el tipo y especifica un código." });
        }
        const editado = await db.producto.update({ where: { id, negocioId }, data: datos });
        return res.json(ficha(editado));
      }
      const producto = await db.producto.create({
        data: {
          ...datos, tipo, negocioId, stock: stockInicial, costoPromedioPonderado: costoInicial,
          kardex: Number(stockInicial) > 0 ? { create: {
            entrada: stockInicial, saldo: stockInicial, costoUnitario: costoInicial, motivo: "Stock inicial",
          } } : undefined,
        },
      });
      res.status(201).json(ficha(producto));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return res.status(409).json({ error: "Ya existe ese código en tu Negocio." });
      }
      throw error;
    }
  };

  router.post("/", guardar);
  router.put("/:id", guardar);
  return router;
}
