import { useEffect, useState } from "react";
import { api, mensaje } from "./api";

export type EstadoFactura = "Autorizada (Simulada)" | "Anulada";

export type Cliente = {
  id: string; nombre: string; tipo: string; identificacion: string;
  direccion: string; correo: string; telefono: string;
};

export const esFinal = (c: Cliente) => c.identificacion === "9999999999999";

export function useLista<T>(ruta: string) {
  const [lista, setLista] = useState<T[]>([]);
  const [revision, setRevision] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let vigente = true;
    api(ruta).then(async r => {
      const perfil = r.headers.get("X-Perfil");
      if (!perfil) throw new Error("Recarga la página para verificar tu sesión.");
      const datos = await r.json();
      if (vigente) {
        setLista(datos);
        setRevision(perfil);
      }
    }).catch(e => { if (vigente) setError(mensaje(e)); });
    return () => { vigente = false; };
  }, [ruta]);
  return { lista, setLista, revision, error };
}
