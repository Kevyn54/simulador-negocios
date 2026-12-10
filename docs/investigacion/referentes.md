# Investigación de Referentes y Facturación Electrónica (SRI Ecuador)

> **Proyecto:** Simulador de Negocios — Centro de Emprendimiento CEDEMI (ESPOCH – MIES)  
> **Propósito:** Definir requerimientos funcionales y de datos para la **v1** del simulador a partir de cinco aplicativos reales de gestión de negocios y del esquema de facturación electrónica del Servicio de Rentas Internas (SRI) de Ecuador.  
> **Nota sobre fuentes:** Toda la información técnica de los aplicativos y del marco tributario proviene de documentación oficial primaria (manuales oficiales, centros de ayuda, APIs oficiales, código fuente y portales del SRI). En los puntos donde la documentación pública presenta diferencias o vacíos frente a la operación real en Ecuador, se deja constancia explícita.

---

## 1. Resumen Comparativo de Referentes

| Aplicativo | Enfoque principal | Productos e Inventario | Ventas | Compras | Facturación | Adecuación para microemprendedores (CEDEMI) |
|---|---|---|---|---|---|---|
| **Odoo (v18.0)** | ERP modular completo (usado como referencia en el ciclo 1) | Bienes inventariables, consumibles, servicios, combos; almacenes/ubicaciones; UoM; Standard, FIFO o AVCO; valoración periódica o perpetua. | Cotización → Pedido de venta; listas de precios, descuentos, políticas de facturación (ordenado vs. entregado). | Solicitud de cotización (RFQ) → Orden de compra (PO); precios por proveedor; recepción y *3-way matching*. | Modelo unificado `account.move` (facturas cliente/proveedor y notas de crédito), términos de pago, impuestos y conciliación. | Muy completo, pero complejo si se adopta entero; sirve para tomar el flujo limpio Cotización → Venta → Entrega/Factura y Compra → Recepción → Factura. |
| **ERPNext** | ERP open-source orientado a trazabilidad contable estricta | `Item` con `is_stock_item`, UoM con conversiones, `Warehouse` jerárquico, `Stock Entry` y libro inmutable `Stock Ledger Entry` (FIFO / Moving Average). | `Quotation` → `Sales Order` → `Delivery Note` → `Sales Invoice` → `Payment Entry`. | `Supplier Quotation` → `Purchase Order` → `Purchase Receipt` → `Purchase Invoice` → `Payment Entry`. | `Sales Invoice` / `Purchase Invoice` con partida doble, `update_stock` opcional y bandera `is_return` para notas de crédito/débito. | Excelente referencia de trazabilidad tipo *kardex* inmutable (`Stock Ledger Entry`) y de atajo directo (`update_stock` en factura para negocios pequeños). |
| **Alegra (Ecuador)** | Contabilidad y facturación en la nube para PyMEs | Ítems inventariables, servicios y combos; múltiples bodegas, transferencias, ajustes, código de barras, listas de precios, **costo promedio ponderado**. | Cotizaciones, remisiones, facturas de venta, notas crédito/débito, cobros y **Alegra POS** con turnos de caja. | Órdenes de compra (informativas), facturas de proveedor / gastos (items o categorías), pagos y retenciones. | Numeración configurable, timbre electrónico, PDF/XML. Anuncia facturación electrónica SRI en Ecuador. | Muy cercano al lenguaje de pequeños negocios en Latinoamérica (bodegas, costo promedio, flujo ágil sin contabilidad pesada visible al usuario). |
| **Siigo Contífico (Ecuador)** | ERP/facturación diseñado nativamente para normativa ecuatoriana | Productos (`PRO`/`SER`), subtipos (`SIM`, `COM`, `COP`, `PRO`), `pvp1..4`, stock mínimo, **costo promedio**, movimientos `ING`/`EGR`/`TRA`, guías de remisión. | Proformas (`COT`), prefacturas (`PRE`), órdenes (`OCV`), facturas (`FAC`), notas de venta (`NVE`), POS con turnos/cajas. | `OCV`, registro de compras, **Bandeja Electrónica** (carga XML/TXT del SRI), Liquidación de compra (`LQC`) y retenciones. | Comprobantes electrónicos SRI (`001-001-000000001`, clave/autorización 49 dígitos), Consumidor Final, RIMPE, IVA/ICE, ATS. | **Referente principal para datos fiscales de Ecuador** (RUC/Cédula, Consumidor Final, secuencial SRI, IVA, formas de pago, liquidaciones y notas de venta). |
| **Loyverse POS** | Punto de venta simple para comercios minoristas y cafeterías | Artículos con hasta 3 variantes (talla/color), alertas de `low_stock`, conteos/ajustes, combos y producción básica; **costo promedio ponderado**. | POS rápido con turnos de caja (`starting_cash`, `expected_cash`, `actual_cash`), descuentos, pagos divididos, reembolsos y clientes/lealtad. | Módulo *Advanced Inventory*: proveedores, órdenes de compra, recepción total/parcial y costos adicionales (flete). | Recibos POS personalizables con impuestos incluidos o agregados; **no** emite XML/SRI Ecuador. | **Referente principal de usabilidad (UX)** para emprendedores con poca experiencia tecnológica: caja diaria, alertas de stock bajo y recálculo simple de costo promedio. |

---

## 2. Análisis Detallado por Aplicativo

### 2.1 Odoo (Versión de referencia 18.0)

#### Qué hacen sus módulos
- **Productos e Inventario (`Inventory` / `stock` & `product`):** Administra el catálogo maestro de productos y variantes, la estructura de almacenes y ubicaciones (internas, tránsito y externas como proveedor/cliente/pérdidas), unidades de medida (UoM) y empaques, movimientos de stock en tiempo real (recepciones, transferencias internas, entregas y ajustes) y valoración financiera (periódica o perpetua mediante costo estándar, FIFO o costo promedio AVCO).
- **Ventas (`Sales` / `sale`):** Cubre el ciclo *Order-to-Cash* desde la cotización (*Quotation*) hasta el pedido confirmado (*Sales Order*), aplicando listas de precios, descuentos, impuestos y políticas de facturación (por cantidad ordenada, entregada o anticipos). Al confirmar dispara órdenes de entrega y prepara borradores de factura.
- **Compras (`Purchase` / `purchase`):** Cubre el ciclo *Procure-to-Pay*: solicitudes de cotización (*RFQ*) a proveedores, confirmación hacia órdenes de compra (*PO*), precios y tiempos de entrega por proveedor (*lead times*), recepción en almacén y verificación de facturas de proveedor mediante conciliación a 3 vías (*3-way matching*: PO + Recepción + Factura).
- **Facturación y Contabilidad (`Invoicing` / `account`):** Centraliza facturas de cliente, facturas de proveedor, notas de crédito/reembolsos y asientos contables en partida doble, manejando términos de pago (cuotas, pronto pago), impuestos, registro de pagos y saldo pendiente (`amount_residual`).

#### Datos y entidades clave que maneja
- **Producto (`product.template` / `product.product`):** `name`, `default_code` (SKU), `type` (*Goods*, *Service*, *Combo*), `is_storable` (rastrear inventario), `list_price` (precio venta), `standard_price` (costo), `uom_id`, `uom_po_id`, `categ_id` (método de costeo y valoración).
- **Inventario (`stock.warehouse`, `stock.location`, `stock.move`, `stock.quant`):** `product_id` (variante), `product_uom`, `product_uom_qty`, `location_id` (origen), `location_dest_id` (destino), `qty` disponible, `lot_id` (lote/serie).
- **Terceros (`res.partner`):** nombre, identificación tributaria (`vat`), direcciones de facturación/entrega, lista de precios y término de pago por defecto.
- **Ventas (`sale.order`, `sale.order.line`, `product.pricelist`):** `name` (`S0001`), `partner_id`, `date_order`, `validity_date`, `state` (`draft`, `sent`, `sale`, `cancel`), `invoice_status`, líneas con `product_uom_qty`, `qty_delivered`, `qty_invoiced`, `price_unit`, `discount`, `tax_id`, `amount_untaxed`, `amount_tax`, `amount_total`.
- **Compras (`purchase.order`, `purchase.order.line`, `product.supplierinfo`):** `name` (`P0001`), `partner_id`, `state` (`draft`, `sent`, `purchase`, `done`, `cancel`), `product_qty`, `qty_received`, `qty_invoiced`, `price_unit`, `date_planned`, `purchase_method` (ordenado vs. recibido).
- **Facturación (`account.move`, `account.move.line`, `account.payment`):** `name` (`INV/...`), `move_type` (`out_invoice`, `out_refund`, `in_invoice`, `in_refund`, `entry`), `state` (`draft`, `posted`, `cancel`), `payment_state` (`not_paid`, `partial`, `paid`, `reversed`), `invoice_date`, `invoice_date_due`, `amount_total`, `amount_residual`, líneas con `quantity`, `price_unit`, `tax_ids`, `debit`, `credit`.

#### Fuentes primarias (Odoo 18.0)
- Documentación oficial de Productos, UoM, Almacenes y Valoración:
  - <https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/inventory/product_management/configure/product_type.html>
  - <https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/inventory/product_management/configure/uom.html>
  - <https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/inventory/warehouses_storage/inventory_management/warehouses.html>
  - <https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/inventory/warehouses_storage/inventory_management/warehouses_locations.html>
  - <https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/inventory/product_management/inventory_valuation/inventory_valuation_config.html>
- Documentación oficial de Ventas, Compras y Facturación:
  - <https://www.odoo.com/documentation/18.0/applications/sales/sales.html>
  - <https://www.odoo.com/documentation/18.0/applications/sales/sales/products_prices/prices/pricelists.html>
  - <https://www.odoo.com/documentation/18.0/applications/sales/sales/invoicing/invoicing_policy.html>
  - <https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/purchase/manage_deals/rfq.html>
  - <https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/purchase/manage_deals/control_bills.html>
  - <https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/purchase/manage_deals/vendor_bills.html>
  - <https://www.odoo.com/documentation/18.0/applications/finance/accounting/customer_invoices/invoicing_processes.html>
  - <https://www.odoo.com/documentation/18.0/applications/finance/accounting/customer_invoices/credit_notes.html>
  - <https://www.odoo.com/documentation/18.0/applications/finance/accounting/customer_invoices/payment_terms.html>
  - <https://www.odoo.com/documentation/18.0/applications/finance/accounting/taxes.html>
- Código fuente oficial (`odoo/odoo` rama `18.0`):
  - <https://github.com/odoo/odoo/blob/18.0/addons/product/models/product_template.py>
  - <https://github.com/odoo/odoo/blob/18.0/addons/stock/models/stock_move.py>
  - <https://github.com/odoo/odoo/blob/18.0/addons/sale/models/sale_order.py>
  - <https://github.com/odoo/odoo/blob/18.0/addons/purchase/models/purchase_order.py>
  - <https://github.com/odoo/odoo/blob/18.0/addons/account/models/account_move.py>

---

### 2.2 ERPNext (Frappe Framework)

#### Qué hacen sus módulos
- **Productos e Inventario (`Stock` / `Item`):** Gestiona el catálogo de artículos (`Item`), almacenes en árbol (`Warehouse`), conversiones multi-UoM, movimientos internos y reconciliaciones (`Stock Entry` y `Stock Reconciliation`), recepciones (`Purchase Receipt`) y despachos (`Delivery Note`). Cada transacción validada (*Submit*) genera entradas inmutables en el libro mayor de inventario (`Stock Ledger Entry`) con valoración FIFO, Promedio Móvil (*Moving Average*) o Estándar, sincronizada con contabilidad perpetua.
- **Ventas (`Selling`):** Encadena `Quotation` → `Sales Order` → `Delivery Note` → `Sales Invoice` → `Payment Entry` sin reingresar datos. Permite reservar inventario al confirmar la orden de venta, aplicar listas de precios, plantillas de impuestos y límites de crédito.
- **Compras (`Buying`):** Encadena `Material Request` → `Request for Quotation` → `Supplier Quotation` → `Purchase Order` → `Purchase Receipt` → `Purchase Invoice` → `Payment Entry`. Permite comparar cotizaciones, recibir mercancía aceptada/rechazada y sumar costos adicionales (*Landed Cost*).
- **Facturación y Contabilidad (`Accounts`):** Gestiona `Sales Invoice` y `Purchase Invoice` en partida doble, vencimientos (`Payment Schedule`), cobros/pagos (`Payment Entry`), notas de crédito/débito mediante la bandera `is_return` y actualización directa opcional de stock desde factura (`update_stock = true`).

#### Datos y entidades clave que maneja
- **Artículo (`Item`):** `item_code` (SKU), `item_name`, `item_group`, `stock_uom`, `is_stock_item`, `valuation_method` (`FIFO`, `Moving Average`, `Standard`), `valuation_rate`, `standard_rate`.
- **Almacén y Kardex (`Warehouse`, `Stock Entry`, `Stock Ledger Entry`):** `warehouse_name`, `parent_warehouse`, `s_warehouse`, `t_warehouse`, `actual_qty`, `qty_after_transaction`, `valuation_rate`, `stock_value`, `stock_value_difference`, `voucher_type`, `voucher_no`, `posting_date`, `posting_time`.
- **Clientes y Proveedores (`Customer`, `Supplier`):** `customer_name` / `supplier_name`, `tax_id`, `default_currency`, `default_price_list`, `payment_terms`, `credit_limit`.
- **Órdenes (`Sales Order`, `Purchase Order`):** `naming_series`, `transaction_date`, `delivery_date` / `schedule_date`, `items`, `taxes`, `payment_schedule`, `grand_total`, `status` (porcentaje entregado/recibido y facturado).
- **Facturas y Pagos (`Sales Invoice`, `Purchase Invoice`, `Payment Entry`):** `posting_date`, `due_date`, `bill_no` / `bill_date` (en compras), `update_stock`, `is_return`, `return_against`, `grand_total`, `outstanding_amount`, `status` (*Draft*, *Unpaid*, *Partly Paid*, *Paid*, *Overdue*, *Return*), `payment_type` (*Receive*, *Pay*, *Internal Transfer*).

#### Fuentes primarias (ERPNext / Frappe)
- Documentación oficial ERPNext:
  - <https://docs.frappe.io/erpnext/stock>
  - <https://docs.frappe.io/erpnext/item>
  - <https://docs.frappe.io/erpnext/uom>
  - <https://docs.frappe.io/erpnext/warehouse>
  - <https://docs.frappe.io/erpnext/stock-entry>
  - <https://docs.frappe.io/erpnext/user/manual/en/stock/stock-reconciliation>
  - <https://docs.frappe.io/erpnext/how-to-affect-ledger>
  - <https://docs.frappe.io/erpnext/selling>
  - <https://docs.frappe.io/erpnext/customer>
  - <https://docs.frappe.io/erpnext/quotation>
  - <https://docs.frappe.io/erpnext/sales-order>
  - <https://docs.frappe.io/erpnext/delivery-note>
  - <https://docs.frappe.io/erpnext/buying>
  - <https://docs.frappe.io/erpnext/supplier>
  - <https://docs.frappe.io/erpnext/purchase-order>
  - <https://docs.frappe.io/erpnext/purchase-receipt>
  - <https://docs.frappe.io/erpnext/sales-invoice>
  - <https://docs.frappe.io/erpnext/purchase-invoice>
  - <https://docs.frappe.io/erpnext/credit-note>
  - <https://docs.frappe.io/erpnext/user/manual/en/accounts/debit-note>
  - <https://docs.frappe.io/erpnext/payment-entry>
  - <https://docs.frappe.io/erpnext/payment-terms-template>
- Esquemas DocType oficiales (`frappe/erpnext` rama `develop`):
  - <https://github.com/frappe/erpnext/blob/develop/erpnext/stock/doctype/item/item.json>
  - <https://github.com/frappe/erpnext/blob/develop/erpnext/stock/doctype/stock_ledger_entry/stock_ledger_entry.json>
  - <https://github.com/frappe/erpnext/blob/develop/erpnext/selling/doctype/sales_order/sales_order.json>
  - <https://github.com/frappe/erpnext/blob/develop/erpnext/buying/doctype/purchase_order/purchase_order.json>
  - <https://github.com/frappe/erpnext/blob/develop/erpnext/accounts/doctype/sales_invoice/sales_invoice.json>
  - <https://github.com/frappe/erpnext/blob/develop/erpnext/accounts/doctype/purchase_invoice/purchase_invoice.json>

---

### 2.3 Alegra (Ecuador)

#### Qué hacen sus módulos
- **Productos e Inventario:** Administra ítems inventariables (`product`), servicios (`service`) y combos con atributos/variantes, múltiples bodegas, transferencias entre bodegas, ajustes de inventario (pérdidas, daños, entradas manuales), códigos de barras y listas de precios. Valúa inventario automáticamente mediante **costo promedio ponderado**.
- **Ventas / Cotizaciones / POS:** Maneja cotizaciones (`/estimates`) y remisiones (`/remissions`) sin impacto contable ni de stock previo, facturas de venta (`/invoices`), notas de crédito/débito, cartera por cobrar, cobros (`/payments` tipo `in`) y **Alegra POS** con turnos de caja, descuento inmediato de stock y ventas en mostrador.
- **Compras / Proveedores / Gastos:** Gestiona órdenes de compra (`/purchase-orders`, informativas), facturas de proveedor o gastos (`/bills`) que aumentan inventario o imputan categorías de gasto, notas de débito de compra y egresos/pagos (`/payments` tipo `out`) con retenciones.
- **Facturación:** Soporta plantillas de numeración (`/number-templates`), objeto de timbrado (`stamp.generateStamp`), generación PDF/XML y envío digital. En su portal para Ecuador (`alegra.com/ecuador`) declara emisión electrónica integrada con el SRI para facturas, notas de crédito, notas de débito, guías de remisión y retenciones.

#### Datos y entidades clave que maneja (API v1)
- **Ítem (`/api/v1/items`):** `id`, `name`, `description`, `reference`, `sku`, `barcode`, `type` (`product` | `service`), `category`, `cost`, `price` (por lista de precios), `tax`, `status`, e `inventory` (`unit`, `unitCost`, `warehouse` con `initialQuantity`, `minQuantity`, `maxQuantity`).
- **Bodegas, Transferencias y Ajustes:** bodega (`id`, `name`, `address`, `status`), transferencia (`date`, `origin`, `destination`, `items`), ajuste (`date`, `warehouse`, `items` con `price`, `quantity`).
- **Contactos (`/api/v1/contacts`):** `name`, `nameC` (nombre comercial), `identificationObject` (`type`, `number`), `type` (cliente/proveedor/ambos), `email`, `phone`, `mobile`, `address`, `priceList`, `term`.
- **Impuestos y Retenciones (`/taxes`, `/retentions`):** `name`, `percentage`, `type`, `status`.
- **Facturas de venta y proveedor (`/invoices`, `/bills`, `/payments`):** `date`, `dueDate`, `client` / `provider`, `warehouse`, `numberTemplate`, `stamp`, `items` (`id`, `price`, `quantity`, `discount`, `tax`), `categories` (gastos), `retentions`, `payments`, `amount`, `paymentMethod`.

> **Brecha documental verificada en Alegra:** Aunque `https://www.alegra.com/ecuador` anuncia soporte SRI para facturas, notas de crédito/débito, guías y retenciones, el centro de ayuda público (`https://ayuda.alegra.com`) no contiene guías públicas indexadas específicas de Ecuador sobre topes de Consumidor Final, Liquidación de Compra, RIMPE, ATS o estructura del RIDE/clave de acceso de 49 dígitos.

#### Fuentes primarias (Alegra)
- Portal Ecuador y Centro de Ayuda:
  - <https://www.alegra.com/ecuador>
  - <https://ayuda.alegra.com>
- Documentación oficial API REST v1:
  - <https://developer.alegra.com/> (endpoints `/items`, `/warehouses`, `/warehouse-transfers`, `/inventory-adjustments`, `/price-lists`, `/contacts`, `/taxes`, `/retentions`, `/estimates`, `/remissions`, `/invoices`, `/credit-notes`, `/income-debit-notes`, `/purchase-orders`, `/bills`, `/debit-notes`, `/payments`, `/number-templates`, `/stamp-documents-received`).

---

### 2.4 Siigo Contífico (Ecuador)

#### Qué hacen sus módulos
- **Productos e Inventario:** Diferencia productos (`PRO`) y servicios (`SER`), con subtipos simple (`SIM`), combo (`COM`), compuesto (`COP`) y producción (`PRO`), categorías, marcas y variantes. Controla stock por bodega, stock mínimo, costo máximo y **costo promedio**, movimientos de inventario (`ING` ingreso, `EGR` egreso, `TRA` traslado) y **guías de remisión electrónicas**.
- **Ventas / Cotizaciones / POS:** Maneja proformas (`COT`), prefacturas (`PRE`), órdenes de compraventa (`OCV`), facturas (`FAC`), notas de venta (`NVE`), notas de crédito (`NCT`), hasta 4 listas de precios (`pvp1..4` + `pvp_manual`), descuentos, vendedores y cobros. Su **POS** (estándar, móvil, restaurantes) controla apertura/cierre de caja con fondo base, turnos por cajero y múltiples formas de pago.
- **Compras / Proveedores / Gastos:** Incluye órdenes de compra (`OCV`), registro manual y **Bandeja Electrónica** (importación masiva de XML/TXT descargados del SRI con homologación de productos y retenciones preconfiguradas), **Liquidación de compra (`LQC`)** para proveedores sin RUC y reembolso de gastos, más emisión de retenciones IR/IVA al SRI.
- **Facturación (Ecuador):** Emite comprobantes electrónicos SRI con numeración `001-001-000000001` y autorización de 49 dígitos, soporta **Consumidor Final** (topes USD 50 general / USD 200 RIMPE Negocio Popular), régimen **RIMPE**, IVA e **ICE**, envío de XML/RIDE y generación del **Anexo Transaccional Simplificado (ATS)**.

#### Datos y entidades clave que maneja (API v1)
- **Producto (`/producto/`):** `id`, `codigo` (SKU), `codigo_barra`, `nombre`, `descripcion`, `tipo` (`PRO` | `SER`), `tipo_producto` (`SIM` | `COM` | `COP` | `PRO`), `estado` (`A` | `I`), `porcentaje_iva`, `minimo`, `costo_maximo`, `cantidad_stock`, `pvp1`..`pvp4`, `pvp_manual`, `categoria_id`, `marca_id`, cuentas contables (`cuenta_costo_id`, `cuenta_venta_id`, `cuenta_compra_id`), stock por bodega (`/producto/{id}/stock/`).
- **Movimientos (`/movimiento-inventario/`):** `codigo`, `tipo` (`ING` | `EGR` | `TRA`), `fecha`, `bodega_id`, `bodega_destino_id`, `generar_asiento`, `total`, `detalles` (`producto_id`, `cantidad`, `precio`, `serie`).
- **Persona (`/persona/`):** `tipo` (`N` Natural | `J` Jurídica), `cedula` (10 dígitos), `ruc` (13 dígitos), `razon_social`, `nombre_comercial`, `direccion`, `telefonos`, `email`, `es_extranjero`, flags `es_cliente`, `es_proveedor`, `es_empleado`, `es_vendedor`.
- **Documento (`/documento/`):** `tipo_documento` (`FAC`, `NVE`, `LQC`, `PRE`, `NCT`, `COT`, `OCV`), `documento` (`001-001-000000001`), `fecha_emision`, `estado` (`P`, `C`, `G`, `A`, `F`), `caja_id`, `cliente` / `proveedor`, `vendedor`, `subtotal_0`, `subtotal_12` *(nombre legado en el esquema JSON público de v1 para la base gravada de IVA)*, `iva`, `total`, `detalles` (`producto_id`, `cantidad`, `precio`, `porcentaje_iva`, `porcentaje_descuento`, `base_cero`, `base_gravable`, `base_no_gravable`), `cobros` (`forma_cobro`, `monto`), `retenciones`.
- **Guía de Remisión (`/inventario/guia`):** `numero_documento`, `autorizacion` (49 dígitos), `electronico`, `fecha_inicio`, `fecha_fin`, `transportista_id`, `cedula_chofer`, `placa`, `destinatario`.

> **Brecha documental verificada en API v1:** En la documentación pública de `contifico.github.io`, la generación de ATS y la Bandeja Electrónica de compras XML están documentadas en el portal funcional (`contifico.portaldeclientes.siigo.ec`) pero no como endpoints públicos en la API REST v1; además, el esquema JSON de la API conserva el nombre de campo `subtotal_12`.

#### Fuentes primarias (Siigo Contífico)
- Portal oficial y Centro de Clientes Siigo Contífico Ecuador:
  - <https://www.contifico.com>
  - <https://www.siigo.com>
  - <https://contifico.portaldeclientes.siigo.ec>
- Documentación oficial API REST v1:
  - <https://contifico.github.io> (`https://api.contifico.com/sistema/api/v1/`)

---

### 2.5 Loyverse POS

#### Qué hacen sus módulos
- **Productos e Inventario:** Gestiona artículos con hasta 3 opciones de variantes (el stock y precio se controlan por variante), seguimiento de stock por tienda (`track_stock`), alertas de bajo stock (`low_stock`) y stock óptimo (`optimal_stock`), conteos físicos completos o parciales, ajustes de inventario (recepción, merma, daño, pérdida) e ítems compuestos/combos con producción opcional.
- **Ventas / POS:** Ofrece venta rápida en mostrador con recibos digitales/impresos, turnos de caja (`Shifts`) con efectivo inicial, entradas/salidas de efectivo, efectivo esperado y real al cierre, descuentos (% o monto fijo por ítem o recibo), múltiples métodos de pago (efectivo, tarjeta, personalizado, pagos divididos), reembolsos referenciando el recibo previo (`REFUND`) y registro de clientes con historial y puntos de lealtad.
- **Compras (*Advanced Inventory Management*):** Administra proveedores, órdenes de compra (PO) con recepción total o parcial, transferencias entre tiendas y costos adicionales de compra (flete, embalaje, descuentos de proveedor). Recalcula el costo del producto con **costo promedio ponderado**:
  $$\text{Nuevo Costo Promedio} = \frac{(\text{Stock Anterior} \times \text{Costo Anterior}) + (\text{Stock Entrante} \times \text{Costo Entrante})}{\text{Stock Anterior} + \text{Stock Entrante}}$$
  y genera reportes de valuación de inventario (valor al costo, valor a precio de venta, ganancia potencial y margen).
- **Recibos e Impuestos:** Personaliza tirillas/recibos internos e impuestos (incluidos en precio o agregados en caja). **No** realiza facturación electrónica legal ni emite XML/RIDE ante el SRI.

#### Datos y entidades clave que maneja (API v1.0)
- **Item / Variant (`/items`, `/variants`):** `id`, `item_name`, `category_id`, `sold_by` (`C` unidad / `W` peso), `track_stock`, `is_composite`, `use_production`, `components`, `variant_id`, `sku`, `barcode`, `price`, `cost`, `purchase_cost`, `low_stock`, `optimal_stock`, `in_stock`.
- **Receipt (`/receipts`):** `receipt_id`, `receipt_number`, `store_id`, `employee_id`, `customer_id`, `receipt_type` (`SALE` | `REFUND`), `total_money`, `total_tax`, `total_discount`, `tip`, `created_at`, `line_items` (con `quantity`, `price`, `line_taxes`, `line_discounts`), `payments`.
- **Shift (`/shifts`):** `id`, `store_id`, `employee_id`, `opened_at`, `closed_at`, `starting_cash`, `cash_sales`, `expected_cash`, `actual_cash`, `cash_movements`.
- **Customer & Supplier (`/customers`, `/suppliers`):** `name`, `email`, `phone_number`, `address`, `customer_code`, `accumulated_points` (clientes); órdenes de compra en Back Office con tienda destino, proveedor, fecha esperada, líneas (cantidad ordenada, recibida, precio de suministro) y costos adicionales.

#### Fuentes primarias (Loyverse)
- Centro de Ayuda oficial de Loyverse:
  - <https://help.loyverse.com/help/how-add-items-loyverse-back-office>
  - <https://help.loyverse.com/help/how-use-variants-items>
  - <https://help.loyverse.com/help/notification-about-low-stock>
  - <https://help.loyverse.com/help/how-work-inventory-count>
  - <https://help.loyverse.com/help/how-work-stock-adjustments>
  - <https://help.loyverse.com/help/how-create-composite-item>
  - <https://help.loyverse.com/help/how-work-production>
  - <https://help.loyverse.com/help/shift-management-loyverse-pos>
  - <https://help.loyverse.com/help/how-create-and-configure-discounts>
  - <https://help.loyverse.com/help/configuring-payment-types-in-loyverse-pos>
  - <https://help.loyverse.com/help/how-issue-refund-loyverse-pos>
  - <https://help.loyverse.com/help/how-work-customer-base-back-office>
  - <https://help.loyverse.com/help/advanced-inventory-management>
  - <https://help.loyverse.com/help/how-purchase-orders-and-suppliers>
  - <https://help.loyverse.com/help/how-work-additional-costs-purchase>
  - <https://help.loyverse.com/help/inventory-valuation-report>
  - <https://help.loyverse.com/help/how-configure-taxes-back-office>
  - <https://help.loyverse.com/help/how-can-i-customize-my-receipts>
- Documentación oficial API REST v1.0:
  - <https://developer.loyverse.com/docs/>

---

## 3. Cómo Funciona la Facturación Electrónica del SRI (Ecuador) y Alcance v1 Simulado

### 3.1 Flujo técnico oficial en Ecuador (Esquema Off-line)

En Ecuador, la facturación electrónica vigente opera bajo el **Esquema Off-line** definido en el portal del Servicio de Rentas Internas (`sri.gob.ec/comprobantes-electronicos`):

1. **Construcción del XML:** Se genera un archivo XML conforme al esquema **XSD** oficial de la *Ficha Técnica de Comprobantes Electrónicos – Esquema Off-line* del SRI.
2. **Generación de la Clave de Acceso (49 dígitos):** Código numérico único por comprobante que en el esquema off-line cumple también la función de **Número de Autorización**.
3. **Firma Electrónica (XAdES-BES):** El XML se firma digitalmente (*enveloped*) usando un certificado digital vigente en archivo `.p12` (o token) emitido por una entidad de certificación acreditada.
4. **Envío al Web Service de Recepción (SOAP):**
   - Pruebas: `https://celcer.sri.gob.ec/comprobantes-electronicos-ws/RecepcionComprobantesOffline?wsdl`
   - Producción: `https://cel.sri.gob.ec/comprobantes-electronicos-ws/RecepcionComprobantesOffline?wsdl`
   - El SRI valida estructura XSD, clave de acceso y firma digital, respondiendo `RECIBIDA` o `DEVUELTA`.
5. **Consulta al Web Service de Autorización (SOAP):**
   - Pruebas: `https://celcer.sri.gob.ec/comprobantes-electronicos-ws/AutorizacionComprobantesOffline?wsdl`
   - Producción: `https://cel.sri.gob.ec/comprobantes-electronicos-ws/AutorizacionComprobantesOffline?wsdl`
   - Devuelve `AUTORIZADO` (junto con el XML autorizado y fecha/hora) o `NO AUTORIZADO`.
6. **Entrega al cliente (XML + RIDE):** El comprobante legal es el XML autorizado; al comprador se le entrega el XML y su **RIDE** (Representación Impresa del Documento Electrónico en PDF/tirilla) que muestra los datos tributarios y la clave de acceso en texto y código de barras/QR.

### 3.2 Estructura de la Clave de Acceso (49 dígitos)

| Posiciones | Longitud | Campo | Significado |
|---|---|---|---|
| 1–8 | 8 | Fecha de emisión | Formato `ddmmaaaa` |
| 9–10 | 2 | Tipo de comprobante | Ej. `01` Factura, `04` Nota de Crédito |
| 11–23 | 13 | RUC del emisor | 13 dígitos |
| 24 | 1 | Ambiente | `1` Pruebas / `2` Producción |
| 25–27 | 3 | Establecimiento | Código de 3 dígitos (ej. `001`) |
| 28–30 | 3 | Punto de emisión | Código de 3 dígitos (ej. `001`) |
| 31–39 | 9 | Secuencial | 9 dígitos con ceros a la izquierda (ej. `000000001`) |
| 40–47 | 8 | Código numérico | 8 dígitos aleatorios o generados por el emisor |
| 48 | 1 | Tipo de emisión | `1` Emisión normal (off-line) |
| 49 | 1 | Dígito verificador | Algoritmo **Módulo 11** sobre los 48 dígitos previos (pesos cíclicos `2..7` de derecha a izquierda; si `11 - (suma % 11)` da `11` → `0`, si da `10` → `1`) |

### 3.3 Datos obligatorios clave de una Factura SRI (`codDoc = 01`)
- **`<infoTributaria>`:** `ambiente`, `tipoEmision`, `razonSocial`, `nombreComercial`, `ruc` (13 dígitos), `claveAcceso` (49 dígitos), `codDoc` (`01`), `estab` (`001`), `ptoEmi` (`001`), `secuencial` (`000000001`), `dirMatriz`.
- **`<infoFactura>`:** `fechaEmision` (`dd/mm/aaaa`), `dirEstablecimiento`, `obligadoContabilidad` (`SI`/`NO`), datos del comprador:
  - `tipoIdentificacionComprador`: `04` RUC, `05` Cédula, `06` Pasaporte, `07` Consumidor Final (`9999999999999` / `CONSUMIDOR FINAL`), `08` Identificación del exterior.
  - Totales: `totalSinImpuestos`, `totalDescuento`, `totalConImpuestos` (desglose por base imponible y tarifa), `propina`, `importeTotal`, `moneda` (`DOLAR`).
  - `pagos`: `formaPago` (Tabla 24, ej. `01` Sin utilización del sistema financiero / efectivo, `16` Tarjeta de débito, `19` Tarjeta de crédito, `20` Otros con utilización del sistema financiero / transferencia), `total`, `plazo`, `unidadTiempo`.
- **`<detalles>`:** `codigoPrincipal`, `descripcion`, `cantidad`, `precioUnitario`, `descuento`, `precioTotalSinImpuesto`, e `impuestos` (código `2` para IVA).
- **Tarifas de IVA vigentes en Ecuador (`sri.gob.ec/impuesto-al-valor-agregado-iva`):**
  - Código `4`: **15%** (tarifa general vigente desde el 1 de abril de 2024).
  - Código `0`: **0%** (productos/servicios gravados con tarifa 0%, ej. alimentos en estado natural, medicinas, educación).
  - Código `5`: **5%** (bienes específicos como materiales de construcción según normativa vigente).
  - Código `6`: **No Objeto de Impuesto** y Código `7`: **Exento de IVA**.
- **Otros comprobantes SRI habituales:** `03` Liquidación de compra (a proveedores sin RUC), `04` Nota de crédito (devoluciones/anulaciones sobre factura previa), `05` Nota de débito, `06` Guía de remisión (traslado de mercadería) y `07` Comprobante de retención (IR / IVA).

### 3.4 Cómo se adapta esto a nuestra versión v1 (Facturación Simulada)

> **Regla de alcance v1:** El simulador **NO se conectará** a los Web Services SOAP del SRI (`celcer`/`cel`), **NO requerirá** certificados `.p12` ni firma XAdES-BES real. El propósito es que el emprendedor practique la emisión correcta de facturas y entienda su impacto en ventas, impuestos y utilidad sin riesgo fiscal.

Por ello, en la **v1**:
1. **Validaciones reales de formato ecuatoriano (educativas):** validar RUC (13 dígitos), Cédula (10 dígitos), o `Consumidor Final` (`9999999999999`, advirtiendo el tope referencial de USD 50 / USD 200 RIMPE Negocio Popular), numeración `ESTAB-PTOEMI-SECUENCIAL` (`001-001-000000001`) y selección de tarifa de IVA (`15%`, `0%`, `No Objeto`, `Exento`) y forma de pago SRI.
2. **Clave de acceso simulada pero fiel al algoritmo:** generar una cadena de 49 dígitos válida con el algoritmo **Módulo 11** usando la fecha, tipo `01`, RUC configurado del negocio simulado, ambiente `1` (Simulado/Pruebas) y secuencial.
3. **Ciclo de estados simulado:** `Borrador` → `Emitida (Autorizada Simulada)` → `Anulada / Nota de Crédito Simulada` (reemplazando la llamada SOAP por una transición local instantánea).
4. **Salida visual (RIDE Simulado + descarga opcional):** generar una vista previa e impresión/PDF tipo RIDE con código de barras/QR y una marca de agua o leyenda visible obligatoria: **`COMPROBANTE SIMULADO DE PRÁCTICA — SIN VALIDEZ TRIBUTARIA ANTE EL SRI`**.

#### Fuentes primarias (SRI Ecuador)
- Portal principal y Comprobantes Electrónicos SRI:
  - <https://www.sri.gob.ec>
  - <https://www.sri.gob.ec/comprobantes-electronicos>
- Impuesto al Valor Agregado (IVA) vigente en Ecuador:
  - <https://www.sri.gob.ec/impuesto-al-valor-agregado-iva>
- Web Services oficiales SRI (Pruebas y Producción):
  - `https://celcer.sri.gob.ec/comprobantes-electronicos-ws/RecepcionComprobantesOffline?wsdl`
  - `https://celcer.sri.gob.ec/comprobantes-electronicos-ws/AutorizacionComprobantesOffline?wsdl`
  - `https://cel.sri.gob.ec/comprobantes-electronicos-ws/RecepcionComprobantesOffline?wsdl`
  - `https://cel.sri.gob.ec/comprobantes-electronicos-ws/AutorizacionComprobantesOffline?wsdl`

*(Nota de transparencia: el documento PDF completo de la Ficha Técnica de Comprobantes Electrónicos alojado en el repositorio Alfresco del SRI no fue descargable directamente en el entorno sin navegador, por lo que las tablas exactas de códigos XML y la fórmula Módulo 11 se verificaron contrastando el portal SRI con extractos indexados de dicha ficha oficial).*

---

## 4. Funciones Mínimas del Simulador de Negocios (v1) para Emprendedores Pequeños

Tomando lo mejor de cada referente (la estructura modular limpia de **Odoo**, la trazabilidad de movimientos de **ERPNext**, la simplicidad comercial y costo promedio de **Alegra** y **Loyverse**, y las reglas y campos ecuatorianos de **Siigo Contífico** y del **SRI**) y alineado con los objetivos de [AGENTS.md](../../AGENTS.md), estas son las **funciones mínimas indispensables para la v1**:

### 4.1 Perfil del Negocio Emprendedor (Configuración inicial mínima)
- Datos del negocio simulado: Razón social / nombre comercial, RUC ficticio o de práctica (13 dígitos), dirección matriz, código de establecimiento (`001`) y punto de emisión (`001`), régimen referencial (General / RIMPE Emprendedor / RIMPE Negocio Popular) y tarifa IVA por defecto (`15%` o `0%`).

### 4.2 Módulo 1: Productos e Inventario
- **Catálogo de Productos y Servicios:**
  - Campos mínimos: código/SKU, código de barras (opcional), nombre, descripción corta, categoría, tipo (`Producto inventariable` vs. `Servicio`), unidad de medida (`Unidad`, `Kg`, `Litro`, `Caja`, etc.), precio de venta (PVP), tarifa de IVA (`15%`, `0%`, `No Objeto`, `Exento`), costo unitario promedio y stock mínimo de alerta.
- **Control de Stock (Bodega única por defecto en v1):**
  - Stock actual visible en tiempo real y alertas visuales de **stock bajo** (cuando `stock <= stock_minimo`, inspirado en Loyverse/Contífico).
  - **Kardex / Historial de movimientos inmutable** (inspirado en `Stock Ledger Entry` de ERPNext y movimientos `ING`/`EGR` de Contífico): cada compra, venta, anulación o ajuste manual registra fecha, tipo de movimiento, cantidad (+/-), saldo resultante, costo unitario y documento origen.
  - **Ajustes manuales de inventario:** entrada inicial de stock, ajuste por conteo físico o merma/daño con motivo obligatorio.
  - **Costeo automático por Costo Promedio Ponderado** al registrar compras (fórmula de Alegra/Loyverse/Odoo AVCO) para que el emprendedor conozca su costo real y su margen sin calcularlo manualmente.
- *Fuera de v1 (dejar para v2 si se requiere):* multi-bodega compleja, lotes/series, variantes multidimensionales complejas y manufactura/producción.

### 4.3 Módulo 2: Ventas (y Caja rápida para emprendedores)
- **Directorio de Clientes:** tipo de identificación (`Cédula`, `RUC`, `Pasaporte`, `Consumidor Final`), número de documento, nombre/razón social, teléfono, correo y dirección. Opción rápida de venta a **Consumidor Final** (`9999999999999`).
- **Flujo ágil en 1 o 2 pasos (Cotización opcional → Venta directa):**
  - Permitir crear una **Cotización/Proforma** (no descuenta stock) y convertirla en Venta con un clic (Odoo/Alegra/Contífico), o registrar una **Venta directa** tipo mostrador/POS (Loyverse/ERPNext `update_stock`).
- **Registro de Venta:** selección de cliente, líneas de producto (cantidad, precio unitario, descuento por línea o general, cálculo automático de subtotal 0%, subtotal gravado, IVA y total), validación de stock disponible (evitar stock negativo o advertir claramente según regla de negocio) y registro de forma de pago (`Efectivo`, `Transferencia`, `Tarjeta`, etc.) con estado (`Pagada`, `Pendiente / Fiado` o `Pago parcial` para manejar cuentas por cobrar básicas).
- **Descuento automático de inventario** al confirmar la venta y registro del costo de venta (COGS) usando el costo promedio vigente en ese instante (clave para calcular la utilidad real).
- **Devolución / Anulación de venta:** revierte el stock al inventario y genera nota de crédito simulada si la venta fue facturada.

### 4.4 Módulo 3: Compras y Gastos
- **Directorio de Proveedores:** tipo de identificación (`RUC`/`Cédula`), número, razón social, contacto (teléfono/correo) y dirección.
- **Orden de Compra (opcional) y Registro de Compra:**
  - Registrar compras de mercadería/insumos a proveedores (número de factura referencial del proveedor, fecha, proveedor, líneas con producto, cantidad y costo unitario, IVA de compra, costos adicionales simples como flete si aplica, y estado de pago: `Pagada` / `Por pagar`).
  - Al confirmar la recepción de la compra: **incrementa el stock** en el kardex y **recalcula el costo promedio ponderado** del producto.
- **Registro de Gastos Operativos simples** (arriendo, luz, internet, transporte, publicidad — inspirado en `/bills` por categorías de Alegra): no mueven inventario, pero son esenciales para el Panel de Resultados (utilidad neta).

### 4.5 Módulo 4: Facturación Simulada (Estilo SRI Ecuador)
- **Emisión desde una Venta confirmada:** botón *"Emitir Factura Simulada"* con numeración secuencial automática `001-001-000000001`.
- **Generación de datos tipo SRI sin conexión externa:**
  - Cálculo de clave de acceso simulada de **49 dígitos** (Módulo 11).
  - Desglose tributario ecuatoriano: Subtotal 15%, Subtotal 0%, Subtotal No Objeto/Exento, Descuento, IVA 15%, Valor Total y Forma de Pago SRI.
  - Estados: `Borrador` → `Autorizada (Simulada)` → `Anulada (con Nota de Crédito Simulada)`.
- **Visualización e impresión de RIDE Simulado (PDF / vista imprimible):** incluye encabezado con los datos del negocio, bloque de clave de acceso simulada, tabla de detalles, desglose de impuestos y un banner/sello inequívoco de **"DOCUMENTO SIMULADO PARA PRÁCTICA EDUCATIVA — SIN VALIDEZ ANTE EL SRI"**.

### 4.6 Módulo Transversal: Panel de Resultados del Negocio (Ingresos, Costos, Utilidad)
Según [AGENTS.md](../../AGENTS.md), todos los módulos anteriores deben alimentar un tablero comprensible para emprendedores (inspirado en el reporte de valuación de Loyverse y los resúmenes financieros de Alegra/Contífico):
- **Ingresos totales:** suma de ventas confirmadas en el período (desglosando ventas pagadas vs. cuentas por cobrar).
- **Costo de ventas (COGS):** suma del costo promedio de los productos vendidos en el período.
- **Utilidad bruta y margen bruto (%):** $\text{Ingresos netos} - \text{Costo de ventas}$.
- **Gastos operativos y compras de insumos:** egresos del período.
- **Utilidad neta estimada:** $\text{Utilidad bruta} - \text{Gastos operativos}$.
- **Indicadores accionables:** valor total del inventario al costo, productos con stock bajo, top productos más vendidos/rentables y flujo simple de cobros vs. pagos pendientes.
