// Ventas (CRM interno de ADAMIA) y partners: reglas puras de pantalla (docs/ventas-partners.md).
// Se prueban sin navegador con scripts/test-ventas.mjs. Las reglas de datos están en el backend (modules/ventas).

export const ETAPAS = [
  { clave: "nuevo", nombre: "Nuevo", tono: "neutro" },
  { clave: "contactado", nombre: "Contactado", tono: "info" },
  { clave: "diagnostico", nombre: "Diagnóstico agendado", tono: "info" },
  { clave: "demo", nombre: "Demo", tono: "info" },
  { clave: "propuesta", nombre: "Propuesta", tono: "aviso" },
  { clave: "ganado", nombre: "Ganado", tono: "exito" },
  { clave: "perdido", nombre: "Perdido", tono: "error" },
];
export const NOMBRE_ETAPA = Object.fromEntries(ETAPAS.map((e) => [e.clave, e.nombre]));
export const TONO_ETAPA = Object.fromEntries(ETAPAS.map((e) => [e.clave, e.tono]));

export const CANALES = [
  { clave: "google_ads", nombre: "Google Ads" },
  { clave: "partner", nombre: "Partner" },
  { clave: "referido_cliente", nombre: "Referido de cliente" },
  { clave: "blog", nombre: "Blog / ebook" },
  { clave: "video_redes", nombre: "Video / redes" },
  { clave: "whatsapp", nombre: "WhatsApp" },
  { clave: "formulario_web", nombre: "Formulario web" },
  { clave: "recurso", nombre: "Recurso" },
  { clave: "otro", nombre: "Otro" },
];
export const NOMBRE_CANAL = Object.fromEntries(CANALES.map((c) => [c.clave, c.nombre]));

export const RANGOS = [
  { clave: "1-25", nombre: "1 a 25" },
  { clave: "26-50", nombre: "26 a 50" },
  { clave: "51-100", nombre: "51 a 100" },
  { clave: "100+", nombre: "Más de 100" },
];
export const NOMBRE_RANGO = Object.fromEntries(RANGOS.map((r) => [r.clave, r.nombre]));

export const TIPOS_PARTNER = [
  { clave: "contador", nombre: "Contador" },
  { clave: "consultor", nombre: "Consultor" },
  { clave: "cliente", nombre: "Cliente que recomienda" },
];

// Versión del texto «Me dio sus datos para que lo contacte» (igual que el backend: CONTACTO_MANUAL.version).
export const CONTACTO_MANUAL = {
  version: "2026-12-05",
  texto: "Me dio sus datos para que lo contacte (llamada, WhatsApp, evento)",
};

// ── Lista ────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Valor del filtro «Origen»: canal:<clave> (origen de venta) o el formulario (popup:<id> | contacto). */
// (05/12/2026) noContactar ("1" | "0") ya lo filtra el backend (no_contactar). etiqueta: el backend todavía no la filtra
// (la lista la filtra en el navegador sobre la página de 500); se manda para cuando lo haga.
export function consultaVentas({ buscar = "", etapa = "", origen = "", noticias = "", vista = "", partner = "", noContactar = "", etiqueta = "", pagina = 1, porPagina = 0 } = {}) {
  const q = new URLSearchParams();
  if (String(buscar).trim()) q.set("buscar", String(buscar).trim().slice(0, 100));
  if (etapa) q.set("etapa", etapa);
  if (noticias === "1" || noticias === "0") q.set("noticias", noticias);
  if (origen.startsWith("canal:")) q.set("canal", origen.slice(6));
  else if (origen) q.set("origen", origen);
  if (partner) q.set("partner", String(partner));
  if (vista) q.set("vista", vista);
  if (noContactar === "1" || noContactar === "0") q.set("no_contactar", noContactar);
  if (String(etiqueta).trim()) q.set("etiqueta", String(etiqueta).trim().slice(0, 60));
  if (porPagina) q.set("por_pagina", String(porPagina));
  if (pagina > 1) q.set("pagina", String(pagina));
  const t = q.toString();
  return t ? `?${t}` : "";
}

/** ¿Llegó en los últimos `dias` días? (KPI «Nuevos de la semana»: creado_en >= ahora − 7 días, como el backend). */
export function llegoHaceMenos(creado, ahora, dias = 7) {
  const c = partesFecha(creado);
  const a = partesFecha(ahora);
  if (!c || !a) return false;
  const ms = (m) => Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0));
  return ms(a) - ms(c) <= dias * 86400000;
}

/** Etiquetas de los prospectos, de la más usada a la menos: [{ etiqueta, n }]. */
export function etiquetasDe(prospectos = []) {
  const n = new Map();
  for (const p of prospectos) for (const e of new Set((p?.etiquetas ?? []).map((x) => String(x).trim()).filter(Boolean))) n.set(e, (n.get(e) ?? 0) + 1);
  return [...n].map(([etiqueta, total]) => ({ etiqueta, n: total })).sort((a, b) => b.n - a.n || a.etiqueta.localeCompare(b.etiqueta, "es"));
}

/** Texto del origen de un prospecto: «Partner · Laura Méndez», «WhatsApp», «Pop-up: Buen Fin»… */
export function textoOrigenVenta(p) {
  if (p?.canal === "partner") return p.partner_nombre ? `Partner · ${p.partner_nombre}` : "Partner";
  // «Otro» con un origen propio (captura manual, importación, investigación web…): se muestra ese origen.
  if (p?.canal === "otro" && p.origen_titulo && !["popup", "contacto"].includes(p.origen_tipo)) return p.origen_titulo;
  if (p?.canal && p.canal !== "formulario_web") return NOMBRE_CANAL[p.canal] ?? "Otro";
  if (p?.origen_tipo === "contacto") return "Página de contacto";
  if (p?.origen_tipo === "popup") return `Pop-up: ${p.origen_titulo || `#${p.origen_id ?? "?"}`}`;
  return NOMBRE_CANAL[p?.canal] ?? "Formulario web";
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const partesFecha = (v) => /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(String(v ?? ""));
/** "2026-12-06 10:00:00" respecto de ahora ("2026-12-05 …") → «Mañana 10:00», «Hoy 16:30», «Ayer», «12 dic». */
export function fechaRelativa(v, ahora) {
  const m = partesFecha(v);
  const a = partesFecha(ahora);
  if (!m) return "";
  const dia = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const hoy = a ? Date.UTC(+a[1], +a[2] - 1, +a[3]) : dia;
  const dif = Math.round((dia - hoy) / 86400000);
  const hora = m[4] ? ` ${m[4]}:${m[5]}` : "";
  if (dif === 0) return `Hoy${hora}`;
  if (dif === 1) return `Mañana${hora}`;
  if (dif === -1) return `Ayer${hora}`;
  return `${Number(m[3])} ${MESES[Number(m[2]) - 1]}${m[1] !== a?.[1] ? ` ${m[1]}` : ""}${hora}`;
}
export const vencida = (v, ahora) => Boolean(v && ahora && String(v).replace("T", " ").slice(0, 19) < String(ahora).slice(0, 19));

/** Siguiente acción de la lista: { texto, vencida } («Llamar · venció ayer», «Mañana 10:00 · diagnóstico»). */
export function siguienteAccion(p, ahora) {
  if (p?.etapa === "ganado" || p?.etapa === "perdido") return { texto: "—", vencida: false };
  const fecha = p?.siguiente_fecha || null;
  const tarea = p?.proxima_tarea || null;
  const cual = fecha && (!tarea || fecha <= tarea) ? fecha : tarea;
  const accion = cual === fecha ? p?.siguiente_accion : "Seguimiento";
  if (!cual) return { texto: p?.siguiente_accion || "Sin siguiente acción", vencida: false };
  const venc = vencida(cual, ahora);
  const cuando = fechaRelativa(cual, ahora);
  return { texto: venc ? `${accion || "Seguimiento"} · venció ${cuando.replace(/^Ayer/, "ayer").replace(/^Hoy/, "hoy")}` : `${cuando}${accion ? ` · ${accion}` : ""}`, vencida: venc };
}

// ── Alta ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const CORREO = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
/** Teléfono escrito a mano → +52… (10 dígitos = México) | null (vacío) | undefined (no válido). Igual que el backend. */
export function celularVenta(v) {
  const t = String(v ?? "").trim();
  if (!t) return null;
  const d = t.replace(/\D/g, "");
  let c;
  if (t.startsWith("+")) c = `+${d}`;
  else if (t.startsWith("00")) c = `+${d.slice(2)}`;
  else if (d.length === 10) c = `+52${d}`;
  else if (d.length === 12 && d.startsWith("52")) c = `+${d}`;
  else c = `+${d}`;
  return /^\+[1-9]\d{7,14}$/.test(c) ? c : undefined;
}
export const correoVenta = (v) => {
  const t = String(v ?? "").trim().toLowerCase();
  if (!t) return null;
  return CORREO.test(t) ? t : undefined;
};

/** Errores del formulario de alta (solo empresa y un medio de contacto son obligatorios). → { campo: mensaje } */
export function erroresAlta(f) {
  const e = {};
  if (String(f.empresa ?? "").trim().length < 2) e.empresa = "Escribe el nombre de la empresa.";
  const cel = celularVenta(f.whatsapp);
  const cor = correoVenta(f.correo);
  if (cel === undefined) e.whatsapp = "Escribe 10 dígitos o el número con lada (+52…).";
  if (cor === undefined) e.correo = "Revisa el correo (ejemplo: nombre@empresa.com).";
  if (!cel && !cor && cel !== undefined && cor !== undefined) e.whatsapp = "Escribe un WhatsApp o un correo para poder contactarlo.";
  if (f.canal === "partner" && !f.partner_id) e.partner_id = "Elige el partner que lo refirió.";
  if (f.acepta_noticias && !cor) e.correo = "Para mandarle noticias hace falta su correo.";
  if (f.etapa === "perdido" && String(f.motivo_perdido ?? "").trim().length < 3) e.motivo_perdido = "Escribe por qué se perdió.";
  return e;
}

/** Formulario → cuerpo de POST /checador/ventas/prospectos. */
export function cuerpoAlta(f, { noticiasVersion }) {
  const fecha = f.siguiente_fecha ? String(f.siguiente_fecha).replace("T", " ") : null;
  return {
    empresa: String(f.empresa ?? "").trim(),
    contacto: f.contacto || null,
    puesto: f.puesto || null,
    whatsapp: f.whatsapp || null,
    correo: f.correo || null,
    empleados_rango: f.empleados_rango || null,
    ubicacion: f.ubicacion || null,
    giro: f.giro || null,
    canal: f.canal || "otro",
    partner_id: f.partner_id ? Number(f.partner_id) : null,
    utm_source: f.utm_source || null,
    utm_medium: f.utm_medium || null,
    utm_campaign: f.utm_campaign || null,
    monto_estimado: f.monto_estimado === "" || f.monto_estimado == null ? null : f.monto_estimado,
    etapa: f.etapa || "nuevo",
    motivo_perdido: f.motivo_perdido || null,
    siguiente_accion: f.siguiente_accion || null,
    siguiente_fecha: fecha,
    responsable: f.responsable || null,
    notas: f.notas || null,
    etiquetas: String(f.etiquetas ?? "").split(",").map((x) => x.trim()).filter(Boolean),
    consentimiento_contacto: f.consentimiento_contacto === true,
    acepta_noticias: f.acepta_noticias === true,
    ...(f.acepta_noticias ? { noticias_version: noticiasVersion } : {}),
  };
}

// ── Tablero: qué pide cada cambio de etapa ───────────────────────────────────────────────────────────────────────
/** → null (se mueve directo) | "motivo" (Perdido) | "monto" (Ganado con partner de porcentaje sin mensualidad) */
export function pideAlMover(p, nueva, partners = []) {
  if (nueva === "perdido") return "motivo";
  if (nueva === "ganado") {
    const pa = partners.find((x) => x.id === p?.partner_id);
    if (p?.partner_id && (!pa || pa.comision_tipo === undefined || pa.comision_tipo === "porcentaje") && !(Number(p.monto_mensual ?? p.monto_estimado) > 0)) return "monto";
  }
  return null;
}
/** Agrupa por etapa para el tablero (en el orden de ETAPAS). */
export function columnasTablero(prospectos = []) {
  const c = Object.fromEntries(ETAPAS.map((e) => [e.clave, []]));
  for (const p of prospectos) (c[p.etapa] ?? c.nuevo).push(p);
  return c;
}

// ── Importar ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** CSV (coma o punto y coma, comillas dobles) → filas de objetos con los encabezados de la primera línea. */
export function leerCsv(texto) {
  const t = String(texto ?? "").replace(/^﻿/, "");
  const primera = t.split(/\r?\n/, 1)[0] ?? "";
  const sep = (primera.match(/;/g)?.length ?? 0) > (primera.match(/,/g)?.length ?? 0) ? ";" : ",";
  const filas = [];
  let fila = [];
  let celda = "";
  let comillas = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (comillas) {
      if (ch === '"' && t[i + 1] === '"') { celda += '"'; i++; } else if (ch === '"') comillas = false; else celda += ch;
    } else if (ch === '"') comillas = true;
    else if (ch === sep) { fila.push(celda); celda = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      fila.push(celda); filas.push(fila); fila = []; celda = "";
    } else celda += ch;
  }
  if (celda !== "" || fila.length) { fila.push(celda); filas.push(fila); }
  const [enc = [], ...resto] = filas.filter((f) => f.some((c) => String(c).trim() !== ""));
  return resto.map((f) => Object.fromEntries(enc.map((h, i) => [String(h).trim(), String(f[i] ?? "").trim()])));
}

// ── Partners ─────────────────────────────────────────────────────────────────────────────────────────────────────
export function slugDe(texto) {
  return String(texto ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ñ/g, "n")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/g, "");
}
export const dinero = (n) => `$${Number(n ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** Lo que se le debe a un partner: «$727.50» o, si su comisión es en meses gratis, «1 mes». */
export const textoPorPagar = (p = {}) => (p.comision_tipo === "meses_gratis" ? `${p.meses_gratis_por_dar ?? 0} ${p.meses_gratis_por_dar === 1 ? "mes" : "meses"}` : dinero(p.por_pagar));
export function textoComision(p = {}) {
  if (p.comision_tipo === "pago_unico") return `Pago único ${dinero(p.comision_monto)}`;
  if (p.comision_tipo === "meses_gratis") { const m = Number(p.comision_meses) || 1; return `${m} ${m === 1 ? "mes" : "meses"} gratis por cliente`; }
  const m = Number(p.comision_meses) || 1;
  return `${Number(p.comision_porcentaje ?? 0)} % mensual × ${m} ${m === 1 ? "mes" : "meses"}`;
}
/** Errores del formulario de partner. */
export function erroresPartner(f) {
  const e = {};
  if (String(f.nombre ?? "").trim().length < 2) e.nombre = "Escribe el nombre del partner.";
  if (f.whatsapp && celularVenta(f.whatsapp) === undefined) e.whatsapp = "WhatsApp no válido.";
  if (f.correo && correoVenta(f.correo) === undefined) e.correo = "Correo no válido.";
  if (f.acceso_panel && !correoVenta(f.correo)) e.correo = "Para entrar a su panel necesita correo.";
  if (f.slug && !/^[a-z0-9](?:[a-z0-9-]{1,78}[a-z0-9])$/.test(f.slug)) e.slug = "Solo minúsculas, números y guiones (3 a 80).";
  if (f.comision_tipo === "porcentaje") {
    if (!(Number(f.comision_porcentaje) > 0 && Number(f.comision_porcentaje) <= 100)) e.comision_porcentaje = "De 1 a 100.";
    if (!(Number.isInteger(Number(f.comision_meses)) && Number(f.comision_meses) >= 1 && Number(f.comision_meses) <= 60)) e.comision_meses = "De 1 a 60 meses.";
  } else if (f.comision_tipo === "pago_unico") {
    if (!(Number(f.comision_monto) > 0)) e.comision_monto = "Escribe el monto.";
  } else if (!(Number.isInteger(Number(f.comision_meses)) && Number(f.comision_meses) >= 1 && Number(f.comision_meses) <= 24)) e.comision_meses = "De 1 a 24 meses.";
  return e;
}
export const iniciales = (n) => String(n ?? "").replace(/^(c\.?\s?p\.?|lic\.?|ing\.?|dr\.?|dra\.?)\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase() || "P";
/** «+523344445566» → «33 4444 5566» (México) para mostrar. */
export function telefonoLegible(v) {
  const m = /^\+52(\d{2})(\d{4})(\d{4})$/.exec(String(v ?? ""));
  return m ? `${m[1]} ${m[2]} ${m[3]}` : String(v ?? "");
}
/** Enlace de WhatsApp con un saludo (sin datos de nadie más). */
export const enlaceWhatsapp = (numero, texto) => `https://wa.me/${String(numero ?? "").replace(/\D/g, "")}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;

// ── Atribución al partner (cookie propia, funcional, 90 días, solo el slug) ─────────────────────────────────────────
export const COOKIE_PARTNER = "adamia_partner";
export const DIAS_ATRIBUCION = 90;
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/;
export const slugValido = (s) => SLUG.test(String(s ?? ""));
/** Lee el slug de document.cookie (o null). */
export function partnerDeCookie(cookies = "") {
  const m = new RegExp(`(?:^|;\\s*)${COOKIE_PARTNER}=([^;]+)`).exec(String(cookies));
  const v = m ? decodeURIComponent(m[1]) : null;
  return slugValido(v) ? v : null;
}
/** Texto de la cookie a guardar, o null si ya había un partner (gana el primero). */
export function cookiePartner(slug, cookiesActuales = "", { seguro = true } = {}) {
  if (!slugValido(slug) || partnerDeCookie(cookiesActuales)) return null;
  return `${COOKIE_PARTNER}=${encodeURIComponent(slug)}; Max-Age=${DIAS_ATRIBUCION * 86400}; Path=/; SameSite=Lax${seguro ? "; Secure" : ""}`;
}
/** UTM de la dirección actual (solo utm_source/medium/campaign, con tope). */
export function utmDe(search = "") {
  const q = new URLSearchParams(search);
  const v = (k, max) => (q.get(k) ? q.get(k).trim().slice(0, max) : null);
  const utm = { source: v("utm_source", 100), medium: v("utm_medium", 100), campaign: v("utm_campaign", 150) };
  return utm.source || utm.medium || utm.campaign ? utm : null;
}

/** Cuerpo del formulario de la página del partner → POST /checador/prospectos/publico. */
export function cuerpoPartner({ nombre, empresa, whatsapp, correo, empleados, noticias, slug, avisoVersion, noticiasVersion, utm, sitioWeb }) {
  const cel = celularVenta(whatsapp);
  const cor = correoVenta(correo);
  const quiere = noticias === true && Boolean(cor);
  return {
    nombre: String(nombre ?? "").trim(),
    celular: cel || null,
    correo: cor || null,
    empresa: String(empresa ?? "").trim() || null,
    empleados: empleados || null,
    origen: { tipo: "partner" },
    partner: slug,
    aviso_version: avisoVersion,
    acepta_noticias: quiere,
    ...(quiere ? { noticias_version: noticiasVersion } : {}),
    ...(utm ? { utm } : {}),
    ...(sitioWeb ? { sitio_web: sitioWeb } : {}),
  };
}
export function erroresPartnerPublico(f) {
  const e = {};
  if (String(f.nombre ?? "").trim().length < 2) e.nombre = "Escribe tu nombre.";
  if (String(f.empresa ?? "").trim().length < 2) e.empresa = "Escribe el nombre de tu empresa.";
  const cel = celularVenta(f.whatsapp);
  const cor = correoVenta(f.correo);
  if (!cel) e.whatsapp = cel === undefined ? "Escribe tu WhatsApp a 10 dígitos." : "Escribe tu WhatsApp para contactarte.";
  if (cor === undefined) e.correo = "Revisa tu correo (ejemplo: nombre@empresa.com).";
  if (f.noticias && !cor) e.correo = "Para recibir noticias escribe tu correo.";
  if (!f.aviso) e.aviso = "Para continuar, acepta el Aviso de privacidad.";
  return e;
}

// ── Panel del partner ─────────────────────────────────────────────────────────────────────────────────────────────
export const SESION_PARTNER = "adamia_partner_sesion";
export const enlaceAccesoValido = (t) => /^[A-Za-z0-9_-]{43}$/.test(String(t ?? ""));
export const TONO_ETAPA_PARTNER = { ganado: "exito", propuesta: "aviso", perdido: "neutro" };
