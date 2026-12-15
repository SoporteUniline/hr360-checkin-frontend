// «Correos y reuniones» del Super Admin (15/12/2026, docs/correos-reuniones.md). Reglas PURAS de la pantalla
// (src/app/dashboard/correos-reuniones): plantillas de cada tipo de reunión, cuándo se reescribe el texto, destinatarios,
// adjuntos (tope de 20 MB), validación antes de enviar y el cuerpo que va al servidor. La vista previa y el envío usan el
// MISMO cuerpo (datosParaServidor): lo que se ve en «Así le llega» es lo que se manda. Pruebas: scripts/test-correos-reuniones.mjs.
// Las mismas reglas las vuelve a revisar el backend (modules/ventas/services/correosReuniones.js).

export const MODOS = [
  { id: "reunion", texto: "Invitar a reunión" },
  { id: "correo", texto: "Solo correo con documentos" },
];
export const TIPOS = [
  { id: "demo", texto: "Demo" },
  { id: "seguimiento", texto: "Seguimiento" },
  { id: "capacitacion", texto: "Capacitación" },
  { id: "otra", texto: "Otra" },
];
export const DURACIONES = [15, 30, 45, 60, 90, 120];
export const TOPE_BYTES = 20 * 1024 * 1024;
export const TOPE_ARCHIVOS = 10;
export const TOPE_DESTINATARIOS = 10;
export const EXTENSIONES = ["pdf", "png", "jpg", "jpeg", "webp", "gif", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "zip"];
export const ACEPTA = EXTENSIONES.map((e) => `.${e}`).join(",");

// Textos de la maqueta aprobada. {nombre} se cambia por el nombre de cada destinatario al enviar; {firma}, por el nombre
// de quien envía (se pone al llenar el texto).
const TEXTOS = {
  demo: ["Te invito a conocer ADAMIA en una demo de 45 minutos", "Hola {nombre},\n\nGracias por tu interés en ADAMIA. Te comparto la invitación para una demostración en vivo: te muestro cómo llevar asistencias, nómina y el registro de jornada que pide la ley 2027, con tus casos reales.\n\nTe adjunto la presentación y la cotización que platicamos.\n\nSaludos,\n{firma}"],
  seguimiento: ["Seguimiento: ¿cómo vas con la propuesta de ADAMIA?", "Hola {nombre},\n\nMe gustaría resolver tus dudas sobre la propuesta. Te dejo la invitación a una llamada corta.\n\nSaludos,\n{firma}"],
  capacitacion: ["Capacitación de ADAMIA para tu equipo de RH", "Hola {nombre},\n\nAgendamos la capacitación para tu equipo. Al final de la sesión ya podrán operar el reloj checador y las asistencias.\n\nSaludos,\n{firma}"],
  otra: ["Reunión con ADAMIA", "Hola {nombre},\n\nTe comparto la invitación.\n\nSaludos,\n{firma}"],
  correo: ["Documentos de ADAMIA", "Hola {nombre},\n\nTe comparto los documentos que platicamos. Cualquier duda, responde a este correo.\n\nSaludos,\n{firma}"],
};

const primerNombre = (n) => String(n ?? "").trim().split(/\s+/)[0] || "";

/** Asunto y mensaje de la plantilla. modo «correo» usa la de documentos; «reunion», la del tipo. */
export function plantilla(modo, tipo, firma = "") {
  const [asunto, mensaje] = modo === "correo" ? TEXTOS.correo : TEXTOS[tipo] ?? TEXTOS.otra;
  return { asunto, mensaje: mensaje.replace("{firma}", primerNombre(firma) || "Equipo ADAMIA") };
}

/**
 * Cambiar de tipo o de modo. Si el texto sigue igual a la plantilla anterior (no lo editó), se reescribe solo. Si lo
 * editó, NO se pisa: se pregunta (pregunta: true) y la pantalla decide con lo que conteste. → { asunto, mensaje, pregunta }
 */
export function textosAlCambiar(actual, anterior, nueva) {
  const editado = actual.asunto !== anterior.asunto || actual.mensaje !== anterior.mensaje;
  if (!editado) return { ...nueva, pregunta: false };
  if (actual.asunto === nueva.asunto && actual.mensaje === nueva.mensaje) return { ...nueva, pregunta: false };
  return { asunto: actual.asunto, mensaje: actual.mensaje, pregunta: true };
}

// ── Destinatarios ───────────────────────────────────────────────────────────────────────────────────────────────
const RE_CORREO = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
export function correoValido(c) {
  const s = String(c ?? "").trim();
  if (!s || s.length > 254 || /\.\.|^\.|\.@/.test(s)) return false;
  return RE_CORREO.test(s) && /\.[a-z]{2,}$/i.test(s);
}

/** Agrega un destinatario ({ correo, nombre?, prospecto_id?, empresa? }). → { lista, error } */
export function agregarDestinatario(lista, d) {
  const correo = String(d?.correo ?? "").trim().toLowerCase();
  if (!correoValido(correo)) return { lista, error: `«${String(d?.correo ?? "").trim() || "(vacío)"}» no es un correo válido.` };
  if (d?.no_contactar) return { lista, error: `${d.empresa || d.nombre || correo} está marcado «No contactar» en Prospectos.` };
  if (lista.some((x) => x.correo === correo)) return { lista, error: null };
  if (lista.length >= TOPE_DESTINATARIOS) return { lista, error: `Máximo ${TOPE_DESTINATARIOS} destinatarios por envío.` };
  return { lista: [...lista, { correo, nombre: d?.nombre || null, empresa: d?.empresa || null, prospecto_id: d?.prospecto_id ?? d?.id ?? null }], error: null };
}
export const quitarDestinatario = (lista, correo) => lista.filter((x) => x.correo !== correo);
/** Texto del chip: «Persona Uno Demo · uno@empresa-demo.mx» o solo el correo. */
export const textoDestinatario = (d) => (d.nombre ? `${d.nombre} · ${d.correo}` : d.correo);

// ── Adjuntos ────────────────────────────────────────────────────────────────────────────────────────────────────
export function tamanoLegible(bytes) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}
export const totalBytes = (archivos) => archivos.reduce((s, a) => s + (Number(a?.size) || 0), 0);
const extensionDe = (nombre) => (/\.([a-z0-9]{1,5})$/i.exec(String(nombre ?? ""))?.[1] ?? "").toLowerCase();

/**
 * Suma archivos nuevos ({ name, size }) a los que ya hay: tipos permitidos, sin repetir (nombre + tamaño), máximo 10 y
 * 20 MB en total. → { archivos, rechazados: [{ nombre, motivo }] }
 */
// (15/12/2026) tope / topeBytes: la «Propuesta ADAMIA» admite menos archivos (ya lleva 3 automáticos).
export function sumarArchivos(actuales, nuevos, { tope = TOPE_ARCHIVOS, topeBytes = TOPE_BYTES } = {}) {
  const archivos = [...actuales];
  const rechazados = [];
  for (const a of nuevos) {
    const nombre = String(a?.name ?? "archivo");
    if (!EXTENSIONES.includes(extensionDe(nombre))) { rechazados.push({ nombre, motivo: "ese tipo de archivo no se puede adjuntar" }); continue; }
    if (!a.size) { rechazados.push({ nombre, motivo: "está vacío" }); continue; }
    if (archivos.some((x) => x.name === nombre && x.size === a.size)) continue;
    if (archivos.length >= tope) { rechazados.push({ nombre, motivo: `ya hay ${tope} archivos` }); continue; }
    if (totalBytes(archivos) + a.size > topeBytes) { rechazados.push({ nombre, motivo: `pasaría de 20 MB en total (${tamanoLegible(totalBytes(archivos) + a.size)})` }); continue; }
    archivos.push(a);
  }
  return { archivos, rechazados };
}
export const quitarArchivo = (archivos, i) => archivos.filter((_, j) => j !== i);

/** «1 destinatario · 2 adjuntos (2.7 MB)» */
export function resumenBarra(destinatarios, archivos) {
  const d = destinatarios.length;
  const a = archivos.length;
  const partes = [d === 1 ? "1 destinatario" : `${d} destinatarios`];
  partes.push(a ? `${a === 1 ? "1 adjunto" : `${a} adjuntos`} (${tamanoLegible(totalBytes(archivos))})` : "sin adjuntos");
  return partes.join(" · ");
}

// ── Reunión ─────────────────────────────────────────────────────────────────────────────────────────────────────
export function enlaceValido(u) {
  const s = String(u ?? "").trim();
  if (!s || /[\s<>"]/.test(s)) return false;
  try {
    const url = new URL(s);
    return url.protocol === "https:" && !url.username && !url.password && /\.[a-z]{2,}$/i.test(url.hostname);
  } catch {
    return false;
  }
}

/** Ahora en la Ciudad de México: { fecha: "AAAA-MM-DD", hora: "HH:MM" }. */
export function ahoraCdmx(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(d).map((x) => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}
/** Fecha de mañana (CDMX) para empezar el formulario. */
export function mananaCdmx(d = new Date()) {
  const { fecha } = ahoraCdmx(d);
  const [y, m, dia] = fecha.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, dia + 1)).toISOString().slice(0, 10);
}
/** Horas de 7:00 a 21:00 cada 15 minutos: [{ valor: "11:00", texto: "11:00 a.m." }] */
export const HORAS = Array.from({ length: (21 - 7) * 4 + 1 }, (_, i) => {
  const min = 7 * 60 + i * 15;
  const h = Math.floor(min / 60);
  const mm = String(min % 60).padStart(2, "0");
  return { valor: `${String(h).padStart(2, "0")}:${mm}`, texto: `${h % 12 === 0 ? 12 : h % 12}:${mm} ${h < 12 ? "a.m." : "p.m."}` };
});
export const duracionLegible = (min) => (min < 60 ? `${min} min` : min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min / 60} h`);

// ── Formulario ──────────────────────────────────────────────────────────────────────────────────────────────────
/** Estado inicial. firma: nombre de quien envía. */
export function estadoInicial({ firma = "", ahora = new Date() } = {}) {
  const t = plantilla("reunion", "demo", firma);
  return {
    modo: "reunion", tipo: "demo", asunto: t.asunto, mensaje: t.mensaje, destinatarios: [], archivos: [],
    fecha: mananaCdmx(ahora), hora: "11:00", minutos: 45, donde: "enlace", enlace: "", lugar: "", calendario: true,
  };
}

/** Errores antes de enviar: { campo: mensaje }. */
export function erroresFormulario(e, { ahora = new Date(), conDestinatarios = true } = {}) {
  const err = {};
  if (conDestinatarios && !e.destinatarios.length) err.destinatarios = "Agrega al menos un destinatario.";
  if (!String(e.asunto ?? "").trim()) err.asunto = "Escribe el asunto.";
  if (!String(e.mensaje ?? "").trim()) err.mensaje = "Escribe el mensaje.";
  if (e.modo === "reunion") {
    if (!e.fecha) err.fecha = "Elige la fecha.";
    if (!e.hora) err.hora = "Elige la hora.";
    if (e.donde === "enlace" && !enlaceValido(e.enlace)) err.enlace = e.enlace ? "El enlace debe empezar con https:// (cópialo completo de Zoom, Meet o Teams)." : "Pega el enlace de la reunión.";
    if (e.donde === "lugar" && !String(e.lugar ?? "").trim()) err.lugar = "Escribe dónde será la reunión.";
    if (e.fecha && e.hora) {
      const a = ahoraCdmx(ahora);
      if (`${e.fecha} ${e.hora}` < `${a.fecha} ${a.hora}`) err.fecha = "Esa fecha y hora ya pasaron.";
    }
  }
  if (totalBytes(e.archivos) > TOPE_BYTES) err.adjuntos = "Los adjuntos pasan de 20 MB en total.";
  return err;
}

/** El cuerpo que va al servidor (vista previa, prueba y envío). */
export function datosParaServidor(e) {
  return {
    modo: e.modo,
    tipo: e.modo === "reunion" ? e.tipo : null,
    asunto: e.asunto,
    mensaje: e.mensaje,
    reunion: e.modo === "reunion"
      ? { tipo: e.tipo, fecha: e.fecha, hora: e.hora, minutos: Number(e.minutos), enlace: e.donde === "enlace" ? e.enlace.trim() : "", lugar: e.donde === "lugar" ? e.lugar.trim() : "", calendario: Boolean(e.calendario) }
      : null,
    destinatarios: e.destinatarios.map((d) => ({ correo: d.correo, nombre: d.nombre || null, prospecto_id: d.prospecto_id || null })),
  };
}
/** Vista previa: el mismo cuerpo + los adjuntos por nombre y tamaño (los archivos no viajan). */
export const cuerpoVistaPrevia = (e) => ({ ...datosParaServidor(e), adjuntos: e.archivos.map((a) => ({ nombre: a.name, tamano: a.size })) });
/** Prueba y envío: multipart con «datos» (JSON) y los archivos. */
export function formularioEnvio(e, Formulario = globalThis.FormData) {
  const f = new Formulario();
  f.append("datos", JSON.stringify(datosParaServidor(e)));
  for (const a of e.archivos) f.append("archivos", a, a.name);
  return f;
}

// ── Enviados ────────────────────────────────────────────────────────────────────────────────────────────────────
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
/** «2026-12-18 11:00» → «18 dic 2026, 11:00 a.m.» */
export function fechaHoraCorta(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(v ?? ""));
  if (!m) return "—";
  const h = Number(m[4]);
  return `${Number(m[3])} ${MESES[Number(m[2]) - 1]} ${m[1]}, ${h % 12 === 0 ? 12 : h % 12}:${m[5]} ${h < 12 ? "a.m." : "p.m."}`;
}
export const nombreTipo = (envio) => (envio.modo === "correo" ? "Correo con documentos" : `Reunión · ${TIPOS.find((t) => t.id === envio.tipo)?.texto ?? "Otra"}`);
/** Resultado del envío: «2 de 2 enviados» / «1 de 2 enviados · 1 falló». */
export function resultadoEnvio(envio) {
  const base = `${envio.enviados} de ${envio.total_destinatarios} ${envio.total_destinatarios === 1 ? "enviado" : "enviados"}`;
  return envio.fallidos ? `${base} · ${envio.fallidos} ${envio.fallidos === 1 ? "falló" : "fallaron"}` : base;
}
export const tonoResultado = (envio) => (!envio.enviados ? "error" : envio.fallidos ? "aviso" : "exito");
