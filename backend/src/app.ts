import { acceso } from "./acceso.ts";
import express from "express";
import { PrismaClient } from "@prisma/client";

export function createApp(url: string) {
  const app = express();
  const prisma = new PrismaClient({ datasourceUrl: url });

  app.get("/health", async (_request, response) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      response.json({ status: "OK", database: "connected" });
    } catch {
      response.status(503).json({ status: "ERROR", database: "unavailable" });
    }
  });

  app.use(express.json({ limit: "16kb" }), acceso(prisma));
  return app;
}
