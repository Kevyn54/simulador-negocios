"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, Store } from "lucide-react";
import { Card } from "@/components/ui/card";
import { api, mensaje } from "@/lib/api";

export function Acceso({ registro }: { registro: boolean }) {
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnviando(true);
    setError("");
    try {
      await api(registro ? "registro" : "ingreso", Object.fromEntries(new FormData(event.currentTarget)));
      window.location.replace("/negocio");
    } catch (e) {
      setError(mensaje(e));
      setEnviando(false);
    }
  }

  return (
    <Card className="mx-auto max-w-md border-secondary/20 p-7 sm:p-9">
      <Store aria-hidden className="size-11 rounded-xl bg-accent/25 p-2 text-primary" />
      <div>
        <h1 className="text-3xl font-bold text-primary">{registro ? "Crea tu cuenta" : "Inicia sesión"}</h1>
        <p className="mt-2 text-sm">{registro ? "Después podrás configurar tu Negocio." : "Accede a tu Negocio en el simulador."}</p>
      </div>
      <form onSubmit={enviar} className="grid gap-5">
        <label>Correo electrónico
          <input type="email" name="correo" autoComplete="username" maxLength={254} required />
        </label>
        <label>Contraseña
          <input type="password" name="clave" minLength={12} maxLength={128} required
            autoComplete={registro ? "new-password" : "current-password"} />
          {registro && <span className="text-xs font-normal">Usa entre 12 y 128 caracteres.</span>}
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="accion" disabled={enviando}>
          {enviando ? "Un momento…" : registro ? "Crear cuenta" : "Iniciar sesión"} <ArrowRight size={18} aria-hidden />
        </button>
      </form>
      <p className="text-center text-sm">
        {registro ? "¿Ya tienes cuenta? " : "¿Primera vez aquí? "}
        <Link className="enlace" href={registro ? "/ingreso" : "/registro"}>
          {registro ? "Inicia sesión" : "Crea tu cuenta"}
        </Link>
      </p>
    </Card>
  );
}
