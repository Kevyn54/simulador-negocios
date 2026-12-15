import { argon2, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Router, type Response } from "express";
import { Prisma, type Negocio, type PrismaClient } from "@prisma/client";

const duracion = 8 * 60 * 60 * 1000;
const opciones = {
  httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/",
} as const;
const huella = (token: string) => createHash("sha256").update(token).digest("hex");

function derivar(clave: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    argon2("argon2id", {
      message: clave, nonce: Buffer.from(salt, "hex"), memory: 19456,
      passes: 2, parallelism: 1, tagLength: 32,
    }, (error, hash) => error ? reject(error) : resolve(hash));
  });
}

function nuevaSesion() {
  const token = randomBytes(32).toString("hex");
  return {
    datos: { sesion: huella(token), vence: new Date(Date.now() + duracion) },
    enviar: (res: Response) => res.cookie("sesion", token, { ...opciones, maxAge: duracion }),
  };
}

function perfil({ usuarioId, topeConsumidorFinal, ...datos }: Negocio) {
  return { ...datos, topeConsumidorFinal: topeConsumidorFinal.toFixed(2) };
}

export function acceso(db: PrismaClient) {
  const router = Router();
  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET" && !req.is("application/json")) return res.sendStatus(415);
    next();
  });

  router.post(["/registro", "/ingreso"], async (req, res) => {
    const correo = typeof req.body?.correo === "string" ? req.body.correo.trim().toLowerCase() : "";
    const clave = req.body?.clave;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length > 254 ||
        typeof clave !== "string" || clave.length < 12 || clave.length > 128) {
      return res.status(400).json({ error: "Revisa el correo y la contraseña (12 a 128 caracteres)." });
    }
    if (req.path.toLowerCase().replace(/\/$/, "") === "/ingreso") {
      const usuario = await db.usuario.findUnique({ where: { correo } });
      const candidato = await derivar(clave, usuario?.salt ?? "00".repeat(16));
      if (!usuario || !timingSafeEqual(candidato, Buffer.from(usuario.hash, "hex"))) {
        return res.status(401).json({ error: "Correo o contraseña incorrectos." });
      }
      const sesion = nuevaSesion();
      await db.usuario.update({ where: { correo }, data: sesion.datos });
      return sesion.enviar(res).status(204).end();
    }

    const salt = randomBytes(16).toString("hex");
    const hash = (await derivar(clave, salt)).toString("hex");
    const sesion = nuevaSesion();
    try {
      await db.usuario.create({
        data: { correo, hash, salt, ...sesion.datos, negocio: { create: {} } },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return res.status(409).json({ error: "El correo ya está registrado." });
      }
      throw error;
    }
    sesion.enviar(res).status(201).end();
  });

  router.use(async (req, res, next) => {
    const token = req.headers.cookie?.match(/(?:^|;\s*)sesion=([a-f0-9]{64})(?:;|$)/)?.[1];
    const usuario = token && await db.usuario.findUnique({
      where: { sesion: huella(token), vence: { gt: new Date() } },
      select: { id: true, sesion: true },
    });
    if (!usuario) return res.status(401).json({ error: "Inicia sesión para continuar." });
    res.locals.usuario = usuario;
    next();
  });

  router.route("/negocio")
    .get(async (_req, res) => {
      const negocio = await db.negocio.findUniqueOrThrow({
        where: { usuarioId: res.locals.usuario.id },
      });
      res.json(perfil(negocio));
    })
    .put(async (req, res) => {
      const { nombreComercial, razonSocial, ruc, direccion, telefono, regimen,
        establecimiento, puntoEmision, topeConsumidorFinal } = req.body ?? {};
      const datos = { nombreComercial, razonSocial, ruc, direccion, telefono, regimen,
        establecimiento, puntoEmision, topeConsumidorFinal };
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

  router.post("/salir", async (_req, res) => {
    await db.usuario.updateMany({
      where: { sesion: res.locals.usuario.sesion },
      data: { sesion: null, vence: null },
    });
    res.clearCookie("sesion", opciones).status(204).end();
  });

  return router;
}
