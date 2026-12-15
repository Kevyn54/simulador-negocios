import { Router, type RequestHandler } from "express";
import { Prisma, type PrismaClient } from "@prisma/client";

export const consumidorFinal = {
  tipo: "Consumidor Final", identificacion: "9999999999999", nombre: "Consumidor Final",
};

export function clientes(db: PrismaClient) {
  const router = Router();
  router.get("/", async (_req, res) => {
    const lista = await db.cliente.findMany({
      where: { negocioId: res.locals.usuario.id },
      omit: { negocioId: true }, orderBy: { nombre: "asc" },
    });
    res.json(lista);
  });

  const guardar: RequestHandler = async (req, res) => {
    const negocioId = res.locals.usuario.id;
    const id = req.params.id as string | undefined;
    const { tipo, identificacion, nombre, telefono = "", correo = "", direccion = "" } = req.body ?? {};
    const formatos = new Map([
      ["Cédula", /^\d{10}$/], ["RUC", /^\d{13}$/], ["Pasaporte", /^[A-Za-z0-9-]{1,30}$/],
    ]);
    if (typeof identificacion !== "string" || !formatos.get(tipo)?.test(identificacion) ||
        identificacion === consumidorFinal.identificacion || ![nombre, telefono, correo, direccion]
          .every(v => typeof v === "string" && v.length <= 200) || !nombre.trim() ||
        (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo))) {
      return res.status(400).json({ error: "Revisa el nombre, la identificación y el correo del Cliente." });
    }

    const data = { tipo, identificacion: identificacion.toUpperCase(), nombre: nombre.trim(),
      telefono: telefono.trim(), correo, direccion: direccion.trim() };
    try {
      if (id) {
        const actual = await db.cliente.findUnique({ where: { id, negocioId } });
        if (!actual) return res.sendStatus(404);
        if (actual.identificacion === consumidorFinal.identificacion) {
          return res.status(400).json({ error: "Consumidor Final no se puede editar." });
        }
        return res.json(await db.cliente.update({ where: { id, negocioId }, data, omit: { negocioId: true } }));
      }
      res.status(201).json(await db.cliente.create({ data: { ...data, negocioId }, omit: { negocioId: true } }));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return res.status(409).json({ error: "Ya existe un Cliente con esa identificación." });
      }
      throw error;
    }
  };
  router.post("/", guardar);
  router.put("/:id", guardar);
  return router;
}
