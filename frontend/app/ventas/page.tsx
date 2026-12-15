"use client";

import Link from "next/link";
import { Menu } from "@/components/menu";
import { Card } from "@/components/ui/card";
import { type Cliente, useLista } from "@/lib/directorio";

type Venta = {
  id: string; fecha: string; cliente: Cliente; estado: string; formaPago: string;
  subtotal: string; descuento: string; iva: string; total: string;
  lineas: { id: string; nombre: string; cantidad: string; total: string; tarifa: string }[];
};

export default function Ventas() {
  const { lista, revision, error } = useLista<Venta>("ventas");
  return (
    <>
      <Menu activo="ventas" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-primary">Ventas</h1>
        <Link className="accion" href="/ventas/nueva">Nueva Venta</Link>
      </div>
      <Card className="gap-0 divide-y divide-secondary/20 border-secondary/20 px-5 py-2">
        {error ? <p role="alert">{error}</p> : !revision ? <p>Cargando Ventas…</p> :
          !lista.length ? <p className="py-4">Todavía no hay Ventas registradas.</p> :
          lista.map(v => (
            <details key={v.id} className="py-4">
              <summary className="cursor-pointer">
                <span className="inline-flex w-[94%] flex-wrap items-center justify-between gap-3 align-middle">
                  <span className="min-w-0 flex-1 basis-48 wrap-anywhere">
                    <strong className="block text-primary">{v.cliente.nombre}</strong>
                    {new Date(v.fecha).toLocaleString("es-EC")} · {v.formaPago}
                  </span>
                  <span className={"rounded-full px-3 py-1 text-sm " + (v.estado === "Pagada" ? "bg-secondary/10" : "bg-accent/30")}>{v.estado}</span>
                  <strong className="text-lg text-primary">${v.total}</strong>
                </span>
              </summary>
              <div className="mt-4 grid gap-2 rounded-lg bg-background p-4 text-sm">
                {v.lineas.map(l => <div key={l.id} className="flex justify-between gap-3">
                  <span>{l.cantidad} × {l.nombre} · IVA {l.tarifa}</span><strong>${l.total}</strong>
                </div>)}
                <p className="border-t border-secondary/20 pt-2">Descuento: ${v.descuento} · Subtotal neto: ${v.subtotal} · IVA: ${v.iva}</p>
              </div>
            </details>
          ))}
      </Card>
    </>
  );
}
