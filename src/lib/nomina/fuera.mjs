// (04/12/2026) «Quién no entró y por qué» (backend: nominaDatos.fueraDelPeriodo → `fuera_del_periodo` del detalle y de
// la respuesta al crear una nómina). Reglas puras, sin React, para probarlas en node (scripts/test-nomina-fuera.mjs):
//   - el título del aviso («No entraron N personas a esta nómina»);
//   - a dónde lleva cada motivo para arreglarlo (la ficha en su pestaña, la otra nómina…);
//   - qué hacer después de arreglarlo según el estado de la nómina (Recalcular solo existe en borrador).
// Las reglas de quién entra NO viven aquí: el backend decide y explica; aquí solo se presentan.

/** «No entró 1 persona…» / «No entraron 3 personas…». */
export function tituloFuera(n) {
  return n === 1 ? "No entró 1 persona a esta nómina" : `No entraron ${n} personas a esta nómina`;
}

/** Acción para arreglar un motivo: { texto, href } o { texto, recalcular: true } o null (no hay nada que abrir). */
export function arregloDe(motivo, idEmpleado, { puedeRecalcular = false } = {}) {
  const ficha = `/panel/empleados/${idEmpleado}`;
  switch (motivo?.arreglo) {
    case "pago":
      return { texto: motivo.codigo === "sin_datos" ? "Completar datos de nómina" : "Cambiar periodo de pago", href: `${ficha}/editar?pestana=pago` };
    case "trabajo":
      return { texto: "Corregir fecha de ingreso", href: `${ficha}/editar?pestana=trabajo` };
    case "nomina":
      return motivo.id_periodo ? { texto: `Abrir nómina #${motivo.id_periodo}`, href: `/panel/nomina/${motivo.id_periodo}` } : null;
    case "recalcular":
      return puedeRecalcular ? { texto: "Recalcular", recalcular: true } : null;
    case "ficha":
      return { texto: "Ver ficha", href: ficha };
    default:
      return null;
  }
}

/** Qué hacer después de corregir, según el estado de la nómina. */
export function pasoSiguiente(estado) {
  if (estado === "borrador") return "Cuando lo corrijas, recalcula la nómina y entran solos (lo que ajustaste a mano en los recibos se conserva).";
  if (estado === "por_autorizar") return "Para que entren después de corregirlo, regresa la nómina a borrador (menú ⋯) y recalcúlala.";
  if (estado === "autorizado") return "Esta nómina ya está autorizada: lo que corrijas aplica a la siguiente.";
  return "";
}

/** ¿Se abre la lista de entrada? Sí cuando quedaron fuera más personas de las que entraron (como «solo jaló a uno»). */
export function abrirDeEntrada(fuera = [], dentro = 0) {
  return fuera.length > 0 && fuera.length >= Number(dentro || 0);
}
