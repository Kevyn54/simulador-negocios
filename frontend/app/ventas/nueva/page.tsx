"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Menu } from "@/components/menu";
import { Card } from "@/components/ui/card";
import type { Producto } from "@/components/ficha-producto";
import { api, mensaje } from "@/lib/api";
import { type Cliente, esFinal, useLista } from "@/lib/directorio";

const vacia = { productoId: "", cantidad: "1", precioUnitario: "", tipoDescuento: "%", valorDescuento: "0" };
type Linea = typeof vacia;
type Totales = {
  subtotales: Record<string, string>; descuento: string; iva: string; total: string;
  lineas: { total: string; tarifa: string }[];
};

function useCalculo(lineas: Linea[], revision: string) {
  const [resultado, setResultado] = useState<{ origen: Linea[]; valores?: Totales; error?: string }>();
  useEffect(() => {
    if (!revision || lineas.some(l => !l.productoId)) return;
    let vigente = true;
    const espera = setTimeout(async () => {
      try {
        const r = await api("ventas/calcular", { lineas }, revision);
        const valores = await r.json();
        if (vigente) setResultado({ origen: lineas, valores });
      } catch (e) {
        if (vigente) setResultado({ origen: lineas, error: mensaje(e) });
      }
    }, 200);
    return () => { vigente = false; clearTimeout(espera); };
  }, [lineas, revision]);
  return resultado?.origen === lineas ? resultado : undefined;
}

export default function NuevaVenta() {
  const clientes = useLista<Cliente>("clientes");
  const productos = useLista<Producto>("productos");
  const [seleccion, setSeleccion] = useState("");
  const [lineas, setLineas] = useState<Linea[]>([vacia]);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const final = clientes.lista.find(esFinal);
  const clienteId = seleccion || final?.id;
  const calculo = useCalculo(lineas, clientes.revision);
  const totales = calculo?.valores;

  function cambiar(i: number, campos: Partial<Linea>) {
    setLineas(lista => lista.map((l, j) => i === j ? { ...l, ...campos } : l));
    setError("");
  }

  async function confirmar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!totales || enviando) return;
    const datos = Object.fromEntries(new FormData(e.currentTarget));
    setEnviando(true);
    setError("");
    try {
      await api("ventas", {
        ...datos, clienteId, lineas, totalPrevisto: totales.total,
        tarifas: totales.lineas.map(l => l.tarifa),
      }, clientes.revision);
      window.location.replace("/ventas");
    } catch (err) {
      setError(mensaje(err));
      setLineas(prev => [...prev]);
      setEnviando(false);
    }
  }

  const fallo = clientes.error || productos.error;
  if (fallo) return <p role="alert">{fallo}</p>;
  if (!clientes.revision || !productos.revision) return <p>Cargando Clientes y Productos…</p>;
  if (clientes.revision !== productos.revision) return <p role="alert">La sesión cambió. Recarga la página.</p>;

  return (
    <>
      <Menu activo="ventas/nueva" />
      <h1 className="mb-6 text-3xl font-bold text-primary">Nueva Venta</h1>
      {!productos.lista.length ? <p>Primero <Link className="enlace" href="/productos">agrega un Producto</Link> para vender.</p> :
        <form onSubmit={confirmar}>
          <fieldset disabled={enviando} className="grid min-w-0 gap-5">
            <Card className="flex-wrap items-end gap-4 border-secondary/20 px-5 sm:flex-row">
              <label className="w-full min-w-0 sm:flex-1">Cliente
                <select className="min-w-0" value={clienteId} required onChange={e => setSeleccion(e.target.value)}>
                  {clientes.lista.map(c => <option key={c.id} value={c.id}>{c.nombre} · {c.identificacion}</option>)}
                </select>
              </label>
              <button type="button" className="accion" onClick={() => setSeleccion("")}>Consumidor Final</button>
            </Card>
            {lineas.map((l, i) => {
              const producto = productos.lista.find(p => p.id === l.productoId);
              return (
                <Card key={i} className="gap-4 border-secondary/20 px-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-primary">Línea {i + 1}</h2>
                    {lineas.length > 1 && <button type="button" className="enlace" onClick={() => {
                      setLineas(prev => prev.filter((_, j) => i !== j)); setError("");
                    }}>Quitar línea</button>}
                  </div>
                  <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="min-w-0 sm:col-span-2">Producto
                      <select className="min-w-0" required value={l.productoId} onChange={e => {
                        const p = productos.lista.find(p => p.id === e.target.value);
                        cambiar(i, { productoId: e.target.value, precioUnitario: p?.precioBase ?? "" });
                      }}>
                        <option value="">Selecciona un Producto</option>
                        {productos.lista.map(p => <option key={p.id} value={p.id}>{p.codigo} · {p.nombre}</option>)}
                      </select>
                    </label>
                    <label>Cantidad<input required type="number" min="0.0001" step="0.0001" value={l.cantidad}
                      onChange={e => cambiar(i, { cantidad: e.target.value })} /></label>
                    <label>Precio sin IVA ($)<input required type="number" min="0" step="0.01" value={l.precioUnitario}
                      onChange={e => cambiar(i, { precioUnitario: e.target.value })} /></label>
                    <label>Descuento
                      <select value={l.tipoDescuento} onChange={e => cambiar(i, { tipoDescuento: e.target.value })}>
                        <option value="%">Porcentaje (%)</option><option value="$">Monto ($)</option>
                      </select>
                    </label>
                    <label>Valor ({l.tipoDescuento})<input required type="number" min="0" step="0.01"
                      max={l.tipoDescuento === "%" ? 100 : undefined} value={l.valorDescuento}
                      onChange={e => cambiar(i, { valorDescuento: e.target.value })} /></label>
                    {producto && <div className="self-end sm:col-span-2 sm:text-right">
                      <p className="text-sm">IVA {totales?.lineas[i].tarifa ?? producto.iva} · {producto.tipo === "BIEN" ? "Stock: " + Number(producto.stock) : "Servicio"}</p>
                      <strong className="text-lg text-primary">{totales ? "$" + totales.lineas[i].total : "—"}</strong>
                    </div>}
                  </div>
                </Card>
              );
            })}
            <button type="button" className="enlace justify-self-start" disabled={lineas.length >= 100}
              onClick={() => setLineas(prev => [...prev, vacia])}>+ Agregar línea</button>
            <Card className="grid gap-6 border-secondary/20 px-5 sm:grid-cols-2">
              <div className="grid content-start gap-4">
                <label>Forma de pago<select name="formaPago">
                  <option>Efectivo</option><option>Transferencia</option><option>Tarjeta</option>
                </select></label>
                <label>Estado<select name="estado"><option>Pagada</option><option>Pendiente</option></select></label>
              </div>
              <div className="grid content-start gap-2" aria-live="polite">
                {totales && Object.entries(totales.subtotales).map(([tarifa, monto]) => (
                  <div key={tarifa} className="flex justify-between"><span>Subtotal {tarifa}</span><span>${monto}</span></div>
                ))}
                <div className="flex justify-between">Descuento aplicado<span>{totales ? "$" + totales.descuento : "—"}</span></div>
                <div className="flex justify-between">IVA<span>{totales ? "$" + totales.iva : "—"}</span></div>
                <div className="flex justify-between border-t-2 border-accent pt-2 text-xl font-bold text-primary">
                  Total<span>{totales ? "$" + totales.total : "—"}</span>
                </div>
                {(error || calculo?.error) && <p role="alert">{error || calculo?.error}</p>}
                <button className="accion mt-2" disabled={!totales || !clienteId || enviando}>
                  {enviando ? "Registrando…" : "Confirmar Venta"}
                </button>
              </div>
            </Card>
          </fieldset>
        </form>}
    </>
  );
}
