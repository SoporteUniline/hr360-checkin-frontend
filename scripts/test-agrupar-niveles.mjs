// (30/11/2026) Asistencias › Registros · «Agrupar por niveles» (src/lib/asistencia/agruparNiveles.mjs).
// Uso: node --test scripts/test-agrupar-niveles.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CAMPOS_AGRUPAR, GRUPO_MONITOR_DE_SITUACION, MAX_NIVELES, agregarNivel, aplanarArbol, armarArbol, camposDisponibles, eleccionNivelesAlCambiarPeriodo,
  fechaDeFila, grupoDeFila, moverNivel, nivelesEfectivos, nivelesParaRecordar, normalizarNiveles, quitarNivel, rutasDelNivel,
  textoPorcentaje, textoRegistros,
} from "../src/lib/asistencia/agruparNiveles.mjs";
import { AGRUPAR_SITUACION, GRUPOS_SITUACION } from "../src/lib/asistencia/situacionHoy.mjs";
import { GRUPOS_TABLA } from "../src/lib/asistencia/vistasMonitor.mjs";

let n = 0;
const fila = (nombre, apellido, fecha, tipo = "Asistencia", o = {}) => ({
  id: ++n, id_empleado: { Uno: 1, Dos: 2, Tres: 3 }[nombre] ?? 9, nombre: "Persona", apellido_paterno: nombre, apellido_materno: apellido,
  fecha, tipo_registro_nombre: tipo, asistencia: tipo === "Asistencia" ? 1 : 0, entrada: tipo === "Asistencia" ? `${fecha} 09:00:00` : null,
  departamento: "Ventas", unidad_negocio: "Matriz", ...o,
});
const FILAS = [
  fila("Dos", "Demo", "2026-11-03"),
  fila("Uno", "Demo", "2026-11-03"),
  fila("Uno", "Demo", "2025-12-31", "Falta injustificada"),
  fila("Tres", "Demo", "2026-10-15", "Día de descanso"),
  fila("Uno", "Demo", "2026-10-14"),
  fila("Dos", "Demo", "2026-11-04", "Vacaciones"),
  fila("Uno", "Demo", "2026-11-05", "Falta injustificada"),
];

test("campos: los nueve del pedido más «Situación de hoy», sin repetidos y máximo 3 niveles", () => {
  assert.deepEqual(CAMPOS_AGRUPAR.map((c) => c.etiqueta),
    ["Empleado", "Día", "Mes", "Año", "Año-Mes", "Unidad de negocio", "Departamento", "Tipo de registro", "Estado", "Situación de hoy"]);
  assert.equal(MAX_NIVELES, 3);
  assert.deepEqual(normalizarNiveles(["anio", "anio", "empleado", "nada", "tipo", "estado"]), ["anio", "empleado", "tipo"]);
  assert.deepEqual(normalizarNiveles("departamento"), ["departamento"], "vista guardada vieja (texto)");
  assert.deepEqual(normalizarNiveles(null), []);
  assert.deepEqual(normalizarNiveles(undefined), []);
});

test("campos disponibles: sin los elegidos; «Situación de hoy» solo con Hoy", () => {
  const fuera = camposDisponibles(["anio", "empleado"]).map((c) => c.clave);
  assert.ok(!fuera.includes("anio") && !fuera.includes("empleado"));
  assert.ok(!fuera.includes(AGRUPAR_SITUACION));
  assert.ok(camposDisponibles([], { esHoy: true }).some((c) => c.clave === AGRUPAR_SITUACION));
});

test("agregar, quitar y reordenar niveles", () => {
  let v = agregarNivel([], "anio");
  v = agregarNivel(v, "empleado");
  v = agregarNivel(v, "empleado");
  assert.deepEqual(v, ["anio", "empleado"], "no se repite");
  v = agregarNivel(v, "tipo");
  assert.deepEqual(agregarNivel(v, "estado"), ["anio", "empleado", "tipo"], "no pasa de 3");
  assert.deepEqual(moverNivel(v, 2, -1), ["anio", "tipo", "empleado"]);
  assert.deepEqual(moverNivel(v, 0, -1), v, "el primero no sube");
  assert.deepEqual(moverNivel(v, 2, 1), v, "el último no baja");
  assert.deepEqual(quitarNivel(v, 1), ["anio", "tipo"]);
});

test("elección por defecto según el periodo (como «Situación de hoy»)", () => {
  assert.deepEqual(nivelesEfectivos(undefined, true), [AGRUPAR_SITUACION]);
  assert.deepEqual(nivelesEfectivos(undefined, false), []);
  assert.deepEqual(nivelesEfectivos(null, true), [], "«Sin agrupar» se respeta en Hoy");
  assert.deepEqual(nivelesEfectivos([AGRUPAR_SITUACION, "empleado"], false), ["empleado"], "fuera de Hoy no hay situación");
  assert.deepEqual(nivelesEfectivos("departamento", false), ["departamento"], "texto viejo");
  assert.equal(eleccionNivelesAlCambiarPeriodo(null), undefined);
  assert.equal(eleccionNivelesAlCambiarPeriodo([AGRUPAR_SITUACION]), undefined);
  assert.deepEqual(eleccionNivelesAlCambiarPeriodo(["anio", "tipo"]), ["anio", "tipo"]);
  assert.deepEqual(nivelesParaRecordar([AGRUPAR_SITUACION, "tipo"]), ["tipo"]);
});

test("fecha de la fila: texto tal cual; ISO con zona → día de CDMX (como la columna Fecha)", () => {
  assert.equal(fechaDeFila({ fecha: "2026-11-30" }), "2026-11-30");
  assert.equal(fechaDeFila({ fecha: "2026-11-30 00:00:00" }), "2026-11-30");
  assert.equal(fechaDeFila({ fecha: "2026-11-30T06:00:00.000Z" }), "2026-11-30");
  assert.equal(fechaDeFila({ fecha: "2026-12-01T03:00:00.000Z" }), "2026-11-30", "9 p.m. del 30 en CDMX");
  assert.equal(fechaDeFila({ fecha: null }), null);
  assert.equal(fechaDeFila({ fecha: "no es fecha" }), null);
});

test("etiquetas por campo: mes y año-mes en nombre, día con su día de la semana", () => {
  const f = fila("Uno", "Demo", "2026-11-30");
  assert.equal(grupoDeFila(f, "mes").etiqueta, "Noviembre 2026");
  assert.equal(grupoDeFila(f, "anio_mes").etiqueta, "2026 · Noviembre");
  assert.equal(grupoDeFila(f, "anio").etiqueta, "2026");
  assert.equal(grupoDeFila(f, "dia").etiqueta, "Lunes 30 de noviembre de 2026");
  assert.equal(grupoDeFila(f, "empleado").etiqueta, "Persona Uno Demo");
  assert.equal(grupoDeFila(f, "empleado").clave, "id:1");
  assert.equal(grupoDeFila(f, "tipo").etiqueta, "Asistencia");
  assert.equal(grupoDeFila({ fecha: "2026-11-30" }, "departamento").etiqueta, "Sin departamento");
  assert.equal(grupoDeFila({ sucursal: "Norte" }, "unidad").etiqueta, "Norte");
  assert.equal(grupoDeFila({ estado_calculado: { texto: "Asistió", clave: "ok" } }, "estado").etiqueta, "Asistió");
});

test("árbol Año → Empleado → Tipo: orden cronológico desc, nombres A→Z, conteo y % por grupo", () => {
  const arbol = armarArbol(FILAS, ["anio", "empleado", "tipo"]);
  assert.deepEqual(arbol.map((g) => [g.etiqueta, g.total]), [["2026", 6], ["2025", 1]]);
  const y2026 = arbol[0];
  assert.deepEqual(y2026.hijos.map((g) => g.etiqueta), ["Persona Dos Demo", "Persona Tres Demo", "Persona Uno Demo"]);
  const uno = y2026.hijos[2];
  assert.deepEqual(uno.hijos.map((g) => [g.etiqueta, g.total]), [["Asistencia", 2], ["Falta injustificada", 1]]);
  // % = trabajados ÷ (trabajados + faltas): Uno en 2026 trabajó 2 y faltó 1.
  assert.equal(uno.porcentaje, 67);
  // 2026 completo: trabajaron 3 (Dos 03, Uno 03, Uno 14/10), faltas 1, descanso y vacaciones no cuentan.
  assert.equal(y2026.porcentaje, 75);
  // Persona Tres solo tiene descanso → nadie tenía que venir.
  assert.equal(y2026.hijos[1].porcentaje, null);
  assert.equal(textoPorcentaje(null), "Sin días laborables");
  assert.equal(textoPorcentaje(67), "67% asistencia");
  assert.equal(textoRegistros(1), "1 registro");
  assert.equal(textoRegistros(3), "3 registros");
  // Rutas únicas por grupo.
  const rutas = aplanarArbol(arbol).filter((r) => r.tipo === "grupo").map((r) => r.grupo.ruta);
  assert.equal(new Set(rutas).size, rutas.length);
});

test("orden de fechas: meses y días más recientes primero; asc si la tabla va ascendente", () => {
  const meses = armarArbol(FILAS, ["anio_mes"]).map((g) => g.etiqueta);
  assert.deepEqual(meses, ["2026 · Noviembre", "2026 · Octubre", "2025 · Diciembre"]);
  const dias = armarArbol(FILAS, ["dia"], { ordenFechas: "asc" }).map((g) => g.clave);
  assert.deepEqual(dias, [...dias].sort());
  const conSinFecha = armarArbol([...FILAS, { ...FILAS[0], id: 99, fecha: null }], ["mes"]);
  assert.equal(conSinFecha.at(-1).etiqueta, "Sin fecha", "«Sin …» al final");
});

test("dentro del último nivel las filas conservan el orden en que llegaron", () => {
  const [g] = armarArbol(FILAS, ["departamento"]);
  assert.deepEqual(g.filas.map((f) => f.id), FILAS.map((f) => f.id));
});

test("aplanar con grupos plegados y «ver hasta un nivel»", () => {
  const arbol = armarArbol(FILAS, ["anio", "empleado"]);
  const todo = aplanarArbol(arbol);
  assert.equal(todo.filter((r) => r.tipo === "fila").length, FILAS.length);
  assert.equal(todo.filter((r) => r.tipo === "grupo").length, 2 + 4);
  const plegado2026 = aplanarArbol(arbol, new Set([arbol[0].ruta]));
  assert.equal(plegado2026.filter((r) => r.tipo === "fila").length, 1, "solo queda la fila de 2025");
  assert.equal(plegado2026.find((r) => r.tipo === "grupo").plegado, true);
  // Plegar todo = plegar el nivel 0; «hasta Empleado» = plegar el nivel 1 (se ven los encabezados, sin filas).
  assert.deepEqual([...rutasDelNivel(arbol, 0)], arbol.map((g) => g.ruta));
  const hastaEmpleado = aplanarArbol(arbol, rutasDelNivel(arbol, 1));
  assert.equal(hastaEmpleado.filter((r) => r.tipo === "fila").length, 0);
  assert.equal(hastaEmpleado.filter((r) => r.tipo === "grupo").length, 6);
  assert.equal(todo.find((r) => r.tipo === "fila").nivel, 2, "sangría de la fila bajo dos niveles");
});

test("«Situación de hoy» como nivel: orden fijo de situacionHoy", () => {
  const HOY = "2026-11-23";
  const AHORA = Date.parse(`${HOY}T20:10:00Z`);
  const base = { fecha: HOY, zona_horaria: "America/Mexico_City", hora_entrada_programada: "09:00:00", hora_salida_programada: "18:00:00" };
  const filas = [
    { ...base, id: 1, id_empleado: 1, nombre: "Descansa", tipo_registro_nombre: "Día de descanso" },
    { ...base, id: 2, id_empleado: 2, nombre: "Falta", tipo_registro_nombre: "Falta injustificada", estado_calculado: { clave: "falta", texto: "Falta", atencion: true } },
  ];
  const arbol = armarArbol(filas, [AGRUPAR_SITUACION, "empleado"], { ahoraMs: AHORA });
  assert.deepEqual(arbol.map((g) => g.etiqueta), ["Requieren atención", "No laboran hoy"]);
  // Colores del Monitor: el encabezado de situación lleva su grupo del Monitor; el de Empleado no; las filas heredan.
  const r = aplanarArbol(arbol);
  assert.deepEqual(r.map((x) => [x.tipo, x.grupoMonitor]), [
    ["grupo", "atencion"], ["grupo", null], ["fila", "atencion"], ["grupo", "permiso"], ["grupo", null], ["fila", "permiso"],
  ]);
  assert.ok(aplanarArbol(armarArbol(filas, ["empleado"])).every((x) => x.grupoMonitor === null), "sin situación: gris neutro");
});

test("situación → grupo del Monitor (misma correspondencia que vistasMonitor.DE_MONITOR)", () => {
  assert.deepEqual(GRUPO_MONITOR_DE_SITUACION, {
    atencion: "atencion", comida: "jornada", trabajando: "jornada", por_entrar: "proximos", salieron: "salieron", no_laboran: "permiso",
  });
  const claves = GRUPOS_TABLA.map((g) => g.clave);
  for (const g of GRUPOS_SITUACION) assert.ok(claves.includes(GRUPO_MONITOR_DE_SITUACION[g.clave]), g.clave);
});

test("rendimiento: 200 personas × 60 días (12,000 filas) en 3 niveles", () => {
  const filas = [];
  for (let p = 0; p < 200; p++) {
    for (let d = 0; d < 60; d++) {
      const f = new Date(Date.UTC(2026, 9, 1 + d)).toISOString().slice(0, 10);
      filas.push({ id: p * 100 + d, id_empleado: p, nombre: "Persona", apellido_paterno: `Demo ${p}`, fecha: f,
        tipo_registro_nombre: d % 7 === 0 ? "Día de descanso" : "Asistencia", asistencia: 1, entrada: `${f} 09:00:00` });
    }
  }
  const t0 = performance.now();
  const arbol = armarArbol(filas, ["anio", "empleado", "tipo"]);
  const renglones = aplanarArbol(arbol);
  const ms = performance.now() - t0;
  console.log(`  12,000 filas, 3 niveles: ${ms.toFixed(1)} ms, ${renglones.length} renglones`);
  assert.equal(renglones.filter((r) => r.tipo === "fila").length, 12000);
  assert.ok(ms < 1500, `tardó ${ms} ms`);
});
