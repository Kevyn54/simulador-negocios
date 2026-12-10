# Propuesta de tickets v1 (pendiente de publicar en GitHub)

Origen: skill `to-tickets` sobre el issue #1 (Spec: Simulador de Negocios CEDEMI v1), sesión del 09/12/2026.
Estado: APROBADA con ajustes, NO publicada todavía (se agotó la cuota del modelo).
Al publicar: sub-issues de #1, etiqueta `ready-for-agent`, en español. Los tickets empiezan en #2;
en "Bloqueado por" usar los números reales de GitHub.

| # | Ticket | Etiqueta | Bloqueado por |
|---|---|---|---|
| A | Base del proyecto en Docker: docker-compose con frontend (Next.js + shadcn/ui, paleta institucional, layout base), backend (Express + Prisma, endpoint de salud) y db (PostgreSQL); entorno de pruebas HTTP contra PostgreSQL real | — | — |
| B | Registro, inicio de sesión y configuración del Negocio: correo y contraseña cifrada, 1 usuario = 1 Negocio, perfil (RUC 13 dígitos, 001-001, régimen, tope configurable de Consumidor Final $50) | — | A |
| C | Catálogo de Productos, tarifas de IVA (15%, 0%, No Objeto, Exento) y stock/costo inicial en Kardex; alertas de stock bajo | modulo:inventario | B |
| D | Consulta de Kardex y Ajustes de Inventario con motivo obligatorio, sin saldos negativos | modulo:inventario | C |
| E | Proveedores y Compras directas con Costo Promedio Ponderado; marcar Pagada; anular solo con stock suficiente | modulo:compras | C |
| F | Gastos operativos por categoría (Arriendo, Servicios básicos, Transporte, Publicidad, Sueldos, Otros); Pendiente → Pagada; anulación | modulo:compras | B |
| G | Clientes y Venta directa: Consumidor Final rápido, descuento por línea, IVA y redondeo half-up, forma de pago, valida stock, descuenta Kardex, congela costo (COGS) | modulo:ventas | C |
| H | Cobro de Ventas pendientes y Anulación de Venta con reversión de Kardex | modulo:ventas | G |
| I | Facturación simulada estilo SRI: emisión a un clic, bloqueo educativo Consumidor Final, secuencial 001-001-000000001, clave de acceso 49 dígitos (Módulo 11), RIDE imprimible "DOCUMENTO SIMULADO – SIN VALIDEZ TRIBUTARIA", Factura Anulada si se anula la Venta | modulo:facturacion | H |
| J | Panel de Resultados: filtro de fechas; Ingresos netos (cobrado/pendiente), IVA informativo, COGS, Utilidad y Margen Bruto, Gastos, Utilidad Neta, inventario al costo, stock bajo, cuentas por cobrar/pagar, top 5 productos | — | E, F, H |
| K | (OPCIONAL, baja prioridad) Carga de datos de ejemplo idempotente cuando el Negocio está vacío | — | I, J |
