-- AlterTable
ALTER TABLE "Negocio" ADD COLUMN     "ultimoSecuencial" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Factura" (
    "id" TEXT NOT NULL,
    "negocioId" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "numero" TEXT NOT NULL,
    "secuencial" INTEGER NOT NULL,
    "claveAcceso" VARCHAR(49) NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'Autorizada (Simulada)',
    "emisor" JSONB NOT NULL,
    "cliente" JSONB NOT NULL,

    CONSTRAINT "Factura_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Factura_ventaId_key" ON "Factura"("ventaId");

-- CreateIndex
CREATE UNIQUE INDEX "Factura_negocioId_secuencial_key" ON "Factura"("negocioId", "secuencial");

-- AddForeignKey
ALTER TABLE "Factura" ADD CONSTRAINT "Factura_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("usuarioId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Factura" ADD CONSTRAINT "Factura_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
