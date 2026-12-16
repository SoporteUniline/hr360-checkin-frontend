// Revisar checklists como lista + detalle (decisiones definitivas 16/12/2026, regla 1): filtros sobre lo cargado, estado en
// la dirección para volver igual, ruta de regreso segura y hora del envío. node --test scripts/test-revisar-lista.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ESTADO_INICIAL, consultaDeEstado, desdeDePeriodo, filtrarEnvios, hayFiltros, leerEstado, opcionesChecklist, paginar, rutaVolver, textoEnviado,
} from "../src/lib/tareas/revisarLista.mjs";

const ENVIOS = [
  { id: 1, id_checklist: 10, checklist: "Cierre de caja", persona: "Valeria Montes Ruiz", sucursal: "Sucursal Norte", a_tiempo: 0 },
  { id: 2, id_checklist: 11, checklist: "Apertura de sucursal", persona: "Joaquín Treviño Paz", sucursal: "Matriz", a_tiempo: 1 },
  { id: 3, id_checklist: 10, checklist: "Cierre de caja", persona: "Natalia Serrano Gil", sucursal: "Matriz", a_tiempo: 1 },
];

test("el periodo por omisión pide lo mismo que antes (30 días); otro periodo solo mueve «desde»", () => {
  assert.equal(desdeDePeriodo("2026-12-16"), "2026-11-16");
  assert.equal(desdeDePeriodo("2026-12-16", "7"), "2026-12-09");
  assert.equal(desdeDePeriodo("2026-12-16", "nada"), "2026-11-16", "un valor raro vuelve a 30");
});

test("filtros sobre lo cargado: persona sin acentos y en cualquier orden, checklist, sucursal y puntualidad", () => {
  const ids = (e) => filtrarEnvios(ENVIOS, { ...ESTADO_INICIAL, ...e }).map((x) => x.id);
  assert.deepEqual(ids({ q: "joaquin" }), [2]);
  assert.deepEqual(ids({ q: "ruiz valeria" }), [1]);
  assert.deepEqual(ids({ checklist: "10" }), [1, 3]);
  assert.deepEqual(ids({ sucursal: "Matriz" }), [2, 3]);
  assert.deepEqual(ids({ puntualidad: "tarde" }), [1]);
  assert.deepEqual(ids({ puntualidad: "a_tiempo", checklist: "10" }), [3]);
  assert.deepEqual(ids({}), [1, 2, 3]);
  const conPersona = filtrarEnvios([{ id: 9, persona: "X" }], { ...ESTADO_INICIAL, sucursal: "Sur" }, () => "Sur");
  assert.equal(conPersona.length, 1, "la sucursal puede salir de la persona");
});

test("opciones de checklist sin repetir y paginación que se corrige al filtrar", () => {
  assert.deepEqual(opcionesChecklist(ENVIOS), [{ value: "11", label: "Apertura de sucursal" }, { value: "10", label: "Cierre de caja" }]);
  const p = paginar(Array.from({ length: 23 }, (_, i) => i), 3, 10);
  assert.deepEqual([p.filas, p.pagina, p.total], [[20, 21, 22], 3, 23]);
  assert.equal(paginar([1, 2], 5, 10).pagina, 1, "página fuera de rango → la última que existe");
});

test("el estado va y viene por la dirección sin lo que vale por omisión", () => {
  const e = { ...ESTADO_INICIAL, q: "ana ruiz", checklist: "10", pagina: 2, por: 50 };
  const consulta = consultaDeEstado(e);
  assert.equal(consulta, "q=ana+ruiz&checklist=10&pagina=2&por=50");
  assert.deepEqual(leerEstado(new URLSearchParams(consulta)), e);
  assert.equal(consultaDeEstado(ESTADO_INICIAL), "");
  assert.deepEqual(leerEstado(new URLSearchParams("por=7&pagina=-1&periodo=x&puntualidad=raro&checklist=abc")), ESTADO_INICIAL, "valores raros → los de omisión");
  assert.equal(hayFiltros(ESTADO_INICIAL), false);
  assert.equal(hayFiltros({ ...ESTADO_INICIAL, periodo: "7" }), true);
});

test("volver del detalle solo regresa a la lista de Revisar", () => {
  assert.equal(rutaVolver("/panel/checklists/revisar?q=ana&pagina=2"), "/panel/checklists/revisar?q=ana&pagina=2");
  assert.equal(rutaVolver("https://malo.example/x"), "/panel/checklists/revisar");
  assert.equal(rutaVolver("/panel/empleados"), "/panel/checklists/revisar");
  assert.equal(rutaVolver(null), "/panel/checklists/revisar");
});

test("hora del envío: de UTC a la zona de la empresa; sin hora, solo la fecha", () => {
  assert.equal(textoEnviado({ fecha: "2026-12-15", enviado_en: "2026-12-16 03:14:00" }), "15/12/2026 21:14");
  assert.equal(textoEnviado({ fecha: "2026-12-15", enviado_en: "2026-12-16T03:14:00.000Z" }), "15/12/2026 21:14");
  assert.equal(textoEnviado({ fecha: "2026-12-15" }), "15/12/2026");
  assert.equal(textoEnviado({}), "");
});
