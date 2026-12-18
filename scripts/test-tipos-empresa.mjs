// Asistencias ofrece en cada fila los tipos de la empresa de ese empleado (INC-TIPOS-EMPRESA-001, 18/12/2026): antes
// siempre pedía los de la primera empresa del usuario y un tipo de otra empresa no salía en «Qué pasó».
import { test } from "node:test";
import assert from "node:assert/strict";
import { tiposDeEmpresa, tiposDeEmpresas, urlTiposPermiso } from "../src/lib/asistencia/tiposEmpresa.mjs";

const usuario = { id_empresa: 1, empresas_detalle: [{ id_empresa: 1 }, { id_empresa: 7 }] };
const T = (id, nombre, id_empresa = null, o = {}) => ({ id, nombre, id_empresa, ...o });
const catalogo = { tiposPermiso: [T(2, "Inasistencia"), T(14, "Asistencia"), T(40, "Vacaciones", null, { es_base: true }),
  T(101, "Permiso personal", 1), T(102, "Permiso personal", 7), T(103, "Junta escolar", 7)] };
const nombres = (l) => l.map((t) => `${t.id} ${t.nombre}`);

test("URL: una empresa → esa; «all» → todas las del usuario; sin empresa → la de la sesión", () => {
  assert.equal(urlTiposPermiso(7, usuario), "/checador/tiposPermiso?id_empresa=7");
  assert.equal(urlTiposPermiso("7", usuario), "/checador/tiposPermiso?id_empresa=7");
  assert.equal(urlTiposPermiso("all", usuario), "/checador/tiposPermiso?id_empresa=all");
  for (const sin of [undefined, null, "", "0", "abc"]) assert.equal(urlTiposPermiso(sin, usuario), "/checador/tiposPermiso?id_empresa=1");
  assert.equal(urlTiposPermiso(null, { empresas_detalle: [{ id_empresa: 4 }] }), "/checador/tiposPermiso?id_empresa=4");
  assert.equal(urlTiposPermiso(null, null), "/checador/tiposPermiso");
});

test("cada fila: los generales y los de SU empresa (no los de otra, sin repetir «Permiso personal»)", () => {
  assert.deepEqual(nombres(tiposDeEmpresa(catalogo, 7)), ["2 Inasistencia", "14 Asistencia", "40 Vacaciones", "102 Permiso personal", "103 Junta escolar"]);
  assert.deepEqual(nombres(tiposDeEmpresa(catalogo, "1")), ["2 Inasistencia", "14 Asistencia", "40 Vacaciones", "101 Permiso personal"]);
  assert.equal(tiposDeEmpresa(catalogo, null).length, 6, "fila sin empresa: lista completa, como antes");
});

test("cambio a varias filas: solo los tipos que valen en todas sus empresas", () => {
  assert.deepEqual(nombres(tiposDeEmpresas(catalogo, [7, 7])), ["2 Inasistencia", "14 Asistencia", "40 Vacaciones", "102 Permiso personal", "103 Junta escolar"]);
  assert.deepEqual(nombres(tiposDeEmpresas(catalogo, [1, 7])), ["2 Inasistencia", "14 Asistencia", "40 Vacaciones"]);
  assert.equal(tiposDeEmpresas(catalogo, []).length, 6);
});
