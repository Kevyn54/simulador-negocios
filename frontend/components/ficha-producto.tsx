import { useState, type FormEvent } from "react";
import { Card } from "@/components/ui/card";
import { api, mensaje } from "@/lib/api";

export type Producto = {
  id: string; tipo: "BIEN" | "SERVICIO"; nombre: string; codigo: string; codigoBarras: string;
  unidad: string; categoria: string; iva: string; precioBase: string; precioFinal: string;
  stock: string; stockMinimo: string; stockBajo: boolean;
  costoReferencial: string; costoPromedioPonderado: string;
};

function precioConIva(base: string, iva: string) {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(base)) return "—";
  const [entero, fraccion = ""] = base.split(".");
  const centavos = Number(entero) * 100 + Number(fraccion.padEnd(2, "0"));
  const total = iva === "15%" ? Math.floor((centavos * 115 + 50) / 100) : centavos;
  return "$" + (total / 100).toFixed(2);
}

function Cantidad({ nombre, etiqueta, valor }: { nombre: string; etiqueta: string; valor?: string }) {
  return (
    <label>{etiqueta}
      <input name={nombre} type="number" step="0.0001" min="0" max="9999999999.9999"
        defaultValue={valor} placeholder="0" />
    </label>
  );
}

type Props = {
  producto?: Producto; revision: string;
  cancelar: () => void; guardado: (p: Producto) => void;
};

export function FichaProducto({ producto: p, revision, cancelar, guardado }: Props) {
  const [tipo, setTipo] = useState<string>(p?.tipo ?? "BIEN");
  const [precio, setPrecio] = useState(p?.precioBase ?? "");
  const [iva, setIva] = useState(p?.iva ?? "15%");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    datos.set("tipo", tipo);
    for (const campo of ["stockInicial", "costoInicial", "stockMinimo", "costoReferencial"]) {
      if (datos.get(campo) === "") datos.delete(campo);
    }
    setOcupado(true);
    setError("");
    try {
      const r = await api(p ? "productos/" + p.id : "productos", Object.fromEntries(datos),
        revision, p ? "PUT" : "POST");
      guardado(await r.json());
    } catch (err) {
      setError(mensaje(err));
      setOcupado(false);
    }
  }

  return (
    <Card className="border-secondary/20 px-6">
      <h1 className="text-2xl font-bold text-primary">{p ? "Editar Producto" : "Nuevo Producto"}</h1>
      <form onSubmit={enviar}>
        <fieldset disabled={ocupado} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <label>Tipo
            <select disabled={!!p} value={tipo} onChange={e => setTipo(e.target.value)}>
              <option value="BIEN">Bien inventariable</option><option value="SERVICIO">Servicio</option>
            </select>
          </label>
          <label>Nombre<input name="nombre" defaultValue={p?.nombre} required maxLength={150} /></label>
          <label>Código / SKU<input name="codigo" defaultValue={p?.codigo} required={!!p}
            maxLength={60} placeholder="Automático si lo dejas vacío" /></label>
          <label>Código de barras<input name="codigoBarras" defaultValue={p?.codigoBarras} maxLength={100} /></label>
          <label>Categoría<input name="categoria" defaultValue={p?.categoria} maxLength={100} /></label>
          <label>Unidad de medida<input name="unidad" defaultValue={p?.unidad} maxLength={100} /></label>
          <label>Precio sin IVA (USD)
            <input type="number" name="precioBase" required value={precio} min="0" max="9999999999.99"
              step="0.01" onChange={e => setPrecio(e.target.value)} />
          </label>
          <label>Tarifa de IVA
            <select name="iva" value={iva} onChange={e => setIva(e.target.value)}>
              {["15%", "0%", "No Objeto", "Exento"].map(t => <option key={t}>{t}</option>)}
            </select>
          </label>
          <div className="rounded-lg bg-accent/20 px-4 py-2 text-sm font-semibold text-primary">
            Precio final con IVA
            <output className="block text-2xl">{precioConIva(precio, iva)}</output>
          </div>
          {tipo === "SERVICIO" ? (
            <Cantidad key="servicio" nombre="costoReferencial" etiqueta="Costo referencial (USD)" valor={p?.costoReferencial} />
          ) : (
            <>
              <Cantidad nombre="stockMinimo" etiqueta="Stock mínimo" valor={p?.stockMinimo} />
              {p ? (
                <p className="self-center text-sm sm:col-span-2">Stock actual: {p.stock}. Las existencias se actualizan mediante el Kardex.</p>
              ) : (
                <>
                  <Cantidad nombre="stockInicial" etiqueta="Stock inicial (opcional)" />
                  <Cantidad nombre="costoInicial" etiqueta="Costo unitario inicial (USD)" />
                </>
              )}
            </>
          )}
        </fieldset>
        {error && <p className="mt-5" role="alert">{error}</p>}
        <div className="mt-8 flex flex-wrap justify-end gap-5">
          <button type="button" disabled={ocupado} onClick={cancelar} className="enlace">Cancelar</button>
          <button disabled={ocupado} className="accion">{ocupado ? "Guardando…" : "Guardar Producto"}</button>
        </div>
      </form>
    </Card>
  );
}
