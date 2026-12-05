// «Horas extra por autorizar» en la nómina (04/12/2026): cuándo se muestra el aviso, su texto, el paso siguiente por estado
// y a dónde lleva «Revisar horas extra» (Asistencias con las fechas del periodo).
import { test } from "node:test";
import assert from "node:assert/strict";
import { diasTexto, duracion, enlaceRevisar, mostrarExtra, pasoExtra, tituloExtra } from "../src/lib/nomina/extraPorAutorizar.mjs";

const extra = { minutos: 210, personas: [{ id_empleado: 1, nombre: "Luis Ángel", minutos: 150, dias: 2 }, { id_empleado: 2, nombre: "María", minutos: 60, dias: 1 }] };

test("duración en horas y minutos", () => {
  assert.equal(duracion(210), "3 h 30 min");
  assert.equal(duracion(120), "2 h");
  assert.equal(duracion(45), "45 min");
  assert.equal(duracion(null), "0 min");
});

test("texto del aviso, en singular y plural", () => {
  assert.equal(tituloExtra(extra), "Hay 3 h 30 min de horas extra por autorizar (2 personas) en este periodo. No se pagan hasta que las autorices.");
  assert.equal(tituloExtra({ minutos: 90, personas: [extra.personas[0]] }), "Hay 1 h 30 min de horas extra por autorizar (1 persona) en este periodo. No se pagan hasta que las autorices.");
  assert.equal(diasTexto(1), "1 día");
  assert.equal(diasTexto(3), "3 días");
});

test("se muestra solo con minutos y en borrador o por autorizar", () => {
  assert.equal(mostrarExtra(extra, "borrador"), true);
  assert.equal(mostrarExtra(extra, "por_autorizar"), true);
  assert.equal(mostrarExtra(extra, "autorizado"), false);
  assert.equal(mostrarExtra(extra, "cancelado"), false);
  assert.equal(mostrarExtra({ minutos: 0, personas: [] }, "borrador"), false);
  assert.equal(mostrarExtra(undefined, "borrador"), false, "backend viejo sin el campo");
});

test("después de autorizar: Recalcular en borrador; regresar a borrador si está por autorizar", () => {
  assert.match(pasoExtra("borrador"), /«Recalcular»/);
  assert.match(pasoExtra("por_autorizar"), /regrésala a borrador/);
  assert.equal(pasoExtra("autorizado"), "");
});

test("«Revisar horas extra» abre Asistencias con las fechas del periodo (y la persona si se pide)", () => {
  const periodo = { fecha_inicio: "2026-11-16", fecha_fin: "2026-11-30" };
  assert.equal(enlaceRevisar(periodo), "/panel/registro-asistencia?desde=2026-11-16&hasta=2026-11-30");
  assert.equal(enlaceRevisar(periodo, { nombre: "Luis Ángel" }), "/panel/registro-asistencia?desde=2026-11-16&hasta=2026-11-30&empleado=Luis+%C3%81ngel");
  assert.equal(enlaceRevisar({ fecha_inicio: "2026-11-16T06:00:00.000Z", fecha_fin: "2026-11-30" }), "/panel/registro-asistencia?desde=2026-11-16&hasta=2026-11-30");
  assert.equal(enlaceRevisar({}), "/panel/registro-asistencia");
});
