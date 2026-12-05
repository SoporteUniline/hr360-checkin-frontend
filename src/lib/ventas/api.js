// Ventas y partners: llamadas al backend desde el panel de ADAMIA (sesión del administrador, cookie «token»).
// pedir() lanza un Error con `estado` y `datos` (la respuesta del servidor: error, campo, duplicado…).
import Cookies from "js-cookie";

export const BACKEND = process.env.NEXT_PUBLIC_RUTA_BACKEND ?? "";

export async function pedir(ruta, { metodo = "GET", cuerpo, formulario, token } = {}) {
  const headers = { Authorization: `Bearer ${token ?? Cookies.get("token") ?? ""}` };
  if (cuerpo !== undefined) headers["content-type"] = "application/json";
  const r = await fetch(`${BACKEND}${ruta}`, {
    method: metodo,
    headers,
    body: formulario ?? (cuerpo === undefined ? undefined : JSON.stringify(cuerpo)),
  });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(datos?.error || "No se pudo completar. Intenta de nuevo."), { estado: r.status, datos });
  return datos;
}

/** Para useSWR: la ruta es la llave. */
export const lector = (ruta) => pedir(ruta);
