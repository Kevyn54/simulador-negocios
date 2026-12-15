import { facturas } from "./facturas.ts";
import { ventas } from "./ventas.ts";
import { clientes, consumidorFinal } from "./clientes.ts";
import { productos } from "./productos.ts";
import { configuracion } from "./negocio.ts";
import { argon2, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Router, type Response } from "express";
import { Prisma, type PrismaClient } from "@prisma/client";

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
        data: { correo, hash, salt, ...sesion.datos, negocio: { create: { clientes: { create: consumidorFinal } } } },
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
    res.locals.revision = huella("perfil:" + usuario.sesion);
    res.locals.usuario = usuario;
    next();
  });

  router.use((req, res, next) => {
    const revision = req.get("X-Perfil");
    if (revision !== undefined && revision !== res.locals.revision) {
      return res.status(409).json({ error: "La sesión cambió. Recarga la página." });
    }
    res.set("X-Perfil", res.locals.revision);
    next();
  });
  router.use("/clientes", clientes(db));
  router.use("/ventas", ventas(db));
  router.use("/facturas", facturas(db));
  router.use(configuracion(db));
  router.use("/productos", productos(db));

  router.post("/salir", async (_req, res) => {
    await db.usuario.updateMany({
      where: { sesion: res.locals.usuario.sesion },
      data: { sesion: null, vence: null },
    });
    res.clearCookie("sesion", opciones).status(204).end();
  });

  return router;
}
