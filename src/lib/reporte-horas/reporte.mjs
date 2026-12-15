// Reglas de presentación del Reporte de horas (29/11/2026, rediseño ADAMIA aprobado por el dueño, mockup
// «ReporteHoras»). Solo PRESENTAN lo que manda el servidor (GET /checador/reportes/horas-ley, cálculo de la LFT en
// el backend: services/reporteLey.js); aquí no se recalcula nada de la ley. Pruebas: scripts/test-reporte-horas.mjs.
import { formatearMinutos } from "../asistencia/jornada.mjs";
import { nombreArchivoPdf } from "../nombreArchivo.mjs";
import { normalizar } from "../formulario/listaConBuscador.mjs";

// ── Movido tal cual de page.jsx (lo usan la pantalla, el Excel y el PDF) ──────────────────────────────────────────

/** Date → «AAAA-MM-DD» (UTC). */
export function fmtDate(d) {
  const dd = new Date(d);
  const y = dd.getUTCFullYear();
  const m = String(dd.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dd.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** «2027-01-18» → «18/01/2027». */
export function humanDate(isoDate) {
  const d = new Date(isoDate + "T00:00:00Z");
  return d.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Nombre de los archivos del reporte (PDF y Excel): documento, número de
// empleado (si es uno solo) y periodo; nunca el nombre del empleado.
export function nombreArchivoReporte(reportes, fechaInicio, fechaFin, extension) {
  const unico = reportes.length === 1 ? reportes[0]?.empleado : null;
  return nombreArchivoPdf({
    documento: "Reporte horas",
    empleado: unico,
    periodo: { inicio: fechaInicio, fin: fechaFin },
    extension,
  });
}

/**
 * Primera entrada, última salida y horas del día cuando hubo varias checadas (misma consolidación que el Excel y el
 * PDF, que la conservan dentro de su propio código para no tocar la exportación).
 */
export function consolidarDia(d) {
  let primeraEntrada = d.entrada;
  let ultimaSalida = d.salida;
  let totalHorasTrabajadas = d.horasHM;
  if (Array.isArray(d.movimientos) && d.movimientos.length > 0) {
    const entradas = d.movimientos.map((m) => m.entrada).filter(Boolean).map((e) => new Date(e)).sort((a, b) => a - b);
    if (entradas.length > 0) primeraEntrada = entradas[0].toISOString();
    const salidas = d.movimientos.map((m) => m.salida).filter(Boolean).map((s) => new Date(s)).sort((a, b) => b - a);
    if (salidas.length > 0) ultimaSalida = salidas[0].toISOString();
    const totalMinutos = d.movimientos.reduce((acc, m) => {
      if (!m.horasHM) return acc;
      const [horas, minutos] = m.horasHM.split(":").map(Number);
      return acc + horas * 60 + minutos;
    }, 0);
    totalHorasTrabajadas = `${Math.floor(totalMinutos / 60)}:${String(totalMinutos % 60).padStart(2, "0")}`;
  }
  return { primeraEntrada, ultimaSalida, totalHorasTrabajadas };
}

// ── Textos del encabezado y de los filtros ──────────────────────────────────────────────────────────────────────

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const partes = (iso) => {
  const m = String(iso ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? { a: Number(m[1]), m: Number(m[2]) - 1, d: Number(m[3]) } : null;
};

/** «Del 18 al 24 de enero de 2027» · «Del 28 de enero al 3 de febrero de 2027» · «El 18 de enero de 2027». */
export function textoRango(inicio, fin) {
  const a = partes(inicio);
  const b = partes(fin);
  if (!a || !b) return "";
  if (inicio === fin) return `El ${a.d} de ${MESES[a.m]} de ${a.a}`;
  if (a.a !== b.a) return `Del ${a.d} de ${MESES[a.m]} de ${a.a} al ${b.d} de ${MESES[b.m]} de ${b.a}`;
  if (a.m !== b.m) return `Del ${a.d} de ${MESES[a.m]} al ${b.d} de ${MESES[b.m]} de ${b.a}`;
  return `Del ${a.d} al ${b.d} de ${MESES[a.m]} de ${a.a}`;
}

/** Corto, para el filtro de fechas: «18 – 24 ene 2027» · «28 ene – 3 feb 2027» · «28 dic 2026 – 3 ene 2027». */
export function rangoCorto(inicio, fin) {
  const a = partes(inicio);
  const b = partes(fin);
  if (!a || !b) return "";
  const mes = (x) => MESES[x.m].slice(0, 3);
  if (inicio === fin) return `${a.d} ${mes(a)} ${a.a}`;
  if (a.a !== b.a) return `${a.d} ${mes(a)} ${a.a} – ${b.d} ${mes(b)} ${b.a}`;
  if (a.m !== b.m) return `${a.d} ${mes(a)} – ${b.d} ${mes(b)} ${b.a}`;
  return `${a.d} – ${b.d} ${mes(a)} ${a.a}`;
}

/** «1 persona» / «2 personas». */
export const textoPersonas = (n) => `${n} ${n === 1 ? "persona" : "personas"}`;

/** Debajo del título: «Del 18 al 24 de enero de 2027 · 2 personas · Todas las unidades». */
export function textoAlcance({ fechaInicio, fechaFin, personas = null, unidad = "" }) {
  return [textoRango(fechaInicio, fechaFin), personas == null ? null : textoPersonas(personas), unidad || "Todas las unidades"]
    .filter(Boolean)
    .join(" · ");
}

/** Lo que dice el filtro «Personas»: «Todas (12)», el nombre si es una, «3 personas» si son varias. */
export function textoSeleccionPersonas(ids, empleados, totalFiltro) {
  if (!ids.length) return `Todas (${totalFiltro})`;
  if (ids.length === 1) return empleados.find((e) => String(e.id_empleado) === String(ids[0]))?.nombre_empleado ?? "1 persona";
  return textoPersonas(ids.length);
}

// ── Números: tarjetas, resumen por persona y total ──────────────────────────────────────────────────────────────

/** Minutos para una celda: 0 → «0», 3180 → «53 h», 90 → «1 h 30 min». */
export const horasCelda = (min) => (Number(min) ? formatearMinutos(Number(min)) : "0");

const num = (v) => Number(v) || 0;

/** Un renglón del «Resumen por persona». `conLey` false: el servidor no mandó el cálculo de la ley (se ven guiones). */
export function filaPersona(r, i = 0) {
  const ley = r?.ley ?? null;
  const comida = r?.resumen?.comida ?? {};
  const e = r?.empleado ?? {};
  return {
    id: String(e.id_empleado ?? `fila-${i}`),
    idEmpleado: e.id_empleado ?? null,
    nombre: e.nombre_empleado ?? "",
    detalle: [e.puesto, e.departamento].filter(Boolean).join(" · "),
    conLey: Boolean(ley),
    trabajado: num(ley?.trabajado),
    programado: num(ley?.programado),
    diferencia: num(ley?.trabajado) - num(ley?.programado),
    dobles: num(ley?.dobles),
    triples: num(ley?.triples),
    porAutorizar: num(ley?.porAutorizar),
    comidaDeMas: num(comida.minutos_excedidos),
    diasComidaDeMas: num(comida.veces_excedio),
    alertas: Array.isArray(ley?.alertas) ? ley.alertas : [],
    diasSinHistorial: num(ley?.dias_sin_historial),
  };
}

/** Totales de las tarjetas y del renglón TOTAL (suma de lo que mandó el servidor por persona). */
export function totalesReporte(reportes = []) {
  const filas = reportes.map(filaPersona);
  const suma = (k) => filas.reduce((t, f) => t + f[k], 0);
  const semanas = reportes.flatMap((r) => r?.ley?.semanas ?? []);
  return {
    personas: filas.length,
    conLey: filas.filter((f) => f.conLey).length,
    trabajado: suma("trabajado"),
    programado: suma("programado"),
    diferencia: suma("diferencia"),
    dobles: suma("dobles"),
    triples: suma("triples"),
    porAutorizar: suma("porAutorizar"),
    comidaDeMas: suma("comidaDeMas"),
    diasComidaDeMas: suma("diasComidaDeMas"),
    conAlertas: filas.filter((f) => f.alertas.length).length,
    conSinHistorial: filas.filter((f) => f.diasSinHistorial > 0).length,
    // Regla aplicable: la de la última semana del periodo (horas ordinarias y tope de extra al doble).
    topeDoble: semanas.at(-1)?.topeDoble ?? null,
  };
}

/** Filtros rápidos del resumen. */
export const FILTROS_RAPIDOS = [
  { clave: "todas", texto: "Todas" },
  { clave: "alertas", texto: "Con alertas" },
  { clave: "autorizar", texto: "Por autorizar" },
];

/** Las filas que se ven con el filtro rápido y lo escrito en el buscador (sin acentos ni mayúsculas, por palabras). */
export function filtrarFilas(filas = [], { rapido = "todas", texto = "" } = {}) {
  const palabras = normalizar(texto).split(" ").filter(Boolean);
  return filas.filter((f) => {
    if (rapido === "alertas" && !f.alertas.length) return false;
    if (rapido === "autorizar" && !f.porAutorizar) return false;
    if (!palabras.length) return true;
    const t = normalizar(`${f.nombre} ${f.detalle}`);
    return palabras.every((p) => t.includes(p));
  });
}

/** Cuántas personas hay en cada filtro rápido. */
export const conteoFiltros = (filas = []) => Object.fromEntries(FILTROS_RAPIDOS.map((f) => [f.clave, filtrarFilas(filas, { rapido: f.clave }).length]));

// ── Día por día ─────────────────────────────────────────────────────────────────────────────────────────────────

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
/** «2027-01-18» → «Lun 18 ene». */
export function diaCorto(iso) {
  const p = partes(iso);
  if (!p) return String(iso ?? "");
  const dow = new Date(Date.UTC(p.a, p.m, p.d)).getUTCDay();
  return `${DIAS[dow]} ${p.d} ${MESES[p.m].slice(0, 3)}`;
}

/** Estado del día → texto y tono de la etiqueta («cerrado» se ve «Completo», como en el PDF). */
export function estadoDia(estado) {
  const v = String(estado ?? "").trim();
  const k = v.toLowerCase();
  const texto = k === "cerrado" ? "Completo" : v || "—";
  const tono = /present|complet|cerrado/.test(k) ? "exito"
    : /ausen|falta/.test(k) ? "error"
    : /tard|retard|incomplet/.test(k) ? "aviso"
    : /permiso|vacacion|incapacidad/.test(k) ? "info" : "neutro";
  return { texto, tono };
}

/** Motivo sin emojis (igual que el PDF). */
export const sinEmojis = (valor) =>
  String(valor || "")
    .replace(/[\u{1F300}-\u{1F9FF}]/gu, "")
    .replace(/[\u{2600}-\u{26FF}]/gu, "")
    .replace(/[\u{2700}-\u{27BF}]/gu, "")
    .trim();

/** «2027-01-18 14:00:00» → «2:00 p.m.» (hora de la base, sin pasar por la zona del navegador). */
export function horaDeTexto(valor) {
  const m = String(valor || "").match(/(\d{2}):(\d{2})/);
  if (!m) return "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "a.m." : "p.m."}`;
}

/** Celda «Comida» del día por día: horario y, si se pasó, el chip ámbar «+10 min». null si no checó comida. */
export function comidaDelDia(comida) {
  if (!comida?.salida) return null;
  const rango = `${horaDeTexto(comida.salida)}–${comida.regreso ? horaDeTexto(comida.regreso) : "…"}`;
  const excedente = num(comida.excedente);
  return { rango, excedente, texto: excedente > 0 ? `+${excedente} min` : null };
}
