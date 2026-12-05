// (05/12/2026) Ajuste de una nómina ya autorizada (pagada). Puras, sin React: scripts/test-nomina-asistente.mjs.
// Cuánto es lo calcula el backend con el mismo motor de la nómina (POST /checador/nomina/ajustes/calcular); aquí solo
// qué se puede elegir para cada día y cómo se dice.
import { dinero, fechaCorta } from "./nomina.mjs";

/** Qué fue ese día según cómo se pagó. cambio: el del backend (con_goce | sin_goce | falta); tipo: el nombre que se anota. */
export function opcionesAjuste(estadoDia) {
  if (estadoDia === "falta") {
    return [
      { id: "permiso", cambio: "con_goce", tipo: "Permiso con goce", texto: "Permiso con goce" },
      { id: "incapacidad", cambio: "con_goce", tipo: "Incapacidad", texto: "Incapacidad (con justificante)" },
      { id: "vacaciones", cambio: "con_goce", tipo: "Vacaciones", texto: "Vacaciones" },
      { id: "sin_goce", cambio: "sin_goce", tipo: "Justificada sin goce", texto: "Justificada, sin goce (deja de contar como falta)" },
    ];
  }
  if (estadoDia === "permiso_sin_goce") {
    return [
      { id: "permiso", cambio: "con_goce", tipo: "Permiso con goce", texto: "Era con goce" },
      { id: "incapacidad", cambio: "con_goce", tipo: "Incapacidad", texto: "Incapacidad (con justificante)" },
    ];
  }
  if (estadoDia === "permiso_con_goce") return [{ id: "falta", cambio: "falta", tipo: null, texto: "Era falta (se descuenta)" }];
  return [];
}

/** «Se le devuelven $333.33» / «Se le descuentan $100.00» / «El pago queda igual». */
export function textoAjuste(importe) {
  const n = Number(importe) || 0;
  if (!n) return "El pago queda igual";
  return n > 0 ? `Se le devuelven ${dinero(n)}` : `Se le descuentan ${dinero(Math.abs(n))}`;
}

const rango = (d) => `${fechaCorta(d.fecha_inicio).slice(0, 5)}–${fechaCorta(d.fecha_fin)}`;
/** Nota del ajuste en la nómina pagada: a dónde fue. */
export function textoDestinoAjuste(a) {
  if (a?.estado === "aplicado" && a.destino) {
    const v = Number(a.importe_aplicado ?? a.importe) || 0;
    return `Ajustada en la nómina ${rango(a.destino)} (${v < 0 ? "−" : "+"}${dinero(Math.abs(v))})${a.aplicado_en ? ` el ${fechaCorta(a.aplicado_en)}` : ""}`;
  }
  if (a?.destino) return `Va en la nómina ${rango(a.destino)} (aún sin autorizar)`;
  return "Pendiente: entra en su siguiente nómina al crearla o recalcularla";
}

/**
 * Asistencias: si guardar un día responde 409 NOMINA_AUTORIZADA (la fecha está en una nómina ya autorizada; el candado de
 * la asistencia no cambia), el enlace a esa nómina con el ajuste de ese día listo para abrir. Si no, null.
 */
export function enlaceAjuste(cuerpo, idEmpleado, fecha) {
  const f = String(fecha ?? "").slice(0, 10);
  if (cuerpo?.codigo !== "NOMINA_AUTORIZADA" || !Number(cuerpo.id_periodo) || !Number(idEmpleado) || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return null;
  return `/panel/nomina/${Number(cuerpo.id_periodo)}?ajuste=${Number(idEmpleado)}:${f}`;
}
