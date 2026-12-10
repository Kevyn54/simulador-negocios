Parte de #1 (Spec: Simulador de Negocios CEDEMI v1)

**Bloqueado por:** {{C}}

## Qué construir

Registrar las compras de mercadería que abastecen el inventario.

## Criterios de aceptación

- [ ] Crear, editar y listar Proveedores.
- [ ] Compra directa: proveedor, fecha, número de comprobante, líneas con cantidad y costo unitario, IVA informativo y estado Pagada o Pendiente.
- [ ] La Compra suma stock en el Kardex y recalcula el Costo Promedio Ponderado (4 decimales internos).
- [ ] Marcar una Compra Pendiente como Pagada.
- [ ] Anular una Compra solo si hay stock suficiente para revertirla; las Compras confirmadas no se editan.
- [ ] Pruebas en la API del costo promedio y de la anulación.
