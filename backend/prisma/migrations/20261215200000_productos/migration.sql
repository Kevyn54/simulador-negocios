-- CreateEnum
CREATE TYPE "TipoProducto" AS ENUM ('BIEN', 'SERVICIO');

-- CreateTable
CREATE TABLE "Producto" (
    "id" TEXT NOT NULL,
    "negocioId" TEXT NOT NULL,
    "tipo" "TipoProducto" NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "codigoBarras" TEXT NOT NULL DEFAULT '',
    "categoria" TEXT NOT NULL DEFAULT '',
    "unidad" TEXT NOT NULL DEFAULT '',
    "precioBase" DECIMAL(12,2) NOT NULL,
    "iva" TEXT NOT NULL,
    "stock" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "stockMinimo" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "costoPromedioPonderado" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "costoReferencial" DECIMAL(14,4) NOT NULL DEFAULT 0,

    CONSTRAINT "Producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MovimientoKardex" (
    "id" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "motivo" TEXT NOT NULL,
    "entrada" DECIMAL(14,4) NOT NULL,
    "costoUnitario" DECIMAL(14,4) NOT NULL,
    "saldo" DECIMAL(14,4) NOT NULL,

    CONSTRAINT "MovimientoKardex_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Producto_negocioId_codigo_key" ON "Producto"("negocioId", "codigo");

-- CreateIndex
CREATE INDEX "MovimientoKardex_productoId_fecha_idx" ON "MovimientoKardex"("productoId", "fecha");

-- AddForeignKey
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("usuarioId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoKardex" ADD CONSTRAINT "MovimientoKardex_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
