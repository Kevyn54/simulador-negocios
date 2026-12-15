import { Prisma, type Producto } from "@prisma/client";

const Decimal = Prisma.Decimal.clone({ precision: 40, rounding: Prisma.Decimal.ROUND_HALF_UP });
const dinero = (n: Prisma.Decimal) => n.toFixed(2, Prisma.Decimal.ROUND_HALF_UP);

export class ErrorVenta extends Error {
  estado: number;
  constructor(mensaje: string, estado = 400) {
    super(mensaje);
    this.estado = estado;
  }
}

function decimal(valor: unknown, cantidad = false) {
  const formato = cantidad ? /^\d{1,10}(\.\d{1,4})?$/ : /^\d{1,10}(\.\d{1,2})?$/;
  if (!["string", "number"].includes(typeof valor) || !formato.test(String(valor))) {
    throw new ErrorVenta("Revisa las cantidades, precios y descuentos.");
  }
  return new Decimal(String(valor));
}

export type Entrada = {
  productoId: string; cantidad: string; precioUnitario?: string;
  tipoDescuento?: string; valorDescuento?: string;
};

export function validar(lineas: unknown): asserts lineas is Entrada[] {
  if (!Array.isArray(lineas) || !lineas.length || lineas.length > 100 ||
      lineas.some(l => typeof l?.productoId !== "string" || !l.productoId)) {
    throw new ErrorVenta("Selecciona entre 1 y 100 líneas de Producto.");
  }
}

export function calcular(entradas: Entrada[], productos: Producto[]) {
  const catalogo = new Map(productos.map(p => [p.id, p]));
  const bases = new Map<string, Prisma.Decimal>();
  let subtotal = new Decimal(0);
  let descuento = new Decimal(0);
  let iva = new Decimal(0);
  const lineas = entradas.map((l, posicion) => {
    const p = catalogo.get(l.productoId);
    if (!p) throw new ErrorVenta("Producto no disponible.", 404);
    const cantidad = decimal(l.cantidad, true);
    const precio = decimal(l.precioUnitario === undefined ? p.precioBase.toFixed(2) : l.precioUnitario);
    const { tipoDescuento = "$", valorDescuento = "0" } = l;
    const valor = decimal(valorDescuento);
    const bruto = cantidad.mul(precio).toDecimalPlaces(2);
    if (cantidad.isZero() || !["%", "$"].includes(tipoDescuento) ||
        valor.gt(tipoDescuento === "%" ? 100 : bruto)) {
      throw new ErrorVenta("La cantidad debe ser positiva y el descuento no puede superar el importe.");
    }
    const rebaja = tipoDescuento === "%" ? bruto.mul(valor).div(100).toDecimalPlaces(2) : valor;
    const base = bruto.minus(rebaja);
    const impuesto = base.mul(p.iva === "15%" ? "0.15" : "0").toDecimalPlaces(2);
    bases.set(p.iva, (bases.get(p.iva) ?? new Decimal(0)).plus(base));
    subtotal = subtotal.plus(base);
    descuento = descuento.plus(rebaja);
    iva = iva.plus(impuesto);
    return {
      posicion, productoId: p.id, nombre: p.nombre, cantidad: cantidad.toFixed(4),
      precioUnitario: dinero(precio), tarifa: p.iva, tipoDescuento,
      valorDescuento: dinero(valor), descuento: dinero(rebaja), subtotal: dinero(base),
      iva: dinero(impuesto), total: dinero(base.plus(impuesto)),
      costoUnitario: (p.tipo === "BIEN" ? p.costoPromedioPonderado : p.costoReferencial).toFixed(4),
    };
  });
  return {
    lineas, subtotales: Object.fromEntries([...bases].map(([t, n]) => [t, dinero(n)])),
    descuento: dinero(descuento), subtotal: dinero(subtotal), iva: dinero(iva), total: dinero(subtotal.plus(iva)),
  };
}
