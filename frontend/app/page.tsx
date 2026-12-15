import Link from "next/link";
import { Boxes, ChartColumn, ReceiptText, ShoppingBag, ShoppingCart } from "lucide-react";
import { Card } from "@/components/ui/card";

const modules = [
  { name: "Productos e inventario", icon: Boxes },
  { name: "Compras", icon: ShoppingBag },
  { name: "Ventas", icon: ShoppingCart },
  { name: "Facturación", icon: ReceiptText },
  { name: "Resultados del negocio", icon: ChartColumn },
];

export default function Home() {
  return (
    <>
      <p className="font-semibold text-destructive">Crear, crecer y emprender</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight text-primary sm:text-5xl">
        Simulador de Negocios
      </h1>
      <div className="mt-7 flex items-center gap-6">
        <Link href="/ingreso" className="accion">Iniciar sesión</Link>
        <Link href="/registro" className="enlace">Crear cuenta</Link>
      </div>
      <h2 className="mt-12 mb-4 text-lg font-semibold">Módulos en desarrollo</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map(({ name, icon: Icon }) => (
          <li key={name}>
            <Card className="h-full border-secondary/20 px-6 font-semibold">
              <Icon className="text-secondary" aria-hidden />
              {name}
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
