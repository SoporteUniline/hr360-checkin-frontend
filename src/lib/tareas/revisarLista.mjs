// Revisar checklists como LISTA + DETALLE (decisiones definitivas del dueño, 16/12/2026, regla 1; docs/sistema-diseno.md
// §10). Reglas puras de la pantalla, sin React: filtros sobre lo YA cargado, el estado de la lista en la dirección (para
// volver del detalle con la misma búsqueda, filtros, página y fila) y la hora del envío. Pruebas:
// node --test scripts/test-revisar-lista.mjs
//
// La consulta al servidor NO cambia: GET /checador/tareas/envios?empresa=&desde=&hasta=&estado=por_revisar (la de siempre,
// últimos 30 días por omisión; el periodo solo mueve «desde», un parámetro que el servidor ya acepta). Persona, checklist,
// sucursal y puntualidad se filtran aquí, sobre los envíos que llegaron (el servidor no tiene esos filtros en esta ruta).
import { normalizar } from "../formulario/listaConBuscador.mjs";

export const PERIODOS_REVISAR = [
  { value: "7", label: "Últimos 7 días" },
  { value: "30", label: "Últimos 30 días" },
  { value: "90", label: "Últimos 90 días" },
];
export const PUNTUALIDAD = [
  { value: "", label: "Toda la puntualidad" },
  { value: "a_tiempo", label: "A tiempo" },
  { value: "tarde", label: "Tarde" },
];
export const TAMANOS = [10, 50, 100];
export const ESTADO_INICIAL = Object.freeze({ q: "", checklist: "", sucursal: "", puntualidad: "", periodo: "30", pagina: 1, por: 10 });

/** Primer día de la consulta: `hoy` menos N días (30 → igual que antes de la homologación). */
export function desdeDePeriodo(hoy, periodo = "30") {
  const dias = PERIODOS_REVISAR.some((p) => p.value === String(periodo)) ? Number(periodo) : 30;
  return new Date(Date.parse(`${hoy}T12:00:00Z`) - dias * 86400000).toISOString().slice(0, 10);
}

/** Envíos que pasan los filtros. sucursalDe(e) da la sucursal (la del envío o la de la persona). */
export function filtrarEnvios(envios = [], estado = ESTADO_INICIAL, sucursalDe = (e) => e.sucursal ?? "") {
  const palabras = normalizar(estado.q ?? "").split(" ").filter(Boolean);
  return envios.filter((e) => {
    if (palabras.length) {
      const texto = normalizar(`${e.persona ?? ""}`);
      if (!palabras.every((p) => texto.includes(p))) return false;
    }
    if (estado.checklist && String(e.id_checklist) !== String(estado.checklist)) return false;
    if (estado.sucursal && sucursalDe(e) !== estado.sucursal) return false;
    if (estado.puntualidad === "a_tiempo" && !Number(e.a_tiempo)) return false;
    if (estado.puntualidad === "tarde" && Number(e.a_tiempo)) return false;
    return true;
  });
}

/** Opciones de «Checklist» con lo que llegó (sin pedir nada más): [{ value: id, label: nombre }] ordenadas. */
export function opcionesChecklist(envios = []) {
  const m = new Map();
  for (const e of envios) if (e.id_checklist != null && !m.has(String(e.id_checklist))) m.set(String(e.id_checklist), e.checklist ?? "Checklist");
  return [...m].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "es"));
}

/** Página `pagina` (se corrige si quedó fuera de rango al filtrar). → { filas, pagina, total } */
export function paginar(filas = [], pagina = 1, por = 10) {
  const total = filas.length;
  const ultima = Math.max(1, Math.ceil(total / (por || 10)));
  const actual = Math.min(Math.max(1, Number(pagina) || 1), ultima);
  return { filas: filas.slice((actual - 1) * por, actual * por), pagina: actual, total };
}

/** Estado de la lista desde la dirección (?q=&checklist=&sucursal=&puntualidad=&periodo=&pagina=&por=). */
export function leerEstado(params) {
  const get = (k) => (typeof params?.get === "function" ? params.get(k) : params?.[k]) ?? "";
  const por = Number(get("por"));
  const pagina = Number(get("pagina"));
  const periodo = String(get("periodo"));
  const puntualidad = String(get("puntualidad"));
  return {
    q: String(get("q")).slice(0, 80),
    checklist: /^\d+$/.test(get("checklist")) ? String(get("checklist")) : "",
    sucursal: String(get("sucursal")).slice(0, 150),
    puntualidad: PUNTUALIDAD.some((p) => p.value === puntualidad) ? puntualidad : "",
    periodo: PERIODOS_REVISAR.some((p) => p.value === periodo) ? periodo : ESTADO_INICIAL.periodo,
    pagina: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
    por: TAMANOS.includes(por) ? por : ESTADO_INICIAL.por,
  };
}

/** La consulta de la dirección para un estado (sin lo que vale por omisión). → "q=ana&pagina=2" o "". */
export function consultaDeEstado(estado) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(estado)) {
    if (v === "" || v == null || String(v) === String(ESTADO_INICIAL[k])) continue;
    p.set(k, String(v));
  }
  return p.toString();
}

/** ¿Hay algún filtro puesto (lo que «Limpiar» quita)? */
export const hayFiltros = (e) => Boolean(e.q || e.checklist || e.sucursal || e.puntualidad || e.periodo !== ESTADO_INICIAL.periodo);

/** Ruta de regreso a la lista desde el detalle; solo acepta la lista de Revisar (nada de rutas de fuera). */
export function rutaVolver(guardada) {
  const s = String(guardada ?? "");
  return /^\/panel\/checklists\/revisar(\?[\w%.~+=&-]*)?$/.test(s) ? s : "/panel/checklists/revisar";
}

const dos = (n) => String(n).padStart(2, "0");
/**
 * «15/12/2026 21:14». `enviado_en` llega del servidor en UTC («2026-12-16 03:14:00», UTC_TIMESTAMP con dateStrings) y se
 * pasa a la zona de la empresa. Sin `enviado_en` (envíos viejos) queda la fecha del envío sola.
 */
export function textoEnviado({ fecha, enviado_en: enviadoEn } = {}, zona = "America/Mexico_City") {
  const iso = enviadoEn ? String(enviadoEn).replace(" ", "T").replace(/(\.\d+)?Z?$/, "Z") : null;
  const t = iso ? Date.parse(iso) : NaN;
  if (Number.isFinite(t)) {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(t)).map((x) => [x.type, x.value]));
    return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
  }
  if (!fecha) return "";
  const [a, m, d] = String(fecha).slice(0, 10).split("-");
  return `${dos(d)}/${dos(m)}/${a}`;
}
