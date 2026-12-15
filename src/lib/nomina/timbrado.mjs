// Apoyos de las pantallas del timbrado de nómina (CFDI 4.0 + Nómina 1.2 con Facturama). Puras: scripts/test-timbrado.mjs.
// Backend: /checador/nomina/timbrado (hr360-checkin-backend/docs/timbrado-nomina.md).

// Estado de cada recibo (EtiquetaEstado: exito, aviso, error, info, neutro).
export const ESTADO_TIMBRE = {
  sin_timbrar: { texto: "Sin timbrar", tono: "neutro" },
  pendiente: { texto: "En espera", tono: "info" },
  en_proceso: { texto: "Timbrando…", tono: "info" },
  timbrado: { texto: "Timbrado", tono: "exito" },
  error: { texto: "Con error", tono: "error" },
  cancelado: { texto: "Cancelado", tono: "neutro" },
};
export const estadoDe = (timbre) => ESTADO_TIMBRE[timbre?.estado ?? "sin_timbrar"] ?? ESTADO_TIMBRE.sin_timbrar;

// Quién completa cada faltante (el backend manda `quien` y `donde`).
export const QUIEN = {
  empresa: "Datos fiscales de la empresa",
  timbrado: "Sello digital y datos para timbrar",
  ficha: "Ficha de la persona",
  persona: "Datos fiscales de la persona",
  recibo: "La nómina",
};
const ENLACE = {
  empresa: () => "/panel/nomina/configuracion",
  timbrado: () => "/panel/nomina/timbrado",
  persona: (id) => `/panel/nomina/configuracion/personas/${id}`,
  ficha: () => "/panel/empleados",
};

/**
 * Lo que falta, agrupado para la pantalla: primero lo de la empresa y luego por persona.
 * → [{ clave, titulo, enlace, textos: [..] }]
 */
export function agruparFaltantes({ faltantes_empresa: empresa = [], recibos = [] } = {}) {
  const grupos = [];
  for (const quien of ["empresa", "timbrado"]) {
    const textos = empresa.filter((f) => f.quien === quien).map((f) => f.texto);
    if (textos.length) grupos.push({ clave: quien, titulo: QUIEN[quien], enlace: ENLACE[quien](), textos });
  }
  for (const r of recibos) {
    if (!r.faltantes?.length || ["timbrado", "cancelado"].includes(r.timbre?.estado)) continue;
    const porQuien = new Map();
    for (const f of r.faltantes) porQuien.set(f.quien, [...(porQuien.get(f.quien) ?? []), f.texto]);
    for (const [quien, textos] of porQuien) {
      grupos.push({ clave: `${r.id_recibo}-${quien}`, titulo: `${r.nombre} · ${QUIEN[quien] ?? quien}`, enlace: ENLACE[quien]?.(r.id_empleado) ?? null, textos });
    }
  }
  return grupos;
}

// Vigencia del CSD en palabras y su tono.
export function vigenciaCsd(csd) {
  if (!csd || csd.estado !== "cargado") {
    return { tono: csd?.estado === "error" ? "error" : "neutro", texto: csd?.estado === "error" ? "No se pudo cargar" : "Sin cargar", detalle: csd?.error ?? "Sube el .cer, el .key y la contraseña que te dio el SAT." };
  }
  const hasta = fechaCorta(csd.vigencia_hasta);
  if (csd.vencido) return { tono: "error", texto: "Vencido", detalle: `Venció el ${hasta}. Tramita uno nuevo en el SAT y súbelo.` };
  if (csd.por_vencer) return { tono: "aviso", texto: `Vence en ${csd.dias_para_vencer} ${csd.dias_para_vencer === 1 ? "día" : "días"}`, detalle: `Vence el ${hasta}. Renuévalo en el SAT y súbelo antes.` };
  return { tono: "exito", texto: "Vigente", detalle: `Vigente hasta el ${hasta}.` };
}

export const fechaCorta = (s) => {
  if (!s) return "—";
  const [a, m, d] = String(s).slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
};
export const fechaHora = (s) => (s ? `${fechaCorta(s)} ${String(s).slice(11, 16)}` : "—");

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const mesTexto = (m) => {
  const [a, n] = String(m ?? "").split("-").map(Number);
  return a && n ? `${MESES[n - 1]} de ${a}` : "—";
};
export const dinero = (v) => Number(v || 0).toLocaleString("es-MX", { style: "currency", currency: "MXN" });

// Avance del lote en una frase («3 de 4 timbrados · 1 con error»).
export function avance(resumen) {
  if (!resumen?.total) return "No hay recibos en esta nómina.";
  const partes = [`${resumen.timbrados} de ${resumen.total} timbrados`];
  if (resumen.pendientes) partes.push(`${resumen.pendientes} en proceso`);
  if (resumen.errores) partes.push(`${resumen.errores} con error`);
  if (resumen.cancelados) partes.push(`${resumen.cancelados} cancelados`);
  return partes.join(" · ");
}

// Archivos del CSD: el .cer y el .key por extensión y tamaño (el backend vuelve a revisar todo).
export function revisarArchivosCsd({ cer, key, password }) {
  const errores = {};
  if (!cer) errores.cer = "Elige el archivo .cer del sello digital.";
  else if (!/\.cer$/i.test(cer.name ?? "")) errores.cer = "El certificado termina en .cer.";
  else if (cer.size > 64 * 1024) errores.cer = "El .cer pesa demasiado: ¿es el del SAT?";
  if (!key) errores.key = "Elige el archivo .key de la llave privada.";
  else if (!/\.key$/i.test(key.name ?? "")) errores.key = "La llave privada termina en .key.";
  else if (key.size > 64 * 1024) errores.key = "El .key pesa demasiado: ¿es el del SAT?";
  if (!password) errores.password = "Escribe la contraseña de la llave privada.";
  return errores;
}

// Motivos del SAT y qué pide cada uno.
export const MOTIVOS = [
  { clave: "02", texto: "02 · Comprobante emitido con errores sin relación", ayuda: "El más común: el recibo tenía un error y no se va a sustituir." },
  { clave: "01", texto: "01 · Comprobante emitido con errores con relación", ayuda: "Se timbra uno nuevo que lo sustituye y este se cancela con su folio fiscal." },
  { clave: "03", texto: "03 · No se llevó a cabo la operación", ayuda: "El pago no se hizo." },
  { clave: "04", texto: "04 · Operación nominativa relacionada en una factura global", ayuda: "Casi nunca aplica en nómina." },
];

// Acciones de un recibo según su estado (el backend vuelve a validar).
export function accionesTimbre(timbre) {
  const e = timbre?.estado;
  return {
    descargar: e === "timbrado" || e === "cancelado",
    reenviar: e === "timbrado" && Boolean(timbre?.tiene_xml),
    cancelar: e === "timbrado",
    acuse: e === "cancelado" && Boolean(timbre?.tiene_acuse),
    volverATimbrar: e === "cancelado",
  };
}

// «Mis recibos»: el timbre vigente de cada recibo (el de versión más alta que no esté cancelado; si todos lo están, el último).
export function timbrePorRecibo(timbres = []) {
  const mapa = new Map();
  for (const t of timbres) {
    const previo = mapa.get(t.id_recibo);
    if (!previo || (previo.estado === "cancelado" && t.estado !== "cancelado") || (previo.estado === t.estado && t.id > previo.id)) mapa.set(t.id_recibo, t);
  }
  return mapa;
}

export const uuidCorto = (u) => (u ? `${String(u).slice(0, 8)}…${String(u).slice(-4)}` : "—");
