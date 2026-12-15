// Reglas puras de Recursos RH y de Gente que Suma en el sitio público (05/12/2026, docs/marketing-rh.md). Se prueban con
// scripts/test-recursos.mjs. El texto de la casilla de noticias es el MISMO del formulario de prospectos (NOTICIAS).
import { NOTICIAS, correoValido, limpiarCorreo } from "../prospectos/reglas.mjs";

export { NOTICIAS };

export const TEMAS_POLITICA = Object.freeze([
  { id: "asistencia", texto: "Asistencia y puntualidad" },
  { id: "vacaciones", texto: "Vacaciones" },
  { id: "celular", texto: "Uso de celular" },
  { id: "home_office", texto: "Home office" },
  { id: "vestimenta", texto: "Código de vestimenta" },
]);
export const TOLERANCIAS = Object.freeze(["10 minutos", "5 minutos", "15 minutos", "Sin tolerancia"]);

/** ¿El formulario de descarga (o del generador) deja enviar? → { valido, errores: { campo: mensaje } } */
export function revisarLead({ nombre, correo, aviso }) {
  const errores = {};
  if (String(nombre ?? "").trim().length < 2) errores.nombre = "Escribe tu nombre.";
  if (!limpiarCorreo(correo)) errores.correo = "Escribe tu correo: ahí te mandamos el archivo.";
  else if (!correoValido(correo)) errores.correo = "Revisa tu correo (ejemplo: nombre@empresa.com).";
  if (!aviso) errores.aviso = "Para continuar acepta el Aviso de privacidad.";
  return { valido: Object.keys(errores).length === 0, errores };
}

/** Cuerpo de POST /checador/prospectos/publico para una descarga. La casilla de noticias va aparte y opcional. */
export function cuerpoDescarga({ nombre, correo, noticias, slug, avisoVersion }) {
  const c = limpiarCorreo(correo);
  return {
    nombre: String(nombre ?? "").trim(),
    celular: null,
    correo: c,
    origen: { tipo: "recurso", slug },
    aviso_version: avisoVersion,
    acepta_noticias: noticias === true,
    ...(noticias === true ? { noticias_version: NOTICIAS.version } : {}),
  };
}

/** Cuerpo de POST /checador/recursos/publico/generar. sitio_web: la trampa (siempre vacía para una persona). */
export function cuerpoGenerador({ tipo, datos, nombre, correo, noticias, avisoVersion, trampa = "" }) {
  return { tipo, datos, sitio_web: trampa, ...cuerpoDescarga({ nombre, correo, noticias, slug: tipo === "politica" ? "ia-politica" : "ia-descripcion-puesto", avisoVersion }), origen: undefined };
}

/** Respuesta del generador → lo que ve la persona. */
export function resultadoGenerador(estado, cuerpo = {}) {
  if (estado === 200 && cuerpo?.documento) return { tipo: "ok", documento: cuerpo.documento };
  if (estado === 503) return { tipo: "sin_ia", texto: cuerpo?.error || "Por ahora el generador con IA no está disponible. Descarga la plantilla en Word y llénala tú.", plantilla: cuerpo?.plantilla ?? null };
  if (estado === 429) return { tipo: "limite", texto: cuerpo?.error || "Llegaste al límite de documentos por hoy. Vuelve mañana o descarga la plantilla." };
  if (estado === 422) return { tipo: "rechazo", texto: cuerpo?.error || "Solo podemos generar políticas de empresa y descripciones de puesto." };
  if (estado === 400) return { tipo: "datos", texto: cuerpo?.error || "Revisa los datos del formulario." };
  return { tipo: "error", texto: cuerpo?.error || "No pudimos generar el documento. Intenta de nuevo en un minuto." };
}

/** Nombre de archivo para el .docx del borrador («Política de home office» → «politica-de-home-office.docx»). */
export const archivoDocx = (titulo) => `${String(titulo ?? "borrador").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "borrador"}.docx`;

// ── Gente que Suma: /gente-que-suma/confirmar y /gente-que-suma/encuesta ────────────────────────────────────────────
// Mismo formato que firma el backend (modules/newsletter/services/tokens.js).
export const tokenConfirmarValido = (t) => /^c\.[0-9a-z]{1,12}\.[0-9a-z]{1,12}\.[A-Za-z0-9_-]{22}$/.test(String(t ?? ""));
export const tokenEncuestaValido = (t) => /^e\.[0-9a-z]{1,12}\.[0-9a-z]{1,12}\.[A-Za-z0-9_-]{22}$/.test(String(t ?? ""));

export function resultadoConfirmar(estado, cuerpo = {}) {
  if (estado === 200 && cuerpo?.ok) {
    return cuerpo.ya_estaba
      ? { tipo: "ya", titulo: "Ya estabas suscrito", texto: "Recibirás Gente que Suma el primer martes de cada mes. No tienes que hacer nada más." }
      : { tipo: "listo", titulo: "¡Listo! Ya eres parte de Gente que Suma", texto: "Te llegará un correo al mes con lo nuevo en Recursos Humanos. Puedes darte de baja cuando quieras desde cualquier correo." };
  }
  if (estado === 410) return { tipo: "vencido", titulo: "Este enlace ya venció", texto: cuerpo?.error || "Si quieres recibir Gente que Suma, marca la casilla de noticias en cualquier formulario de adamia.com.mx." };
  if (estado === 409) return { tipo: "baja", titulo: "Te diste de baja antes", texto: cuerpo?.error || "Respetamos tu decisión: no te volvimos a suscribir." };
  if (estado === 400 || estado === 404) return { tipo: "invalido", titulo: "No encontramos este enlace", texto: "Revisa que hayas abierto el enlace completo de tu correo." };
  return { tipo: "error", titulo: "No pudimos confirmar en este momento", texto: "Intenta de nuevo en unos minutos." };
}

export function resultadoEncuesta(estado, cuerpo = {}) {
  if (estado === 200 && cuerpo?.ok) return { tipo: "listo", elegida: cuerpo.elegida, pregunta: cuerpo.pregunta, resultados: cuerpo.resultados ?? null };
  if (estado === 400 || estado === 404) return { tipo: "invalido", texto: cuerpo?.error || "Esta pregunta ya no está disponible." };
  return { tipo: "error", texto: cuerpo?.error || "No pudimos guardar tu respuesta. Intenta más tarde." };
}
