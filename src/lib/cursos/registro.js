// Envío del registro de un curso gratis (14/12/2026). ÚNICA pieza que habla con el backend: reutiliza el mismo
// endpoint que /contacto, los ebooks y las páginas de partner — POST {NEXT_PUBLIC_RUTA_BACKEND}/checador/prospectos/publico
// (guarda el prospecto y su ficha de venta con empresa, empleados y UTM) — y la constancia del Aviso de privacidad
// (POST /checador/legal/aceptaciones). Nunca detiene a la persona: si el backend falla, los videos se desbloquean igual
// y el error queda en consola. Las reglas del cuerpo están en ./catalogo.mjs (puras, con pruebas).
import { AVISO_PRIVACIDAD } from "@/lib/legal/documentos";
import { DOCS_AVISO, registrarAceptacion } from "@/lib/legal/aceptacion";
import { partnerDeCookie, utmDe } from "@/lib/ventas/reglas.mjs";
import { claveRegistro, cuerpoRegistroCurso, marcaRegistro, yaRegistrado } from "./catalogo.mjs";

/** Guarda al prospecto. → { ok: boolean, error?: string } (error = mensaje del backend para la persona, si lo hay). */
export async function guardarRegistroCurso(formulario, { slug }) {
  const backend = process.env.NEXT_PUBLIC_RUTA_BACKEND;
  if (!backend) return { ok: false };
  let partner = null;
  let utm = null;
  try {
    partner = partnerDeCookie(document.cookie);
    utm = utmDe(window.location.search);
  } catch { /* sin cookies o sin ventana: sin atribución */ }
  const cuerpo = cuerpoRegistroCurso(formulario, { slug, avisoVersion: AVISO_PRIVACIDAD.version, utm, partner });
  registrarAceptacion({ contexto: "contacto", documentos: DOCS_AVISO, nombre: cuerpo.nombre, correo: cuerpo.correo || undefined, telefono: cuerpo.celular || undefined });
  try {
    const r = await fetch(`${backend}/checador/prospectos/publico`, {
      method: "POST",
      keepalive: true,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(cuerpo),
    });
    if (r.ok) return { ok: true };
    const j = await r.json().catch(() => ({}));
    console.error("No se guardó el registro del curso:", r.status, j?.error ?? "");
    return { ok: false, ...(r.status === 400 && j?.error ? { error: String(j.error) } : {}) };
  } catch (error) {
    console.error("No se guardó el registro del curso:", error);
    return { ok: false };
  }
}

/** ¿Este navegador ya se registró a este curso? (localStorage puede no existir o fallar: entonces, no). */
export function leerRegistroLocal(slug) {
  try {
    return yaRegistrado(window.localStorage.getItem(claveRegistro(slug)));
  } catch {
    return false;
  }
}

export function guardarRegistroLocal(slug) {
  try {
    window.localStorage.setItem(claveRegistro(slug), marcaRegistro());
  } catch { /* modo privado o almacenamiento bloqueado: se desbloquea solo en esta visita */ }
}
