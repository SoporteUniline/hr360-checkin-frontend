// (05/12/2026) «← Volver a la nómina». Desde el asistente «Nueva nómina» o la ficha de una nómina se abre otra pantalla
// (Asistencias, Centro de incidencias, horas extra, la ficha de un empleado, Revisar sueldos) con `?volver=<url>`; esa
// pantalla muestra el botón para regresar EXACTAMENTE a donde se estaba (mismo paso, mismas fechas). Puras, sin React:
// scripts/test-nomina-asistente.mjs.
//
// Seguridad (redirección abierta): solo se acepta una ruta interna de la nómina: empieza con «/panel/nomina» seguida de
// fin, «/», «?» o «#»; sin «//», «\», esquema, espacios ni caracteres de control. Cualquier otra cosa se ignora.

const MAX = 600;
const RUTA = /^\/panel\/nomina(?:[/?#]|$)/;

/** La ruta de regreso si es segura, o null. Acepta el valor ya decodificado (lo que da URLSearchParams.get). */
export function volverSeguro(valor) {
  if (typeof valor !== "string") return null;
  const v = valor;
  if (!v || v.length > MAX) return null;
  if (!RUTA.test(v)) return null;
  if (/[\\\s\u0000-\u001f\u007f]/.test(v) || v.includes("//") || /%(?:2f|5c|0[0-9a-f]|1[0-9a-f])/i.test(v)) return null;
  try {
    const u = new URL(v, "https://adamia.invalid");
    if (u.origin !== "https://adamia.invalid" || !RUTA.test(u.pathname)) return null;
    return `${u.pathname}${u.search}${u.hash}`;
  } catch {
    return null;
  }
}

/** href + `volver=<ruta>` (codificado). Si la ruta no es segura, el href queda igual. */
export function conVolver(href, volver) {
  const v = volverSeguro(volver);
  if (!v || !href) return href;
  const [base, hash = ""] = String(href).split("#");
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}volver=${encodeURIComponent(v)}${hash ? `#${hash}` : ""}`;
}

/** Sección del panel de una ruta (primer segmento después de /panel): «registro-asistencia», «empleados»… */
export function seccionPanel(ruta) {
  const m = /^\/panel\/([^/?#]+)/.exec(String(ruta ?? ""));
  return m ? m[1] : "";
}

/**
 * ¿Se muestra el botón? Con `?volver=` válido, sí. Sin él, sigue visible mientras se navega dentro de la MISMA sección a
 * la que se llegó (Asistencias cambia su URL al filtrar) usando lo recordado en la sesión del navegador; nunca dentro de
 * la propia nómina. guardado: { volver, seccion } | null.
 */
export function volverVisible({ ruta, volverUrl, guardado }) {
  if (seccionPanel(ruta) === "nomina") return null;
  const v = volverSeguro(volverUrl);
  if (v) return { volver: v, seccion: seccionPanel(ruta) };
  const g = guardado && volverSeguro(guardado.volver);
  if (g && guardado.seccion && guardado.seccion === seccionPanel(ruta)) return { volver: g, seccion: guardado.seccion };
  return null;
}

/** Texto del botón según a dónde regresa: el asistente o la ficha de una nómina. */
export function textoVolver(volver) {
  const v = volverSeguro(volver) ?? "";
  return v.startsWith("/panel/nomina/nueva") ? "Volver a la nueva nómina" : "Volver a la nómina";
}
