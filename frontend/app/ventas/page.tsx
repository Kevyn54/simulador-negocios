"use client";

import { useRef, useState } from "react";
import { api, mensaje } from "@/lib/api";
import Link from "next/link";
import { Menu } from "@/components/menu";
import { Card } from "@/components/ui/card";
import { type Cliente, useLista } from "@/lib/directorio";

type Venta = {
  id: string; fecha: string; cliente: Cliente; estado: "Pendiente" | "Pagada" | "Anulada"; formaPago: string;
  subtotal: string; descuento: string; iva: string; total: string;
  lineas: { id: string; nombre: string; cantidad: string; total: string; tarifa: string }[];
};

const colores = {
  Pagada: "bg-secondary/10 text-primary",
  Pendiente: "bg-accent/30 text-foreground",
  Anulada: "bg-destructive/10 text-destructive",
};

type Operacion = { venta: Venta; accion: "cobrar" | "anular" };

export default function Ventas() {
  const { lista, setLista, revision, error } = useLista<Venta>("ventas");
  const dialogo = useRef<HTMLDialogElement>(null);
  const [operacion, setOperacion] = useState<Operacion>();
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState("");
  const [aviso, setAviso] = useState("");
  const anulando = operacion?.accion === "anular";

  function solicitar(venta: Venta, accion: Operacion["accion"]) {
    setAviso("");
    setFallo("");
    setOperacion({ venta, accion });
    dialogo.current?.showModal();
  }

  async function confirmar() {
    if (!operacion || ocupado) return;
    const { venta, accion } = operacion;
    setOcupado(true);
    try {
      const respuesta = await api("ventas/" + venta.id + "/" + accion, {}, revision);
      const { estado } = await respuesta.json();
      setLista(prev => prev.map(v => v.id === venta.id ? { ...v, estado } : v));
      setAviso(anulando ? "Venta anulada. Se actualizaron las existencias y los ingresos." : "Venta marcada como Pagada.");
      dialogo.current?.close();
    } catch (err) {
      setFallo(mensaje(err));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <Menu activo="ventas" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-primary">Ventas</h1>
        <Link className="accion" href="/ventas/nueva">Nueva Venta</Link>
      </div>
      <p role="status" className="mb-3 font-semibold text-primary">{aviso}</p>
      <Card className="gap-0 divide-y divide-secondary/20 border-secondary/20 px-5 py-2">
        {error ? <p role="alert">{error}</p> : !revision ? <p>Cargando Ventas…</p> :
          !lista.length ? <p className="py-4">Todavía no hay Ventas registradas.</p> :
          lista.map(v => (
            <article key={v.id} className="py-4">
              <details>
                <summary className="cursor-pointer">
                  <span className="inline-flex w-[94%] flex-wrap items-center justify-between gap-3 align-middle">
                    <span className="min-w-0 flex-1 basis-48 wrap-anywhere">
                      <strong className="block text-primary">{v.cliente.nombre}</strong>
                      {new Date(v.fecha).toLocaleString("es-EC")} · {v.formaPago}
                    </span>
                    <span className={"rounded-full px-3 py-1 text-sm " + colores[v.estado]}>{v.estado}</span>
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
            {v.estado === "Anulada" ? (
              <p className="mt-3 text-sm text-destructive">Excluida de los ingresos.</p>
            ) : (
              <div className="mt-3 flex flex-wrap justify-end gap-3">
                {v.estado === "Pendiente" && (
                  <button className="accion px-4 py-2 text-sm" onClick={() => solicitar(v, "cobrar")}>
                    Marcar como Pagada
                  </button>
                )}
                <button className="cursor-pointer rounded-lg border border-destructive px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10"
                  onClick={() => solicitar(v, "anular")}>Anular</button>
              </div>
            )}
            </article>
          ))}
      </Card>
      <dialog ref={dialogo} aria-labelledby="titulo-operacion" aria-describedby="detalle-operacion"
        onCancel={e => { if (ocupado) e.preventDefault(); }}
        className="m-auto w-[min(92vw,28rem)] rounded-xl bg-transparent backdrop:bg-primary/45">
        <Card className="gap-4 border-secondary/20 px-6">
          <h2 id="titulo-operacion" className="text-xl font-bold text-primary">
            {anulando ? "¿Anular esta Venta?" : "¿Confirmar el cobro?"}
          </h2>
          <div id="detalle-operacion" className="grid gap-3">
            <strong className="wrap-anywhere">{operacion?.venta.cliente.nombre} · ${operacion?.venta.total}</strong>
            <p>{anulando
              ? "Los bienes volverán al inventario y la Venta se excluirá de los ingresos. Esta acción no se puede deshacer."
              : "Confirma que recibiste el importe completo de la Venta."}</p>
          </div>
          {fallo && <p role="alert">{fallo}</p>}
          <div className="flex flex-wrap justify-end gap-4">
            <button disabled={ocupado} className="enlace" onClick={() => dialogo.current?.close()}>Cancelar</button>
            {fallo ? <button className="accion" onClick={() => window.location.reload()}>Actualizar listado</button> :
              <button disabled={ocupado} onClick={confirmar}
                className={"accion " + (anulando ? "bg-destructive hover:bg-destructive/90" : "")}>
                {ocupado ? "Procesando…" : anulando ? "Confirmar anulación" : "Confirmar cobro"}
              </button>}
          </div>
        </Card>
      </dialog>
    </>
  );
}
