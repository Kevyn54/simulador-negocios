import Link from "next/link";
import { Boxes, Store } from "lucide-react";

export function Menu({ activo }: { activo: "negocio" | "productos" }) {
  return (
    <nav aria-label="Menú del Negocio" className="mb-7 flex gap-6 border-b border-secondary/20">
      {([["negocio", "Mi Negocio", Store], ["productos", "Productos", Boxes]] as const)
        .map(([ruta, nombre, Icono]) => (
          <Link key={ruta} href={"/" + ruta} aria-current={activo === ruta ? "page" : undefined}
            className="flex items-center gap-2 border-b-4 border-transparent pb-3 font-semibold text-secondary aria-[current=page]:border-accent aria-[current=page]:text-primary">
            <Icono size={18} aria-hidden />{nombre}
          </Link>
        ))}
    </nav>
  );
}
