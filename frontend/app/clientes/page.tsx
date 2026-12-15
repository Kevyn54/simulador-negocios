"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Menu } from "@/components/menu";
import { Card } from "@/components/ui/card";
import { api, mensaje } from "@/lib/api";
import { type Cliente, esFinal, useLista } from "@/lib/directorio";

export default function Clientes() {
  const { lista, setLista, revision, error } = useLista<Cliente>("clientes");
  const [ficha, setFicha] = useState<Cliente | "nuevo" | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const actual = ficha && ficha !== "nuevo" ? ficha : undefined;

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(e.currentTarget));
    setOcupado(true);
    setAviso("");
    try {
      const respuesta = await api(actual ? "clientes/" + actual.id : "clientes",
        datos, revision, actual ? "PUT" : "POST");
      const c: Cliente = await respuesta.json();
      setLista(prev => [...prev.filter(x => x.id !== c.id), c].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")));
      setFicha(null);
    } catch (err) {
      setAviso(mensaje(err));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <Menu activo="clientes" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-primary">{ficha ? actual ? "Editar Cliente" : "Nuevo Cliente" : "Clientes"}</h1>
        {!ficha && revision && <button className="accion" onClick={() => setFicha("nuevo")}>Nuevo Cliente</button>}
      </div>
      {error ? <p role="alert">{error}</p> : !revision ? <p>Cargando Clientes…</p> : ficha ? (
        <Card className="border-secondary/20 px-6">
          <form onSubmit={guardar}>
            <fieldset disabled={ocupado} className="grid gap-5 sm:grid-cols-2">
              <label>Tipo de identificación
                <select name="tipo" defaultValue={actual?.tipo}>
                  <option>Cédula</option><option>RUC</option><option>Pasaporte</option>
                </select>
              </label>
              <label>Número de identificación<input name="identificacion" required maxLength={30} defaultValue={actual?.identificacion} /></label>
              <label>Nombre o razón social<input name="nombre" required maxLength={200} defaultValue={actual?.nombre} /></label>
              <label>Teléfono<input name="telefono" type="tel" maxLength={200} defaultValue={actual?.telefono} /></label>
              <label>Correo electrónico<input name="correo" type="email" maxLength={200} defaultValue={actual?.correo} /></label>
              <label>Dirección<input name="direccion" maxLength={200} defaultValue={actual?.direccion} /></label>
            </fieldset>
            {aviso && <p role="alert" className="mt-4">{aviso}</p>}
            <div className="mt-6 flex flex-wrap justify-end gap-5">
              <button type="button" className="enlace" disabled={ocupado} onClick={() => { setFicha(null); setAviso(""); }}>Cancelar</button>
              <button className="accion" disabled={ocupado}>Guardar Cliente</button>
            </div>
          </form>
        </Card>
      ) : (
        <Card className="gap-0 divide-y divide-secondary/20 border-secondary/20 px-6 py-1">
          {lista.map(c => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0 wrap-anywhere">
                <strong className="text-primary">{c.nombre}</strong>
                <p className="text-sm">{esFinal(c) ? c.identificacion : c.tipo + " · " + c.identificacion}</p>
                <p className="text-sm">{[c.telefono, c.correo, c.direccion].filter(Boolean).join(" · ")}</p>
              </div>
              {esFinal(c) ? <Link className="enlace" href="/ventas/nueva">Nueva Venta</Link>
                : <button className="enlace" aria-label={"Editar " + c.nombre} onClick={() => setFicha(c)}>Editar</button>}
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
