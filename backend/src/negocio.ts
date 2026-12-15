import { Router } from "express";
import type { Negocio, PrismaClient } from "@prisma/client";

function perfil({ usuarioId, topeConsumidorFinal, ...datos }: Negocio) {
  return { ...datos, topeConsumidorFinal: topeConsumidorFinal.toFixed(2) };
}

export function configuracion(db: PrismaClient) {
  const router = Router();
  router.route("/negocio")
    .get(async (_req, res) => {
      const negocio = await db.negocio.findUniqueOrThrow({
        where: { usuarioId: res.locals.usuario.id },
      });
      res.set("X-Perfil", res.locals.revision).json(perfil(negocio));
    })
    .put(async (req, res) => {
      const revision = req.get("X-Perfil");
      if (revision !== undefined && revision !== res.locals.revision) {
        return res.status(409).json({ error: "La sesión cambió. Recarga la página antes de editar." });
      }
      const { nombreComercial, razonSocial, ruc, direccion, telefono, regimen,
        establecimiento, puntoEmision, topeConsumidorFinal } = req.body ?? {};
      const datos = { nombreComercial, razonSocial, ruc, direccion, telefono, regimen,
        establecimiento, puntoEmision, topeConsumidorFinal };
      if (!["Régimen General", "RIMPE Emprendedor", "RIMPE Negocio Popular"].includes(regimen)) {
        return res.status(400).json({ error: "Selecciona un régimen válido." });
      }
      const textos = [nombreComercial, razonSocial, direccion, telefono, regimen];
      if (textos.some(valor => typeof valor !== "string" || !valor.trim() || valor.length > 200)) {
        return res.status(400).json({ error: "Completa los campos con un máximo de 200 caracteres." });
      }
      if (typeof ruc !== "string" || !/^\d{13}$/.test(ruc)) {
        return res.status(400).json({ error: "El RUC debe tener 13 dígitos." });
      }
      if ([establecimiento, puntoEmision].some(v => typeof v !== "string" || !/^\d{3}$/.test(v))) {
        return res.status(400).json({ error: "Usa tres dígitos en establecimiento y punto de emisión." });
      }
      if (!["number", "string"].includes(typeof topeConsumidorFinal) ||
          !/^\d{1,10}(\.\d{1,2})?$/.test(String(topeConsumidorFinal))) {
        return res.status(400).json({ error: "El tope debe ser positivo o cero, con hasta dos decimales." });
      }
      const negocio = await db.negocio.update({
        where: { usuarioId: res.locals.usuario.id }, data: datos,
      });
      res.json(perfil(negocio));
    });

  return router;
}
