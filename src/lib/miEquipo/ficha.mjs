// «Mi equipo» del jefe (18/12/2026): números de la ficha de solo lectura, a partir de GET /checador/mi-equipo/:id/detalle.
// Prueba: scripts/test-mi-equipo.mjs.
export const sinAcentos = (v) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const dias = (n) => `${n} ${Math.abs(n) === 1 ? "día" : "días"}`;

/** [{ clave, etiqueta, valor, tono }] · `hoy` = "AAAA-MM-DD" de la empresa (por defecto, la fecha local). */
export function kpisFicha(detalle, hoy = null) {
  if (!detalle) return [];
  const fecha = hoy ?? new Date().toLocaleDateString("en-CA");
  const anio = fecha.slice(0, 4);
  const mes = fecha.slice(0, 7);
  const disponibles = Number(detalle.vacaciones?.balance?.dias_disponibles ?? 0);
  const permisos = (detalle.permisos?.historial ?? []).filter((p) => String(p.fecha_inicio ?? "").startsWith(anio) && p.estado !== "Rechazado").length;
  const faltas = (detalle.asistencias?.historial ?? []).filter((a) => String(a.fecha ?? "").startsWith(mes) && a.estado === "Falta").length;
  return [
    { clave: "vacaciones", etiqueta: "Vacaciones disponibles", valor: dias(disponibles), tono: disponibles < 0 ? "text-red-700" : "text-blue-700" },
    { clave: "permisos", etiqueta: "Permisos este año", valor: permisos, tono: "text-slate-900" },
    { clave: "pendientes", etiqueta: "Por autorizar", valor: Number(detalle.permisos?.resumen?.pendientes ?? 0), tono: "text-amber-700" },
    { clave: "faltas", etiqueta: "Faltas este mes", valor: faltas, tono: faltas ? "text-red-700" : "text-slate-900" },
  ];
}
