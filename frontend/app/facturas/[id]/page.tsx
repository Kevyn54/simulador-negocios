"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import JsBarcode from "jsbarcode";
import { Printer } from "lucide-react";
import { Card } from "@/components/ui/card";
import { api, mensaje } from "@/lib/api";
import type { Cliente, EstadoFactura } from "@/lib/directorio";
import "./ride.css";

type Ride = {
  numero: string; claveAcceso: string; fecha: string; estado: EstadoFactura; sello: string;
  emisor: { nombreComercial: string; razonSocial: string; ruc: string; direccion: string; telefono: string; regimen: string };
  cliente: Omit<Cliente, "id">;
  subtotales: Record<string, string>;
  venta: {
    fecha: string; formaPago: string; descuento: string; subtotal: string; iva: string; total: string;
    lineas: { nombre: string; cantidad: string; precioUnitario: string; tarifa: string;
      descuento: string; subtotal: string; iva: string; total: string }[];
  };
};

function fecha(valor: string) {
  return new Date(valor).toLocaleString("es-EC", { timeZone: "America/Guayaquil" });
}

function Clave({ valor }: { valor: string }) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (svg.current) JsBarcode(svg.current, valor, {
      format: "CODE128", displayValue: false, height: 80, width: 2, margin: 8,
    });
  }, [valor]);
  return (
    <div className="text-center">
      <svg ref={svg} className="mx-auto h-auto w-full max-w-lg" aria-label="Código de barras de la clave de acceso" />
      <p className="break-all font-mono text-sm tracking-wide">Clave de acceso · {valor}</p>
    </div>
  );
}

export default function Comprobante() {
  const { id } = useParams<{ id: string }>();
  const [factura, setFactura] = useState<Ride>();
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    async function cargar() {
      try {
        const respuesta = await api("facturas/" + encodeURIComponent(id));
        const datos = await respuesta.json();
        if (vigente) { setFactura(datos); setError(""); }
      } catch (e) {
        if (vigente) setError(mensaje(e));
      }
    }
    setFactura(undefined);
    cargar();
    window.addEventListener("focus", cargar);
    return () => { vigente = false; window.removeEventListener("focus", cargar); };
  }, [id]);

  if (error) return <p role="alert">{error} <Link className="enlace" href="/facturas">Volver a Facturas</Link></p>;
  if (!factura) return <p role="status">Preparando RIDE…</p>;
  const { emisor, cliente, venta, estado } = factura;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link className="enlace" href="/facturas">Volver a Facturas</Link>
        <button className="accion" onClick={() => window.print()}>
          <Printer size={18} aria-hidden /> Imprimir o guardar PDF
        </button>
      </div>
      <Card className="ride gap-5 border-secondary/20 px-6 text-sm">
        <p className="sello rounded-md border-2 border-destructive p-2 text-center font-bold text-destructive">
          {factura.sello}
        </p>
        <div className="cabecera grid gap-5 wrap-anywhere sm:grid-cols-2">
          <section>
            <h1 className="text-2xl font-bold text-primary">{emisor.nombreComercial}</h1>
            <p className="font-semibold">{emisor.razonSocial}</p>
            <p>RUC {emisor.ruc}</p>
            <p>{emisor.direccion} · {emisor.telefono}</p>
            <p>{emisor.regimen}</p>
          </section>
          <section className="border-l-4 border-accent pl-4">
            <h2 className="text-xl font-bold text-primary">Factura · RIDE</h2>
            <p className="text-lg font-bold">{factura.numero}</p>
            <p className={estado === "Anulada" ? "font-bold uppercase text-destructive" : "font-semibold text-secondary"}>{estado}</p>
            <p>Emisión: {fecha(factura.fecha)}</p>
            <p>Ambiente de pruebas · Emisión normal</p>
          </section>
        </div>
        <Clave valor={factura.claveAcceso} />
        <section className="grid gap-1 border-y border-secondary/30 py-3 wrap-anywhere">
          <p><strong>Cliente:</strong> {cliente.nombre} · {cliente.identificacion}</p>
          <p>{[cliente.direccion, cliente.telefono, cliente.correo].filter(Boolean).join(" · ")}</p>
          <p>Venta: {fecha(venta.fecha)} · Forma de pago: {venta.formaPago} · Moneda: USD</p>
        </section>
        <div className="detalle overflow-x-auto">
          <table className="w-full text-right text-xs tabular-nums">
            <thead className="bg-primary text-white">
              <tr>{["Producto", "Cant.", "P. unit.", "Desc.", "Base", "Tarifa", "IVA", "Total"].map(t =>
                <th key={t} className="p-2 first:text-left">{t}</th>)}</tr>
            </thead>
            <tbody>{venta.lineas.map((l, i) => (
              <tr key={i} className="border-b border-secondary/20 [&>td]:p-2">
                <td className="text-left wrap-anywhere">{l.nombre}</td><td>{l.cantidad}</td>
                <td>{l.precioUnitario}</td><td>{l.descuento}</td><td>{l.subtotal}</td>
                <td>{l.tarifa}</td><td>{l.iva}</td><td>{l.total}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <dl className="ml-auto grid w-full max-w-sm grid-cols-[1fr_auto] gap-x-4 gap-y-1 tabular-nums">
          {Object.entries(factura.subtotales).map(([tarifa, monto]) => (
            <div key={tarifa} className="contents"><dt>Subtotal {tarifa}</dt><dd className="text-right">${monto}</dd></div>
          ))}
          <dt>Descuento aplicado</dt><dd className="text-right">${venta.descuento}</dd>
          <dt>Subtotal neto</dt><dd className="text-right">${venta.subtotal}</dd>
          <dt>IVA</dt><dd className="text-right">${venta.iva}</dd>
          <div className="col-span-2 mt-2 flex justify-between border-t-2 border-accent pt-2 text-lg font-bold text-primary">
            <dt>Total</dt><dd>${venta.total}</dd>
          </div>
        </dl>
      </Card>
    </>
  );
}
