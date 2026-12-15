"use client";

import { useEffect, useState } from "react";
import { Plus, TriangleAlert } from "lucide-react";
import { Menu } from "@/components/menu";
import { Card } from "@/components/ui/card";
import { FichaProducto, type Producto } from "@/components/ficha-producto";
import { api, mensaje } from "@/lib/api";

export default function Productos() {
  const [lista, setLista] = useState<Producto[]>([]);
  const [revision, setRevision] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [ficha, setFicha] = useState<Producto | "nuevo" | null>(null);

  useEffect(() => {
    api("productos").then(async r => {
      const perfil = r.headers.get("X-Perfil");
      if (!perfil) throw new Error("Recarga la página para verificar tu sesión.");
      setLista(await r.json());
      setRevision(perfil);
    }).catch(e => setError(mensaje(e)));
  }, []);

  function guardado(p: Producto) {
    setLista(actual => [...actual.filter(item => item.id !== p.id), p]
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")));
    setBusqueda("");
    setFicha(null);
    setAviso("Producto guardado: " + p.nombre);
  }

  const q = busqueda.trim().toLowerCase();
  const visibles = lista.filter(p => [p.codigo, p.nombre, p.codigoBarras].some(v => v.toLowerCase().includes(q)));
  return (
    <>
      <Menu activo="productos" />
      {error ? <p role="alert">{error}</p> : !revision ? <p>Cargando Productos…</p> : ficha ? (
        <FichaProducto producto={ficha === "nuevo" ? undefined : ficha} revision={revision}
          cancelar={() => setFicha(null)} guardado={guardado} />
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl font-bold text-primary">Productos</h1>
            <button className="accion" onClick={() => setFicha("nuevo")}><Plus size={18} aria-hidden />Nuevo Producto</button>
          </div>
          <Card className="border-secondary/20 px-5">
            <input type="search" aria-label="Buscar Productos" placeholder="Nombre, código o código de barras"
              className="w-full rounded-lg border border-secondary/50 p-3 sm:max-w-md"
              value={busqueda} onChange={e => { setBusqueda(e.target.value); setAviso(""); }} />
            {aviso && <p role="status" className="text-primary">{aviso}</p>}
            {!visibles.length ? <p>{q ? "No hay coincidencias." : "Agrega tu primer bien o servicio."}</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-primary text-white">
                    <tr>{["Producto", "IVA", "Precio final", "Stock", "Costo Promedio Ponderado / referencial", "Acción"]
                      .map(t => <th key={t} className="p-3">{t}</th>)}</tr>
                  </thead>
                  <tbody>{visibles.map(p => (
                    <tr key={p.id} className="border-b border-secondary/20 [&>td]:p-3">
                      <td><strong>{p.nombre}</strong><div>{p.codigo} · {p.tipo === "BIEN" ? "Bien" : "Servicio"}</div></td>
                      <td>{p.iva}</td><td>${p.precioFinal}</td>
                      <td>{p.tipo === "BIEN" ? Number(p.stock) : "—"}
                        {p.stockBajo && <span className="flex items-center gap-1 font-semibold text-destructive">
                          <TriangleAlert size={15} aria-hidden />Stock bajo</span>}
                      </td>
                      <td>${p.tipo === "BIEN" ? p.costoPromedioPonderado : p.costoReferencial}</td>
                      <td><button className="enlace" aria-label={"Editar " + p.nombre} onClick={() => setFicha(p)}>Editar</button></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </>
  );
}
