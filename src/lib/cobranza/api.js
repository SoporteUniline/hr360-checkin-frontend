// Cobranza de ADAMIA · llamadas al backend (18/01/2027). Con la sesión normal (cookie «token») o con la llave de cobro de
// una empresa suspendida (sessionStorage). Se usa fetch directo: la llave de cobro no debe pasar por los interceptores de
// axios (que agregan la cookie y cierran la sesión con ciertos 401).
import Cookies from "js-cookie";

export const CLAVE_LLAVE = "adamia-llave-cobro";
const BACKEND = () => (process.env.NEXT_PUBLIC_RUTA_BACKEND ?? "").replace(/\/$/, "");

export function guardarLlaveCobro(token) {
  try { window.sessionStorage.setItem(CLAVE_LLAVE, token); } catch { /* sin almacenamiento */ }
}
export function leerLlaveCobro() {
  try { return window.sessionStorage.getItem(CLAVE_LLAVE); } catch { return null; }
}
export function borrarLlaveCobro() {
  try { window.sessionStorage.removeItem(CLAVE_LLAVE); } catch { /* sin almacenamiento */ }
}

/**
 * pedir("/cobranza/cliente/estado", { token, metodo, cuerpo, form }) → datos. Error con .estado y .datos.
 * token: la llave de cobro; sin él, la sesión normal.
 */
export async function pedir(ruta, { token = null, metodo = "GET", cuerpo, form } = {}) {
  const llave = token || Cookies.get("token");
  const headers = llave ? { Authorization: `Bearer ${llave}` } : {};
  let body;
  if (form) body = form;
  else if (cuerpo !== undefined) { headers["content-type"] = "application/json"; body = JSON.stringify(cuerpo); }
  const r = await fetch(`${BACKEND()}${ruta}`, { method: metodo, headers, body, cache: "no-store" });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(datos?.error || datos?.message || "No se pudo completar. Intenta de nuevo.");
    e.estado = r.status;
    e.datos = datos;
    throw e;
  }
  return datos;
}

/** Para useSWR con la sesión normal. */
export const lector = (ruta) => pedir(ruta);
