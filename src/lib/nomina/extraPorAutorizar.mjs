// (04/12/2026) «Horas extra por autorizar» en la ficha de una nómina (backend: `extra_por_autorizar` del detalle,
// nominaDatos.extraPorAutorizar: el mismo cálculo con el que se paga, la regla diaria de Asistencias). Las horas extra solo
// se pagan autorizadas; este aviso dice cuántas faltan por decidir en el periodo y lleva a Asistencias a autorizarlas.
// Reglas puras, sin React, para probarlas en node (scripts/test-nomina-extra.mjs). Quién cobra qué NO se decide aquí.

/** 135 → «2 h 15 min», 120 → «2 h», 45 → «45 min». */
export function duracion(min) {
  const m = Math.max(0, Math.round(Number(min) || 0));
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h && r ? `${h} h ${r} min` : h ? `${h} h` : `${r} min`;
}

/** ¿Se muestra? Solo con minutos por autorizar y en borrador o por autorizar (autorizada o cancelada ya no se recalcula). */
export function mostrarExtra(extra, estado) {
  return ["borrador", "por_autorizar"].includes(estado) && Number(extra?.minutos) > 0 && (extra?.personas ?? []).length > 0;
}

/** «Hay 3 h 30 min de horas extra por autorizar (2 personas) en este periodo. No se pagan hasta que las autorices.» */
export function tituloExtra(extra) {
  const n = (extra?.personas ?? []).length;
  return `Hay ${duracion(extra?.minutos)} de horas extra por autorizar (${n} ${n === 1 ? "persona" : "personas"}) en este periodo. No se pagan hasta que las autorices.`;
}

/** Qué hacer después de autorizarlas, según el estado de la nómina. */
export function pasoExtra(estado) {
  if (estado === "borrador") return "Después de autorizarlas en Asistencias, usa «Recalcular» para que entren a la nómina.";
  if (estado === "por_autorizar") return "Para pagarlas en esta nómina, regrésala a borrador (menú ⋯), autorízalas en Asistencias y usa «Recalcular».";
  return "";
}

/** «1 día» / «3 días». */
export const diasTexto = (n) => (Number(n) === 1 ? "1 día" : `${Number(n) || 0} días`);

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
/**
 * Asistencias con las fechas del periodo (?desde=&hasta=, lo que ya entiende la página; ahí la columna «Horas extra» y el
 * resumen «· N por autorizar» filtran lo pendiente). Con una persona, además ?empleado= (su nombre, el buscador).
 */
export function enlaceRevisar(periodo, persona = null) {
  const q = new URLSearchParams();
  const inicio = String(periodo?.fecha_inicio ?? "").slice(0, 10);
  const fin = String(periodo?.fecha_fin ?? "").slice(0, 10);
  if (FECHA.test(inicio) && FECHA.test(fin)) {
    q.set("desde", inicio);
    q.set("hasta", fin);
  }
  if (persona?.nombre) q.set("empleado", persona.nombre);
  const s = q.toString();
  return s ? `/panel/registro-asistencia?${s}` : "/panel/registro-asistencia";
}
