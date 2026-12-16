// Cupones desde Administración (17/12/2026, mockups aprobados «CuponVistaPrevia», «CuponExcepcion», «CuponHistorial»).
// Reglas de presentación de la vista previa y el historial que manda el backend
// (/checador/precios/empresas/:id/cupon/vista-previa y /cupones; hr360-checkin-backend/docs/cupones-y-stripe.md).
// El cálculo lo hace el servidor con el mismo motor que factura; aquí solo se presenta.
import { dinero, fechaCorta } from "./precios.mjs";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const redondear = (n) => Math.round(Number(n || 0) * 100) / 100;
export const MOTIVO_MIN = 10;
export const MOTIVO_MAX = 300;

/** «2027-01-01»…«2027-01-31» → «Enero 2027»; parcial → «16 al 31 dic 2026». */
export function textoPeriodo(inicio, fin) {
  if (!inicio) return "—";
  const [y, m, d] = inicio.split("-").map(Number);
  const [, , d2] = String(fin || inicio).split("-").map(Number);
  const ultimo = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (d === 1 && d2 === ultimo) return `${MESES[m - 1][0].toUpperCase()}${MESES[m - 1].slice(1)} ${y}`;
  return `${d} al ${d2} ${MESES_CORTOS[m - 1]} ${y}`;
}

/** Qué le pasa a cada periodo de la vista previa. */
export function notaPeriodo(p, { fecha_fin: fin = null } = {}) {
  if (p.tipo === "emitida") return "Ya emitida: el cupón no la modifica";
  if (!(p.descuento > 0)) return fin && p.periodo_inicio >= fin ? "El cupón ya terminó" : "Sin descuento";
  if (p.descuento >= p.original) return "Gratis todo el mes";
  if (fin && fin > p.periodo_inicio && fin <= p.periodo_fin) {
    const [, m, d] = fin.split("-").map(Number);
    return d > 1 ? `Descuento del 1 al ${d - 1} de ${MESES[m - 1]}` : "Sin descuento";
  }
  return "Con descuento";
}

/** Totales de la tabla: precio original, descuento e importe final de todos los periodos mostrados. */
export function totalesVista(periodos = []) {
  return periodos.reduce((t, p) => ({
    original: redondear(t.original + Number(p.original || 0)),
    descuento: redondear(t.descuento + Number(p.descuento || 0)),
    final: redondear(t.final + Number(p.final || 0)),
  }), { original: 0, descuento: 0, final: 0 });
}

/** Píldora del resultado de la regla «empresa nueva». */
export function etiquetaRegla(vista) {
  if (!vista) return null;
  if (vista.regla?.no_aplica) return { tono: "neutro", texto: vista.cupon?.para === "empresa" ? "Cupón para esta empresa" : "Cupón para todas las empresas" };
  if (vista.regla?.cumple) return { tono: "exito", texto: "Cumple la regla: empresa nueva" };
  const claves = (vista.regla?.razones || []).map((r) => r.clave);
  if (claves.includes("ya_pago")) return { tono: "aviso", texto: "No cumple: ya pagó" };
  return { tono: "aviso", texto: "No cumple: ya tuvo una promoción" };
}

/** Texto bajo el título del impacto. */
export function explicacionRegla(vista) {
  if (!vista) return "";
  if (vista.regla?.no_aplica) return "Este cupón no es solo para empresas nuevas: no se revisa la regla.";
  if (vista.regla?.cumple) return "Sin pagos con dinero y sin cupones para empresas nuevas usados antes.";
  return `Este cupón es solo para empresas nuevas. ${(vista.regla?.razones || []).map((r) => r.texto).join(" ")} Solo puede aplicarse como excepción.`;
}

/** Vigencia «16/12/2026 → 16/01/2027» (o «sin fecha fin» / «una factura»). */
export function textoVigencia(v) {
  if (!v) return "—";
  const fin = v.fecha_fin ? fechaCorta(v.fecha_fin) : v.cupon?.duracion === "una_factura" ? "una factura" : "sin fecha fin";
  return `${fechaCorta(v.fecha_inicio)} → ${fin}`;
}

/** Error al guardar la excepción (null = se puede guardar). */
export function validarExcepcion({ motivo = "", confirmo = false } = {}) {
  const m = String(motivo).trim();
  if (m.length < MOTIVO_MIN) return { campo: "motivo", texto: `Escribe el motivo (mínimo ${MOTIVO_MIN} caracteres). Queda en el historial.` };
  if (m.length > MOTIVO_MAX) return { campo: "motivo", texto: `El motivo admite hasta ${MOTIVO_MAX} caracteres.` };
  if (!confirmo) return { campo: "confirmo", texto: "Marca la casilla para confirmar la excepción." };
  return null;
}

/** Tono de la píldora de cada clase de factura (historial). */
export const TONO_CLASE = { pagada: "exito", cubierta: "info", anulada: "neutro", reembolsada: "neutro", deuda: "aviso", otra: "neutro" };

/** «¿Cuenta como…?» de cada clase de factura. */
export const CUENTA_COMO = {
  pagada: "Pago efectivo",
  cubierta: "No es pago efectivo ni deuda",
  anulada: "Nunca es deuda",
  reembolsada: "Dinero devuelto: no es pago ni deuda",
  deuda: "Deuda hasta que se pague",
  otra: "—",
};

/** Tono de «Cómo se aplicó». */
export const TONO_ORIGEN = { admin_excepcion: "aviso", admin_regla: "exito", contratacion: "info", manual: "neutro" };

/** «2026-12-16 15:42» → «16/12/2026 15:42». */
export const fechaHora = (s) => (s ? `${fechaCorta(s)}${String(s).length > 10 ? ` ${String(s).slice(11, 16)}` : ""}` : "—");

/** Mensaje de error del servidor para mostrar junto al botón (persistente). */
export function mensajeError(err, porOmision) {
  return err?.response?.data?.message || porOmision;
}

export { dinero, fechaCorta };
