-- AlterTable
ALTER TABLE "MovimientoKardex" ADD COLUMN     "salida" DECIMAL(14,4) NOT NULL DEFAULT 0,
ADD COLUMN     "tipo" TEXT NOT NULL DEFAULT 'ENTRADA',
ADD COLUMN     "ventaId" TEXT;

-- CreateTable
CREATE TABLE "Cliente" (
    "id" TEXT NOT NULL,
    "negocioId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "identificacion" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "telefono" TEXT NOT NULL DEFAULT '',
    "correo" TEXT NOT NULL DEFAULT '',
    "direccion" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Venta" (
    "id" TEXT NOT NULL,
    "negocioId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "formaPago" TEXT NOT NULL,
    "estado" TEXT NOT NULL,
    "subtotal" DECIMAL(26,2) NOT NULL,
    "descuento" DECIMAL(26,2) NOT NULL,
    "iva" DECIMAL(26,2) NOT NULL,
    "total" DECIMAL(26,2) NOT NULL,

    CONSTRAINT "Venta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LineaVenta" (
    "id" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "posicion" INTEGER NOT NULL,
    "productoId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "cantidad" DECIMAL(14,4) NOT NULL,
    "precioUnitario" DECIMAL(12,2) NOT NULL,
    "costoUnitario" DECIMAL(14,4) NOT NULL,
    "tipoDescuento" TEXT NOT NULL,
    "valorDescuento" DECIMAL(22,2) NOT NULL,
    "descuento" DECIMAL(22,2) NOT NULL,
    "tarifa" TEXT NOT NULL,
    "subtotal" DECIMAL(22,2) NOT NULL,
    "iva" DECIMAL(22,2) NOT NULL,
    "total" DECIMAL(23,2) NOT NULL,

    CONSTRAINT "LineaVenta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_negocioId_identificacion_key" ON "Cliente"("negocioId", "identificacion");

-- CreateIndex
CREATE INDEX "Venta_negocioId_fecha_idx" ON "Venta"("negocioId", "fecha");

-- CreateIndex
CREATE UNIQUE INDEX "LineaVenta_ventaId_posicion_key" ON "LineaVenta"("ventaId", "posicion");

-- AddForeignKey
ALTER TABLE "MovimientoKardex" ADD CONSTRAINT "MovimientoKardex_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cliente" ADD CONSTRAINT "Cliente_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("usuarioId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("usuarioId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LineaVenta" ADD CONSTRAINT "LineaVenta_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LineaVenta" ADD CONSTRAINT "LineaVenta_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- También los Negocios anteriores a esta migración necesitan el Cliente genérico.
INSERT INTO "Cliente" ("id", "negocioId", "tipo", "identificacion", "nombre")
SELECT gen_random_uuid()::text, "usuarioId", 'Consumidor Final', '9999999999999', 'Consumidor Final'
FROM "Negocio";
