// Panel de empleado (Expediente 360°): calendario compartido de Permisos y Vacaciones y filtro de Asistencias por tipo
// (pedido del dueño 18/12/2026). Reglas puras en src/lib/panelEmpleado/calendarioSolicitudes.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import {
  coloresDeTipos,
  diasPorTipo,
  PALETA_TIPOS,
  diasConSolicitudes,
  mesesDelCalendario,
  solicitudesDelDia,
  filtrarAsistenciasPorTipo,
} from "../src/lib/panelEmpleado/calendarioSolicitudes.mjs";

const permisos = [
  { id: 1, tipo_permiso: "Permiso personal", fecha_inicio: "2026-03-30", fecha_fin: "2026-04-02", estado: "Aprobado" },
  { id: 2, tipo_permiso: "Cita médica", fecha_inicio: "2026-04-02T06:00:00.000Z", fecha_fin: "2026-04-02T06:00:00.000Z", estado: "Pendiente" },
  { id: 3, tipo_permiso: "Permiso personal", fecha_inicio: "2026-04-10", fecha_fin: "2026-04-11", estado: "Rechazado" },
  { id: 4, tipo_permiso: "Permiso personal", fecha_inicio: "2026-06-01", fecha_fin: null, estado: "Cancelado" },
];

test("pinta TODOS los días del rango, sin rechazados ni cancelados; aprobado gana a pendiente", () => {
  const dias = diasConSolicitudes(permisos);
  assert.deepEqual([...dias.keys()].sort(), ["2026-03-30", "2026-03-31", "2026-04-01", "2026-04-02"]);
  assert.equal(dias.get("2026-03-31"), "aprobado");
  assert.equal(dias.get("2026-04-02"), "aprobado"); // hay uno aprobado y uno pendiente ese día
  assert.equal(diasConSolicitudes([permisos[1]]).get("2026-04-02"), "pendiente");
});

test("vacaciones de un registro por día (fecha_inicio = fecha_fin) se pintan igual", () => {
  const vac = ["2026-07-06", "2026-07-07", "2026-07-08"].map((f, i) => ({ id: i, fecha_inicio: f, fecha_fin: f, estado: "Aprobado" }));
  assert.equal(diasConSolicitudes(vac).size, 3);
});

test("meses: del primero al último con solicitudes, sin huecos; vacío si no hay", () => {
  assert.deepEqual(mesesDelCalendario(permisos), ["2026-03", "2026-04"]);
  assert.deepEqual(mesesDelCalendario([]), []);
  assert.deepEqual(mesesDelCalendario([{ fecha_inicio: "2025-12-30", fecha_fin: "2026-01-02", estado: "Aprobado" }]), ["2025-12", "2026-01"]);
});

test("al tocar un día: las solicitudes de ese día (incluye las de varios días), sin rechazadas", () => {
  assert.deepEqual(solicitudesDelDia(permisos, "2026-04-02").map((p) => p.id), [1, 2]);
  assert.deepEqual(solicitudesDelDia(permisos, "2026-04-10"), []);
});

test("un rango absurdo no congela la pantalla (tope de 400 días por solicitud)", () => {
  const dias = diasConSolicitudes([{ fecha_inicio: "2020-01-01", fecha_fin: "2030-01-01", estado: "Aprobado" }]);
  assert.ok(dias.size <= 400);
});

test("asistencias: filtra por el tipo del cuadro tocado; sin tipo, todo", () => {
  const regs = [{ id: 1, id_tipo_permiso: 1 }, { id: 2, id_tipo_permiso: 4 }, { id: 3, id_tipo_permiso: "1" }];
  assert.deepEqual(filtrarAsistenciasPorTipo(regs, 1).map((r) => r.id), [1, 3]);
  assert.equal(filtrarAsistenciasPorTipo(regs, null).length, 3);
});

// ── Un color por tipo de permiso (pedido del dueño 18/12/2026: lleno = aprobado, solo borde = pendiente) ──

const PT = (id, id_tipo_permiso, tipo_permiso, fecha_inicio, fecha_fin, estado) => ({ id, id_tipo_permiso, tipo_permiso, fecha_inicio, fecha_fin, estado });
const porTipo = [
  PT(1, 5, "Cita médica", "2026-04-01", "2026-04-01", "Aprobado"),
  PT(2, 13, "Permiso personal", "2026-04-01", "2026-04-03", "Pendiente"),
  PT(3, 21, "Junta escolar", "2026-04-10", "2026-04-10", "Rechazado"),
  PT(4, 5, "Cita médica", "2026-04-20", "2026-04-20", "Pendiente"),
];

test("cada tipo vigente tiene su color, sin repetir dentro del calendario y siempre el mismo para el mismo tipo", () => {
  const colores = coloresDeTipos(porTipo);
  assert.deepEqual(colores.map((c) => c.nombre), ["Cita médica", "Permiso personal"], "el rechazado no entra en la leyenda");
  assert.equal(new Set(colores.map((c) => c.color)).size, 2, "colores distintos");
  assert.ok(colores.every((c) => PALETA_TIPOS.includes(c.color)));
  // 5 y 13 caen en el mismo color preferido (id % 8): el segundo toma el siguiente libre.
  assert.equal(coloresDeTipos([porTipo[0]])[0].color, colores[0].color, "mismo tipo, mismo color");
});

test("cada día: tipos en orden (aprobados primero) y su estado; el aprobado gana el relleno del día", () => {
  const dias = diasPorTipo(porTipo);
  assert.deepEqual(dias.get("2026-04-01"), { tono: "aprobado", tipos: ["5", "13"] });
  assert.deepEqual(dias.get("2026-04-02"), { tono: "pendiente", tipos: ["13"] });
  assert.deepEqual(dias.get("2026-04-20"), { tono: "pendiente", tipos: ["5"] });
  assert.equal(dias.has("2026-04-10"), false, "rechazado no se pinta");
  // Sin id de tipo se agrupa por nombre.
  assert.deepEqual(diasPorTipo([{ fecha_inicio: "2026-05-01", estado: "Aprobado", tipo_permiso: "Otro" }]).get("2026-05-01"), { tono: "aprobado", tipos: ["Otro"] });
});
