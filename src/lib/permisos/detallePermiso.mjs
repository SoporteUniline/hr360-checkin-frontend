// Reglas puras de Permisos en el estilo ADAMIA (28/11/2026, pedido del dueño: «hazme Permisos con ese estilo»): la lista
// (tarjetas que filtran, buscador, tipo o motivo), el detalle y el dato destacado del formulario. Sin React ni red: se
// prueban en scripts/test-permisos-lista.mjs. Los días salen de src/lib/permisosDias.js (la misma cuenta de la tabla,
// el PDF y la ventana de antes) y las horas de src/lib/asistencia/permisoHoras.mjs: aquí no se inventa ninguna regla.
import { horarioPermiso } from "../asistencia/permisoHoras.mjs";
import { formatearMinutos } from "../asistencia/jornada.mjs";
import { sinEmoji } from "../asistencia/tiposGoce.mjs";

/** Tarjetas de resumen (también son los filtros por estado). `clave` = la de `estadisticas` del servidor. */
export const TARJETAS_ESTADO = Object.freeze([
  Object.freeze({ estado: "", clave: "total", texto: "Todos", punto: "neutro" }),
  Object.freeze({ estado: "Pendiente", clave: "pendientes", texto: "Pendientes", punto: "aviso" }),
  Object.freeze({ estado: "Aprobado", clave: "aprobados", texto: "Aprobados", punto: "exito" }),
  Object.freeze({ estado: "Rechazado", clave: "rechazados", texto: "Rechazados", punto: "error" }),
]);

/** Tono de EtiquetaEstado: Pendiente ámbar, Aprobado verde, Rechazado rojo, Cancelado (u otro) gris. */
export function tonoEstado(estado) {
  const e = String(estado ?? "").toLowerCase();
  if (e === "aprobado") return "exito";
  if (e === "pendiente") return "aviso";
  if (e === "rechazado") return "error";
  return "neutro";
}

const plano = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Área y unidad (o empresa) de la persona, para la línea chica debajo de su nombre. */
export function lineaUnidad(p) {
  const unidad = p?.unidad_negocio || p?.nombre_sucursal || p?.sucursal || p?.nombre_empresa || p?.empresa_nombre || "";
  return [p?.departamento && p.departamento !== "—" ? p.departamento : "", unidad].filter(Boolean).join(" · ");
}

/** Nombre del tipo sin el emoji del catálogo. */
export const nombreTipo = (p) => sinEmoji(p?.tipo_permiso_nombre) || String(p?.tipo_permiso_nombre ?? "") || "—";

/** Opciones de «Tipo o motivo»: los tipos y los motivos que aparecen en los permisos, sin repetir. */
export function opcionesTipoMotivo(filas = []) {
  const tipos = new Map();
  const motivos = new Map();
  for (const p of filas) {
    if (p?.id_tipo_permiso != null && p?.tipo_permiso_nombre) tipos.set(`t:${p.id_tipo_permiso}`, nombreTipo(p));
    if (p?.motivo_permiso) motivos.set(`m:${plano(p.motivo_permiso)}`, String(p.motivo_permiso).trim());
  }
  const orden = (a, b) => a[1].localeCompare(b[1], "es");
  return [
    ...[...tipos].sort(orden).map(([value, label]) => ({ value, label, detalle: "Tipo" })),
    ...[...motivos].sort(orden).map(([value, label]) => ({ value, label, detalle: "Motivo" })),
  ];
}

/** ¿El permiso pasa los filtros de la lista? estado ("" = todos), texto (persona, área, unidad o empresa), tipoMotivo. */
export function pasaFiltros(p, { estado = "", texto = "", tipoMotivo = "" } = {}) {
  if (estado && p?.estado !== estado) return false;
  if (tipoMotivo) {
    if (tipoMotivo.startsWith("t:") && String(p?.id_tipo_permiso) !== tipoMotivo.slice(2)) return false;
    if (tipoMotivo.startsWith("m:") && plano(p?.motivo_permiso) !== tipoMotivo.slice(2)) return false;
  }
  const palabras = plano(texto).split(" ").filter(Boolean);
  if (!palabras.length) return true;
  const donde = plano([p?.empleado_nombre, p?.departamento, p?.unidad_negocio, p?.nombre_sucursal, p?.sucursal, p?.nombre_empresa, p?.empresa_nombre].filter(Boolean).join(" "));
  return palabras.every((w) => donde.includes(w));
}

/** ¿Hay algún filtro puesto? (entonces se filtra sobre todos los permisos y se pagina aquí). */
export const hayFiltros = ({ estado = "", texto = "", tipoMotivo = "" } = {}) => Boolean(estado || String(texto).trim() || tipoMotivo);

/** Conteo por estado de unas filas (cuando el servidor no mandó estadísticas). */
export function contarEstados(filas = []) {
  const c = { total: 0, pendientes: 0, aprobados: 0, rechazados: 0, cancelados: 0 };
  for (const p of filas) {
    c.total += 1;
    if (p?.estado === "Pendiente") c.pendientes += 1;
    else if (p?.estado === "Aprobado") c.aprobados += 1;
    else if (p?.estado === "Rechazado") c.rechazados += 1;
    else if (p?.estado === "Cancelado") c.cancelados += 1;
  }
  return c;
}

const aMin = (h) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(h ?? ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
/** Minutos de un permiso «sale y regresa» (de la hora de salida a la de regreso); null si no se sabe sin el horario. */
export function minutosSaleRegresa(p) {
  if (p?.tipo_horas !== "sale_regresa") return null;
  const a = aMin(p.hora_inicio);
  const b = aMin(p.hora_fin);
  return a != null && b != null && b > a ? b - a : null;
}

const diasTxt = (n, cual) => `${n} ${n === 1 ? "día" : "días"}${cual ? ` ${n === 1 ? cual : `${cual}es`}` : ""}`;

/**
 * El dato destacado de un permiso: { valor, sufijo, detalle }.
 *   por días  → «3» «días hábiles» y «de 4 naturales» (con los días que trabaja la persona y los festivos);
 *   por horas → «2 h» si sale y regresa; si llega tarde o sale antes, la hora («hasta 11:00 a.m.»): cuánto faltó lo
 *               calcula el servidor con sus checadas.
 * dias: { diasTotales, diasHabiles } de calcDiasTotalesYHabiles (src/lib/permisosDias.js).
 */
export function datoDestacado(p, dias = null) {
  if (p?.modalidad === "horas") {
    const min = minutosSaleRegresa(p);
    if (min != null) return { valor: formatearMinutos(min), sufijo: "de permiso", detalle: horarioPermiso(p) };
    if (p?.tipo_horas && (p.hora_inicio || p.hora_fin)) {
      const [tipo, hora] = horarioPermiso(p).split(" · ");
      return { valor: hora ?? tipo, sufijo: null, detalle: tipo };
    }
    return { valor: "—", sufijo: null, detalle: "Por horas" };
  }
  if (!dias || !dias.diasTotales) return { valor: "—", sufijo: null, detalle: null };
  return {
    valor: String(dias.diasHabiles),
    sufijo: dias.diasHabiles === 1 ? "día hábil" : "días hábiles",
    detalle: `de ${diasTxt(dias.diasTotales, "natural")}`,
  };
}

/** Respuesta del alta → id del permiso creado (masivo: { ids: [...] }; uno: { id }). null si no vino. */
export function idCreado(respuesta) {
  const id = Array.isArray(respuesta?.ids) ? respuesta.ids[0] : respuesta?.id;
  return id != null && /^\d+$/.test(String(id)) ? Number(id) : null;
}

/** «Folio 001» como en la tabla y el PDF. */
export const folio = (id) => String(id ?? "").padStart(3, "0");
