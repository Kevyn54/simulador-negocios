export async function api(ruta: string, datos?: Record<string, FormDataEntryValue>, revision?: string, metodo?: "POST" | "PUT") {
  const respuesta = await fetch("/api/" + ruta, {
    method: metodo ?? (datos ? (ruta === "negocio" ? "PUT" : "POST") : "GET"),
    headers: { "Content-Type": "application/json", ...(revision && { "X-Perfil": revision }) },
    body: JSON.stringify(datos),
    cache: "no-store",
  });
  if (respuesta.status === 401 && ruta !== "ingreso") {
    window.location.replace("/ingreso");
    throw new Error("La sesión ha caducado.");
  }
  if (!respuesta.ok) {
    const detalle = await respuesta.json().catch(() => null);
    throw new Error(detalle?.error ?? "El servicio no está disponible. Inténtalo de nuevo.");
  }
  return respuesta;
}

export function mensaje(error: unknown) {
  return error instanceof Error && !(error instanceof TypeError)
    ? error.message : "No se pudo conectar. Comprueba tu conexión.";
}
