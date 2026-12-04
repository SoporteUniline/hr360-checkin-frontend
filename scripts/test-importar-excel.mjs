// Pruebas de «Importar desde Excel» (04/12/2026): cómo la revisión del servidor se vuelve renglones de la tabla
// (estado, mensajes y celda con error), filtros, conteos, «antes → después» y los textos de los botones y del resultado.
// node --test scripts/test-importar-excel.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  TIPOS, FILTROS, lineasNuevos, lineasActualizar, lineasVacaciones, lineasDe, filtrar, conteo, textoImportar, textoResultado, erroresResultado,
} from "../src/lib/importarExcel.mjs";

const nuevos = {
  totalFilas: 3,
  filas: [
    { fila: 9, estado: "ok", mensajes: [], datos: { nombre: "Ana López", correo: "ana@demo.mx", puesto: "Cajera", horario: "Turno Matutino", sueldo: "9200", periodo_pago: "Quincenal" } },
    { fila: 10, estado: "error", mensajes: [{ tipo: "error", texto: "\"Correo\" no tiene un formato válido", columna: "correo" }, { tipo: "error", texto: "\"Hora de Entrada\" debe tener formato HH:mm (24h)", columna: "hora_entrada" }], datos: { nombre: "Luis", correo: "luis@demo", puesto: "Almacenista", horario: "L,M 7:00–15:00", sueldo: "" } },
    { fila: 11, estado: "aviso", mensajes: [{ tipo: "aviso", texto: "Ya hay un empleado con este código (NIP)", columna: "nip" }], datos: { nombre: "Rosa", correo: "rosa@demo.mx", puesto: "Cajera", horario: "", sueldo: "9200" } },
  ],
};

test("los tres tipos tienen sus rutas, columnas y consejos", () => {
  assert.deepEqual(Object.keys(TIPOS), ["nuevos", "actualizar", "vacaciones"]);
  assert.equal(TIPOS.nuevos.importar, "/checador/empleados/importar", "empleados nuevos usa la importación de siempre");
  for (const t of Object.values(TIPOS)) {
    for (const k of ["plantilla", "validar", "importar", "errores"]) assert.match(t[k], /^\/checador\/empleados\/importar/);
    assert.equal(t.columnas[0].key, "fila");
    assert.equal(t.consejos.length, 3);
  }
  assert.deepEqual(FILTROS.map((f) => f.id), ["todas", "error", "aviso", "ok"]);
});

test("nuevos: un renglón por fila, celda con error marcada y sueldo con su periodo", () => {
  const l = lineasNuevos(nuevos);
  assert.equal(l.length, 3);
  assert.deepEqual(l[0].celdas, { fila: 9, nombre: "Ana López", correo: "ana@demo.mx", puesto: "Cajera", horario: "Turno Matutino", sueldo: "$9,200 quincenal" });
  assert.deepEqual([...l[1].mal], ["correo", "horario"]);
  assert.equal(l[1].celdas.sueldo, "—");
  assert.deepEqual([...l[2].mal], [], "un aviso no marca la celda en rojo");
});

test("filtros y conteos", () => {
  const l = lineasDe("nuevos", nuevos);
  assert.deepEqual(filtrar(l, "todas").length, 3);
  assert.deepEqual(filtrar(l, "error").map((x) => x.fila), [10]);
  assert.deepEqual(filtrar(l, "aviso").map((x) => x.fila), [11]);
  assert.deepEqual(filtrar(l, "ok").map((x) => x.fila), [9]);
  assert.deepEqual(conteo("nuevos", nuevos), { ok: 1, aviso: 1, error: 1, sinCambios: 0, total: 3, importables: 2 });
  assert.equal(textoImportar("nuevos", 2), "Importar 2 filas");
  assert.equal(textoImportar("nuevos", 1), "Importar 1 fila");
});

const actualizar = {
  totalFilas: 4,
  filas: [
    { fila: 7, id_empleado: "15", nombre: "Ana López", estado: "aviso", cambios: [{ campo: "puesto", etiqueta: "Puesto", antes: "Cajera", despues: "Supervisora" }, { campo: "sueldo", etiqueta: "Sueldo", antes: "9200", despues: "92000" }], mensajes: [{ tipo: "aviso", texto: "El sueldo sube 10 veces. ¿Es correcto?", columna: "sueldo" }] },
    { fila: 8, id_empleado: "16", nombre: "Luis Ramírez", estado: "error", cambios: [{ campo: "periodo_pago", etiqueta: "Periodo de Pago", antes: "Quincenal", despues: "Cada luna" }], mensajes: [{ tipo: "error", texto: "«Periodo de Pago» debe ser uno de: …", columna: "periodo_pago" }] },
    { fila: 9, id_empleado: "999", nombre: "", estado: "error", cambios: [], mensajes: [{ tipo: "error", texto: "No encontramos a nadie con el ID 999 en esta empresa", columna: "id_empleado" }] },
    { fila: 10, id_empleado: "17", nombre: "María", estado: "sin_cambios", cambios: [], mensajes: [] },
  ],
};

test("actualizar: un renglón por celda cambiada, «antes → después», mensajes en su campo", () => {
  const l = lineasActualizar(actualizar);
  assert.equal(l.length, 4, "María sin cambios ni avisos no sale");
  assert.deepEqual(l.map((x) => [x.fila, x.celdas.campo, x.celdas.antes, x.celdas.despues, x.estado]), [
    [7, "Puesto", "Cajera", "Supervisora", "aviso"],
    [7, "Sueldo", "$9,200", "$92,000", "aviso"],
    [8, "Periodo de Pago", "Quincenal", "Cada luna", "error"],
    [9, "—", "—", "—", "error"],
  ]);
  assert.deepEqual(l[0].mensajes, [], "el aviso del sueldo va en el renglón del sueldo");
  assert.equal(l[1].mensajes[0].columna, "sueldo");
  assert.deepEqual([...l[2].mal], ["despues"]);
  assert.deepEqual([...l[3].mal], ["empleado"]);
  assert.equal(l[3].celdas.empleado, "(ID 999)");
  assert.deepEqual(conteo("actualizar", actualizar), { ok: 0, aviso: 1, error: 2, sinCambios: 1, total: 4, importables: 1 });
  assert.equal(textoImportar("actualizar", 1), "Guardar cambios de 1 empleado");
  assert.equal(textoImportar("actualizar", 3), "Guardar cambios de 3 empleados");
});

test("actualizar: una celda vaciada (sin cambios pero con aviso) se ve como aviso", () => {
  const r = { filas: [{ fila: 7, nombre: "Ana", estado: "sin_cambios", cambios: [], mensajes: [{ tipo: "aviso", texto: "«Teléfono» vacío: se conserva «55»", columna: "telefono" }] }] };
  const [l] = lineasActualizar(r);
  assert.equal(l.estado, "aviso");
  assert.equal(l.mensajes.length, 1);
  assert.equal(conteo("actualizar", r).importables, 0, "no se guarda nada por una celda vacía");
});

const vacaciones = {
  totalFilas: 3,
  filas: [
    { fila: 7, id_empleado: "15", nombre: "Ana López", antiguedad: "3 años", dias_periodo: 16, estado: "ok", tomados: 4, diferencia: 3, saldo: 12, mensajes: [] },
    { fila: 8, id_empleado: "16", nombre: "María Díaz", antiguedad: "6 años", dias_periodo: 20, estado: "error", tomados: 25, diferencia: 0, saldo: -5, mensajes: [{ tipo: "error", texto: "Tomó más días de los que le tocan (25 de 20)", columna: "tomados" }] },
    { fila: 9, id_empleado: "17", nombre: "Jorge Peña", antiguedad: "8 meses", dias_periodo: 12, estado: "sin_cambios", tomados: 0, diferencia: 0, saldo: 12, mensajes: [{ tipo: "aviso", texto: "Aún no cumple su primer año", columna: "antiguedad" }] },
  ],
};

test("vacaciones: saldo, diferencia que se guarda y errores", () => {
  const l = lineasVacaciones(vacaciones);
  assert.deepEqual(l.map((x) => [x.celdas.tomados, x.celdas.guarda, x.celdas.saldo, x.estado]), [
    [4, "+3 días tomados", "12", "ok"],
    [25, "—", "−5", "error"],
    [0, "Sin cambio", "12", "aviso"],
  ]);
  assert.deepEqual([...l[1].mal], ["tomados"]);
  assert.deepEqual(conteo("vacaciones", vacaciones), { ok: 1, aviso: 0, error: 1, sinCambios: 1, total: 3, importables: 1 });
  assert.equal(textoImportar("vacaciones", 1), "Guardar 1 saldo");
  assert.equal(lineasVacaciones({ filas: [{ ...vacaciones.filas[0], diferencia: -1 }] })[0].celdas.guarda, "−1 día tomados");
});

test("resultado: textos y errores por tipo", () => {
  assert.equal(textoResultado("nuevos", { totalFilas: 48, insertados: 44, omitidos: 4 }), "Listo: se guardaron 44 de 48 filas. Quedan 4 con error para corregir.");
  assert.equal(textoResultado("actualizar", { aplicados: 30, conError: 1, sinCambios: 2 }), "Listo: 30 empleados actualizados. Quedan 1 con error para corregir. 2 sin cambios.");
  assert.equal(textoResultado("vacaciones", { aplicados: 5, conError: 0 }), "Listo: 5 saldos guardados.");
  assert.deepEqual(erroresResultado("nuevos", { errores: [{ fila: 10, motivo: "Falta \"Nombre\"" }] }), [{ fila: 10, texto: "Falta \"Nombre\"" }]);
  assert.deepEqual(erroresResultado("actualizar", { filas: [{ fila: 9, nombre: "", estado: "error", mensaje: "No encontramos…" }, { fila: 7, estado: "aplicado" }] }), [{ fila: 9, texto: "No encontramos…" }]);
});
