"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LogOut, Save } from "lucide-react";
import { Menu } from "@/components/menu";
import { Card } from "@/components/ui/card";
import { api, mensaje } from "@/lib/api";

const grupos = [
  { conTope: false, titulo: "Datos del Negocio", campos: [
    ["nombreComercial", "Nombre comercial"], ["razonSocial", "Razón social"],
    ["direccion", "Dirección"], ["telefono", "Teléfono"],
  ] },
  { conTope: true, titulo: "Facturación simulada", campos: [
    ["ruc", "RUC (13 dígitos)", 13], ["regimen", "Régimen referencial"],
    ["establecimiento", "Establecimiento", 3], ["puntoEmision", "Punto de emisión", 3],
  ] },
] as const;

export default function Negocio() {
  const [revision, setRevision] = useState("");
  const [datos, setDatos] = useState<Record<string, string>>();
  const [error, setError] = useState("");
  const [guardado, setGuardado] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    api("negocio").then(async r => {
      const perfil = r.headers.get("X-Perfil");
      if (!perfil) throw new Error("No se pudo verificar la sesión. Recarga la página.");
      const valores = await r.json();
      setRevision(perfil);
      setDatos(valores);
    }).catch(e => setError(mensaje(e)));
  }, []);

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const valores = Object.fromEntries(new FormData(form));
    setOcupado(true);
    setGuardado(false);
    setError("");
    try {
      const respuesta = await api("negocio", valores, revision);
      setDatos(await respuesta.json());
      setGuardado(true);
    } catch (e) {
      setError(mensaje(e));
    } finally {
      setOcupado(false);
    }
  }

  async function salir() {
    setOcupado(true);
    try {
      await api("salir", {});
      window.location.replace("/ingreso");
    } catch (e) {
      setError(mensaje(e));
      setOcupado(false);
    }
  }

  if (!datos) return error ? <p role="alert">{error}</p> : <p role="status">Cargando tu Negocio…</p>;

  return (
    <div className="mx-auto max-w-3xl">
      <Menu activo="negocio" />
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-primary">Configuración del Negocio</h1>
        <button type="button" className="enlace flex items-center gap-2" disabled={ocupado} onClick={salir}>
          <LogOut size={16} aria-hidden /> Cerrar sesión
        </button>
      </div>
      <form onSubmit={guardar} onChange={() => setGuardado(false)} className="grid gap-5">
        {grupos.map(({ titulo, campos, conTope }) => (
          <Card key={titulo} className="border-secondary/20 px-6">
            <h2 className="border-l-4 border-accent pl-3 text-xl font-bold text-primary">{titulo}</h2>
            <fieldset disabled={ocupado} className="grid gap-5 sm:grid-cols-2">
              {campos.map(([nombre, etiqueta, largo]) => (
                <label key={nombre}>{etiqueta}
                  {nombre === "regimen" ? (
                    <select name="regimen" required defaultValue={datos.regimen === "General" ? "Régimen General" : datos.regimen}>
                      <option value="">Selecciona un régimen</option>
                      <option>Régimen General</option>
                      <option>RIMPE Emprendedor</option>
                      <option>RIMPE Negocio Popular</option>
                    </select>
                  ) : <input name={nombre} defaultValue={datos[nombre]} required maxLength={largo ?? 200}
                    type={nombre === "telefono" ? "tel" : "text"}
                    inputMode={largo ? "numeric" : undefined}
                    pattern={largo ? "[0-9]{" + largo + "}" : undefined}
                    title={largo ? "Ingresa " + largo + " dígitos" : undefined} />}
                </label>
              ))}
              {conTope && (
                <label>Tope de Consumidor Final (USD)
                  <input name="topeConsumidorFinal" type="number" min="0" max="9999999999.99"
                    step="0.01" defaultValue={datos.topeConsumidorFinal} required />
                </label>
              )}
            </fieldset>
          </Card>
        ))}
        {error && <p role="alert">{error}</p>}
        {guardado && <p role="status" className="font-semibold text-primary">Configuración guardada.</p>}
        <button className="accion sm:justify-self-end" disabled={ocupado}>
          <Save size={18} aria-hidden /> {ocupado ? "Un momento…" : "Guardar cambios"}
        </button>
      </form>
    </div>
  );
}
