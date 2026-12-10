# Simulador de Negocios (CEDEMI)

Contexto único para la gestión comercial y financiera básica de pequeños emprendimientos en el centro de emprendimiento CEDEMI (ESPOCH – MIES).

## Language

**Negocio**:
El emprendimiento administrado por un usuario, propietario de su propio catálogo, operaciones, **Factura**s y resultados.
_Avoid_: Empresa, sucursal, cuenta, tenant

**Producto**:
Bien inventariable o servicio ofrecido por el **Negocio** dentro de su catálogo único.
_Avoid_: Ítem, artículo, mercadería

**Cliente**:
Persona o entidad que adquiere un **Producto** mediante una **Venta**.
_Avoid_: Comprador, contacto, tercero

**Proveedor**:
Persona o entidad a quien el **Negocio** adquiere **Producto**s mediante una **Compra**.
_Avoid_: Suplidor, contacto, tercero

**Compra**:
Adquisición de uno o más **Producto**s a un **Proveedor** que incrementa el inventario y actualiza el costo promedio.
_Avoid_: Pedido de entrada, abastecimiento, factura de proveedor

**Gasto**:
Egreso operativo del **Negocio** sin impacto en el inventario (como arriendo, servicios básicos o transporte).
_Avoid_: Costo fijo, compra sin stock, egreso genérico

**Venta**:
Operación comercial mediante la cual el **Negocio** entrega **Producto**s a un **Cliente**, registra un ingreso y descuenta existencias en inventario.
_Avoid_: Recibo, ticket, pedido

**Factura**:
Comprobante tributario simulado con formato ecuatoriano (estilo SRI, sin validez fiscal real) emitido a partir de una **Venta**.
_Avoid_: Recibo fiscal, comprobante electrónico real, nota de venta

**Kardex**:
Registro cronológico e inmutable de todas las entradas y salidas de existencias de un **Producto** inventariable.
_Avoid_: Historial de stock, bitácora, libro de inventario

**Ajuste de Inventario**:
Movimiento manual que corrige las existencias de un **Producto** por inventario inicial, conteo físico o merma con un motivo obligatorio.
_Avoid_: Edición directa de stock, corrección manual

**Costo Promedio Ponderado**:
Costo unitario de un **Producto** inventariable recalculado automáticamente en cada **Compra** según las existencias previas y entrantes.
_Avoid_: Costo FIFO, último costo, costo manual

**Consumidor Final**:
**Cliente** genérico (`9999999999999`) usado en una **Venta** sin identificación nominativa, sujeto a un monto máximo configurable al emitir una **Factura**.
_Avoid_: Cliente anónimo, público general

**RIDE**:
Representación impresa o descargable de una **Factura** simulada con marca visible de uso educativo sin validez tributaria.
_Avoid_: Comprobante autorizado, PDF fiscal real
