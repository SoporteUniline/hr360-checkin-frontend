// Reglas puras del DETALLE del empleado (29/11/2026, estilo ADAMIA; /panel/empleados/[id]). Sin React, para probarlas en
// node (scripts/test-detalle-empleado.mjs). Solo usan datos que ya llegan: la ficha (GET /checador/empleados/:id), el
// sueldo vigente (GET /checador/contratos/salario/:id) y, si el sueldo sale de un contrato, su detalle.

/** Etiqueta de estado (EtiquetaEstado): Activo verde, Baja rojo, lo demás (Inactivo, Suspendido…) gris o ámbar. */
export function tonoEstadoEmpleado(estado) {
  const e = String(estado ?? "").trim().toLowerCase();
  if (e === "activo") return "exito";
  if (e === "baja" || e.startsWith("dado de baja")) return "error";
  if (["suspendido", "incapacidad", "vacaciones"].includes(e)) return "aviso";
  return "neutro";
}

const vacio = (v) => v == null || String(v).trim() === "";

/** Datos fiscales que faltan, en el orden en que se piden en el IMSS y el SAT: ["RFC", "CURP", "NSS"]. */
export function faltanFiscales(e = {}) {
  return [["RFC", e.rfc], ["CURP", e.curp], ["NSS", e.nss]].filter(([, v]) => vacio(v)).map(([n]) => n);
}

/** ¿Checa con la cara? (el método «código» no la usa). */
export const usaRostro = (metodo) => String(metodo ?? "ambos") !== "codigo";

/** ¿Tiene rostro registrado? (descriptor_facial con datos; puede venir como texto JSON). */
export function tieneRostro(e = {}) {
  let d = e.descriptor_facial;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = null; } }
  return (Array.isArray(d) && d.length > 0) || Boolean(e.tiene_rostro);
}

const FECHA = /^\d{4}-\d{2}-\d{2}/;
const ms = (f) => Date.UTC(Number(f.slice(0, 4)), Number(f.slice(5, 7)) - 1, Number(f.slice(8, 10)));
const dias = (desde, hasta) => Math.round((ms(hasta) - ms(desde)) / 86400000);
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const fechaCorta = (f) => (FECHA.test(String(f ?? "")) ? `${Number(String(f).slice(8, 10))} ${MESES[Number(String(f).slice(5, 7)) - 1]} ${String(f).slice(0, 4)}` : null);

/**
 * Avisos de la banda «Esta persona necesita atención» (solo los que aplican; vacía = no se muestra).
 *   empleado  la ficha · salario  { origen: "contrato" | "ficha", id_contrato } o null (no se pudo leer)
 *   contrato  { estatus, fecha_fin, folio } del contrato del sueldo, o null · hoy "AAAA-MM-DD"
 * → [{ clave, tono: "error" | "aviso", texto, pestana? }]  (pestana: a dónde lleva «Completar» en la edición)
 */
export function avisosEmpleado({ empleado = {}, salario = null, contrato = null, hoy }) {
  const lista = [];
  const baja = tonoEstadoEmpleado(empleado.estado) === "error";
  const fiscales = faltanFiscales(empleado);
  if (fiscales.length) lista.push({ clave: "fiscales", tono: "aviso", pestana: "personal", texto: `Faltan datos fiscales: ${fiscales.join(", ")}` });
  if (!baja && usaRostro(empleado.metodo_chequeo) && !tieneRostro(empleado)) lista.push({ clave: "rostro", tono: "aviso", pestana: "checador", texto: "Sin rostro registrado" });
  if (!baja && contrato && FECHA.test(String(contrato.fecha_fin ?? "")) && FECHA.test(String(hoy ?? ""))) {
    const abierto = !["terminado", "cancelado"].includes(String(contrato.estatus ?? "").toLowerCase());
    const d = dias(String(hoy).slice(0, 10), String(contrato.fecha_fin).slice(0, 10));
    if (abierto && d < 0) lista.push({ clave: "contrato", tono: "error", texto: `Contrato vencido el ${fechaCorta(contrato.fecha_fin)}` });
    else if (abierto && d <= 30) lista.push({ clave: "contrato", tono: "aviso", texto: d === 0 ? "El contrato vence hoy" : `El contrato vence en ${d} ${d === 1 ? "día" : "días"}` });
  }
  if (!baja && salario && salario.origen !== "contrato") lista.push({ clave: "sin_contrato", tono: "aviso", texto: "Sin contrato vigente" });
  return lista;
}
