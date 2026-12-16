import Link from "next/link";
import { Boxes, Store, Users, ReceiptText, ShoppingCart, FileText } from "lucide-react";

export function Menu({ activo }: { activo: "negocio" | "productos" | "clientes" | "ventas" | "ventas/nueva" | "facturas" }) {
  return (
    <nav aria-label="Menú del Negocio" className="mb-7 flex flex-wrap gap-x-5 gap-y-3 border-b border-secondary/20">
      {([["negocio", "Mi Negocio", Store], ["productos", "Productos", Boxes],
        ["clientes", "Clientes", Users], ["ventas/nueva", "Nueva Venta", ShoppingCart],
        ["ventas", "Ventas", ReceiptText], ["facturas", "Facturas", FileText]] as const)
        .map(([ruta, nombre, Icono]) => (
          <Link key={ruta} href={"/" + ruta} aria-current={activo === ruta ? "page" : undefined}
            className="flex items-center gap-2 border-b-4 border-transparent pb-3 font-semibold text-secondary aria-[current=page]:border-accent aria-[current=page]:text-primary">
            <Icono size={18} aria-hidden />{nombre}
          </Link>
        ))}
    </nav>
  );
}
