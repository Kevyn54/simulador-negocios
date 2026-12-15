"use client";

import Link from "next/link";
import { Menu } from "@/components/menu";
import { Card } from "@/components/ui/card";
import { type EstadoFactura, useLista } from "@/lib/directorio";

type Factura = {
  id: string; numero: string; fecha: string; estado: EstadoFactura; total: string;
  cliente: { nombre: string; identificacion: string };
};

export default function Facturas() {
  const { lista, revision, error } = useLista<Factura>("facturas");
  return (
    <>
      <Menu activo="facturas" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-primary">Facturas</h1>
        <Link href="/ventas" className="accion">Ir a Ventas</Link>
      </div>
      <Card className="gap-0 divide-y divide-secondary/20 border-secondary/20 px-5 py-2">
        {error ? <p role="alert">{error}</p> : !revision ? <p>Cargando Facturas…</p> :
          !lista.length ? <p className="py-4">Para emitir la primera Factura, selecciona una Venta activa en Ventas.</p> :
          lista.map(f => (
            <article key={f.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
              <div className="min-w-0 flex-1 basis-52 wrap-anywhere">
                <strong className="text-primary">{f.numero}</strong>
                <p>{f.cliente.nombre}</p>
                <p className="text-sm">{new Date(f.fecha).toLocaleDateString("es-EC", { timeZone: "America/Guayaquil" })}</p>
              </div>
              <span className={"rounded-full px-3 py-1 text-sm font-semibold " +
                (f.estado === "Anulada" ? "bg-destructive/10 text-destructive" : "bg-secondary/10 text-primary")}>{f.estado}</span>
              <strong>${f.total}</strong>
              <Link className="enlace" href={"/facturas/" + f.id} aria-label={"Ver RIDE de " + f.numero}>Ver RIDE</Link>
            </article>
          ))}
      </Card>
    </>
  );
}
