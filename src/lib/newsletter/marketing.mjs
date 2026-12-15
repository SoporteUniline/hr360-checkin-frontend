// Panel de «Gente que Suma» y de la importación de contactos (05/12/2026, docs/marketing-rh.md del backend). Puras: se
// prueban con scripts/test-gente-que-suma.mjs.
export const VISTAS = Object.freeze([
  { id: "semanal", texto: "Boletín semanal" },
  { id: "gente-que-suma", texto: "Gente que Suma (mensual)" },
  { id: "contactos", texto: "Importar contactos" },
]);
export const vistaDe = (v) => (VISTAS.some((x) => x.id === v) ? v : "semanal");

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
/** «2026-12» → «Diciembre 2026» */
export const textoMes = (mes) => { const m = /^(\d{4})-(\d{2})$/.exec(String(mes ?? "")); return m ? `${MESES[Number(m[2]) - 1].replace(/^./, (c) => c.toUpperCase())} ${m[1]}` : ""; };

/** Estado de una edición mensual → { texto, tono }. Nunca «Programado» sin aprobar: la mensual no sale sola. */
export function estadoEdicion(e) {
  if (!e) return { texto: "—", tono: "neutro" };
  if (e.estado === "borrador" && e.error) return { texto: "No se pudo preparar", tono: "peligro" };
  if (e.estado === "borrador" && !e.generado_en) return { texto: "Preparándose…", tono: "info" };
  return ({
    borrador: { texto: "Espera tu aprobación", tono: "alerta" },
    programado: { texto: "Aprobada, por enviar", tono: "info" },
    enviando: { texto: "Enviándose…", tono: "info" },
    enviado: { texto: "Enviada", tono: "exito" },
    cancelado: { texto: "Cancelada", tono: "neutro" },
  })[e.estado] ?? { texto: e.estado, tono: "neutro" };
}
export const editable = (e) => e?.estado === "borrador" && Boolean(e?.contenido) && !e?.error;
export const enCursoMensual = (e) => e?.estado === "enviando" || e?.estado === "programado" || (e?.estado === "borrador" && !e?.generado_en && !e?.error);

/** Contenido → borrador editable del panel. */
export function borradorEdicion(c = {}) {
  return {
    asunto: c.asunto ?? "", introduccion: c.introduccion ?? "",
    tendencia_titulo: c.tendencia?.titulo ?? "", tendencia_texto: c.tendencia?.texto ?? "", quitar_dato: false, quitar_tendencia: false,
    ley_quitar: [], recurso: null,
    novedad_titulo: c.novedad?.titulo ?? "", novedad_texto: c.novedad?.texto ?? "", novedad_ruta: c.novedad?.ruta ?? "",
    encuesta_pregunta: c.encuesta?.pregunta ?? "", encuesta_opciones: [...(c.encuesta?.opciones ?? []), "", "", "", ""].slice(0, 4), quitar_encuesta: false,
  };
}

/** Errores del borrador antes de guardar. → { campo: mensaje } */
export function erroresEdicion(b, { conEncuesta = true } = {}) {
  const e = {};
  if (b.asunto.trim().length < 4) e.asunto = "Escribe el asunto del correo.";
  if (!b.quitar_tendencia && b.tendencia_titulo !== undefined && b.tendencia_titulo.trim() !== "" && b.tendencia_titulo.trim().length < 4) e.tendencia_titulo = "El título es muy corto.";
  if (b.novedad_titulo.trim().length < 4) e.novedad_titulo = "Escribe el título de «Nuevo en ADAMIA».";
  if (b.novedad_texto.trim().length < 10) e.novedad_texto = "Escribe el texto de «Nuevo en ADAMIA».";
  if (!/^\/[a-z0-9/-]{0,120}$/.test(b.novedad_ruta.trim())) e.novedad_ruta = "Debe ser una página de adamia.com.mx, por ejemplo /funcionalidades/nomina.";
  if (conEncuesta && !b.quitar_encuesta && b.encuesta_pregunta.trim()) {
    const ops = b.encuesta_opciones.map((o) => o.trim()).filter(Boolean);
    if (b.encuesta_pregunta.trim().length < 8) e.encuesta_pregunta = "Escribe la pregunta.";
    if (ops.length < 2) e.encuesta_opciones = "La pregunta lleva de 2 a 4 opciones.";
    else if (new Set(ops.map((o) => o.toLowerCase())).size !== ops.length) e.encuesta_opciones = "Las opciones no se pueden repetir.";
  }
  return e;
}

/** Borrador + contenido original → cuerpo del PUT (solo lo que cambió). */
export function cambiosEdicion(b, c = {}) {
  const x = {};
  if (b.asunto.trim() !== (c.asunto ?? "")) x.asunto = b.asunto.trim();
  if (b.introduccion.trim() !== (c.introduccion ?? "")) x.introduccion = b.introduccion.trim();
  if (c.tendencia) {
    const t = {};
    if (b.quitar_tendencia) t.quitar = true;
    else {
      if (b.tendencia_titulo.trim() !== c.tendencia.titulo) t.titulo = b.tendencia_titulo.trim();
      if (b.tendencia_texto.trim() !== c.tendencia.texto) t.texto = b.tendencia_texto.trim();
      if (b.quitar_dato && c.tendencia.dato) t.quitar_dato = true;
    }
    if (Object.keys(t).length) x.tendencia = t;
  }
  if (b.ley_quitar.length) x.ley = b.ley_quitar.map((indice) => ({ indice, quitar: true }));
  if (b.recurso !== null && b.recurso !== "") x.recurso = { indice: Number(b.recurso) };
  const nov = { titulo: b.novedad_titulo.trim(), texto: b.novedad_texto.trim(), ruta: b.novedad_ruta.trim() };
  if (!c.novedad || nov.titulo !== c.novedad.titulo || nov.texto !== c.novedad.texto || nov.ruta !== c.novedad.ruta) x.novedad = nov;
  if (b.quitar_encuesta && c.encuesta) x.encuesta = { quitar: true };
  else if (!b.quitar_encuesta && b.encuesta_pregunta.trim()) {
    const ops = b.encuesta_opciones.map((o) => o.trim()).filter(Boolean);
    if (b.encuesta_pregunta.trim() !== (c.encuesta?.pregunta ?? "") || JSON.stringify(ops) !== JSON.stringify(c.encuesta?.opciones ?? [])) x.encuesta = { pregunta: b.encuesta_pregunta.trim(), opciones: ops };
  }
  return x;
}

// ── Importar contactos ────────────────────────────────────────────────────────────────────────────────────────────
export const ORIGENES = Object.freeze([
  { id: "cliente", texto: "Clientes" }, { id: "evento", texto: "Evento" }, { id: "contacto", texto: "Contacto (tarjeta, correo, WhatsApp)" }, { id: "otro", texto: "Otro" },
]);
export const ACCIONES = Object.freeze({
  nuevo: { texto: "Nuevo: se le pedirá confirmar", tono: "info" },
  confirmar: { texto: "Ya estaba, sin permiso: se le pedirá confirmar", tono: "info" },
  suscrito: { texto: "Ya recibe el newsletter", tono: "exito" },
  baja: { texto: "Se dio de baja: no se le escribirá", tono: "neutro" },
  ya_pedida: { texto: "Ya se le pidió confirmar", tono: "neutro" },
  invalido: { texto: "No se importa", tono: "peligro" },
});
export const archivoValido = (f) => Boolean(f) && /\.(csv|xlsx)$/i.test(f.name ?? "") && f.size > 0 && f.size <= 2 * 1024 * 1024;

/** Resumen de la revisión → frases para la pantalla. */
export function textoResumen(r) {
  if (!r) return [];
  const porConfirmar = r.nuevos + r.existentes;
  return [
    `${porConfirmar} ${porConfirmar === 1 ? "persona recibirá" : "personas recibirán"} UNA vez el correo para confirmar (${r.nuevos} nuevas, ${r.existentes} que ya estaban sin permiso).`,
    r.suscritos ? `${r.suscritos} ya reciben el newsletter: no se les manda nada.` : null,
    r.bajas ? `${r.bajas} se dieron de baja antes: se respeta y no se les escribe.` : null,
    r.ya_pedidas ? `${r.ya_pedidas} ya tenían una confirmación pedida: no se repite.` : null,
    r.invalidos ? `${r.invalidos} renglones no se importan (correo, origen o fecha no válidos).` : null,
    r.repetidos ? `${r.repetidos} correos repetidos en el archivo se cuentan una vez.` : null,
  ].filter(Boolean);
}
export const porConfirmar = (r) => (r ? r.nuevos + r.existentes : 0);
