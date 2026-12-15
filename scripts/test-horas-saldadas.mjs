// (09/12/2026) «Editado» por horas condonadas o rebajadas de nómina (src/lib/asistencia/horasSaldadas.mjs).
import assert from "node:assert/strict";
import test from "node:test";
import { esEditado, horasSaldadasDe, resumenHorasSaldadas, textoHorasSaldadas } from "../src/lib/asistencia/horasSaldadas.mjs";

const condonada = { id_cierre: 1, tipo: "condonacion", minutos: 90, nota: "acuerdo con su jefe", por: "Laura Ríos", en: "2026-12-08 10:00:00" };
const rebajada = { id_cierre: 2, tipo: "rebaja", minutos: 45, nota: null, por: "Laura Ríos", en: "2026-12-09 09:30:00",
  nomina: { fecha_inicio: "2026-12-01", fecha_fin: "2026-12-15", estado: "borrador" } };

test("un día con horas saldadas cuenta como editado aunque correccion sea 0", () => {
  assert.equal(esEditado({ correccion: 0, horas_saldadas: [condonada] }), true);
  assert.equal(esEditado({ correccion: "0", horas_saldadas: [] }), false);
  assert.equal(esEditado({ correccion: 0 }), false);
  assert.equal(esEditado({ correccion: 1 }), true);
  assert.equal(esEditado({ correccion: 0, checadas_corregidas: 2 }), true);
});

test("solo cuentan condonaciones y rebajas con minutos", () => {
  assert.deepEqual(horasSaldadasDe({ horas_saldadas: [{ ...condonada, tipo: "otro" }, { ...condonada, minutos: 0 }] }), []);
  assert.equal(esEditado({ correccion: 0, horas_saldadas: [{ ...condonada, tipo: "otro" }] }), false);
  assert.deepEqual(horasSaldadasDe({ horas_saldadas: "roto" }), []);
});

test("línea del popover: tipo, cuánto, quién, cuándo y nota", () => {
  assert.equal(textoHorasSaldadas(condonada), 'Horas condonadas · 1 h 30 min · Laura Ríos · 08/12/2026 · "acuerdo con su jefe"');
});

test("rebaja: con el periodo de nómina si ya existe", () => {
  assert.equal(textoHorasSaldadas(rebajada), "Rebajadas de nómina · 45 min · Laura Ríos · 09/12/2026 · nómina del 1 al 15 dic 2026");
  assert.equal(textoHorasSaldadas({ ...rebajada, nomina: null }), "Rebajadas de nómina · 45 min · Laura Ríos · 09/12/2026");
});

test("Excel: todas las líneas del día", () => {
  assert.equal(resumenHorasSaldadas({ horas_saldadas: [condonada, rebajada] }).split("; ").length, 2);
  assert.equal(resumenHorasSaldadas({}), "");
});
