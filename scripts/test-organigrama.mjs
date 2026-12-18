// Organigrama (OT-005 · R1, 18/12/2026): reglas puras de src/lib/organigrama/arbol.mjs.
// node --test scripts/test-organigrama.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  arbolPersonas, arbolPuestos, arbolDepartamentos, enCirculo, contar, colores, iniciales, coincide,
  plegadosIniciales, rutaHasta, formaCirculo, PALETA,
} from "../src/lib/organigrama/arbol.mjs";

const P = (id, nombre, puesto, departamento, unidad, jefe) => ({ id, nombre, puesto, departamento, unidad, foto: null, jefe });
// Laura ← Jorge ← (Paola ← Daniela, Iván), Ricardo (Ventas) ← Camila; Sofía (RH) ← Valeria; Héctor reporta a una baja (99).
const gente = [
  P(1, "Laura Méndez", "Directora general", "Dirección", "Matriz", null),
  P(2, "Jorge Ramírez", "Director de operaciones", "Operaciones", "Matriz", 1),
  P(3, "Paola Vega", "Gerente de sucursal", "Operaciones", "Monterrey", 2),
  P(4, "Daniela Peña", "Cajero", "Operaciones", "Monterrey", 3),
  P(5, "Iván Campos", "Cajero", "Operaciones", "Monterrey", 3),
  P(6, "Ricardo Torres", "Director comercial", "Ventas", "Matriz", 1),
  P(7, "Camila Flores", "Ejecutivo de ventas", "Ventas", "Monterrey", 6),
  P(8, "Sofía Herrera", "Gerente de RH", "Recursos Humanos", "Matriz", 1),
  P(9, "Valeria Ortiz", "Analista de nómina", "Recursos Humanos", "Matriz", 8),
  P(10, "Héctor Luna", "Almacenista", null, "Monterrey", 99),
];
const ids = (nodos) => nodos.map((n) => n.persona.id);

test("por persona: raíz arriba, hijos por nombre; quien reporta a una baja queda arriba con aviso", () => {
  const r = arbolPersonas(gente);
  assert.deepEqual(ids(r), [1, 10]);
  assert.equal(r[1].aviso, "sin_jefe_activo");
  assert.deepEqual(ids(r[0].hijos), [2, 6, 8]);
  assert.deepEqual(ids(r[0].hijos[0].hijos[0].hijos), [4, 5]);
  assert.equal(contar(r[0]), 8);
});

test("por persona con unidad: quien reporta a otra unidad queda arriba con su jefe externo", () => {
  const r = arbolPersonas(gente, { unidad: "Monterrey" });
  assert.deepEqual(ids(r), [7, 10, 3], "todas con aviso, por nombre");
  const paola = r.find((n) => n.persona.id === 3);
  assert.equal(paola.aviso, "otra_unidad");
  assert.equal(paola.jefeExterno.nombre, "Jorge Ramírez");
  assert.deepEqual(ids(paola.hijos), [4, 5]);
  assert.equal(r.find((n) => n.persona.id === 7).jefeExterno.nombre, "Ricardo Torres");
  assert.deepEqual(arbolPersonas(gente, { unidad: "Sin unidad" }), []);
});

test("círculo de jefes (datos viejos): no se cuelga; el de id menor queda arriba con aviso «circulo»", () => {
  const conCirculo = [...gente, P(20, "Ana", "X", "Y", "Matriz", 21), P(21, "Beto", "X", "Y", "Matriz", 22), P(22, "Caro", "X", "Y", "Matriz", 20), P(23, "Dani", "X", "Y", "Matriz", 21)];
  assert.deepEqual([...enCirculo(conCirculo)].sort(), [20, 21, 22]);
  const r = arbolPersonas(conCirculo);
  const ana = r.find((n) => n.persona.id === 20);
  assert.equal(ana.aviso, "circulo");
  assert.equal(contar(ana), 3, "Caro, Beto y Dani cuelgan de Ana");
});

test("por puesto: agrupa el mismo puesto bajo el mismo jefe; vacantes al lugar más alto de su puesto o sueltas", () => {
  const vacantes = [
    { id: 70, puesto: "Ejecutivo de ventas", plazas: 2, unidad: "Matriz" },
    { id: 71, puesto: "cajero", plazas: 1, unidad: "Monterrey" },
    { id: 72, puesto: "Contador", plazas: 1, unidad: "Matriz" },
  ];
  const { raices, vacantesSueltas } = arbolPuestos(gente, vacantes);
  const dir = raices[0];
  assert.equal(dir.puesto, "Directora general");
  const gerente = dir.hijos[0].hijos[0];
  assert.equal(gerente.puesto, "Gerente de sucursal");
  assert.deepEqual(gerente.hijos.map((g) => [g.puesto, g.gente.length, g.vacantes.map((v) => v.id)]), [["Cajero", 2, [71]]]);
  const ventas = dir.hijos.find((g) => g.puesto === "Director comercial").hijos[0];
  assert.deepEqual(ventas.vacantes.map((v) => v.id), [70]);
  assert.equal(ventas.departamento, "Ventas");
  assert.deepEqual(vacantesSueltas.map((v) => v.id), [72]);
  assert.deepEqual(arbolPuestos(gente, vacantes, { unidad: "Monterrey" }).vacantesSueltas, []);
  assert.deepEqual(arbolPuestos(gente, vacantes, { conVacantes: false }).vacantesSueltas, []);
});

test("por departamento: responsables, cuelga del departamento del jefe, sin departamento aparte", () => {
  const r = arbolDepartamentos(gente);
  assert.deepEqual(r.map((d) => d.departamento), ["Dirección", "Sin departamento"]);
  const dir = r[0];
  assert.deepEqual(dir.hijos.map((d) => d.departamento).sort(), ["Operaciones", "Recursos Humanos", "Ventas"]);
  const ops = dir.hijos.find((d) => d.departamento === "Operaciones");
  assert.deepEqual(ops.responsables.map((p) => p.id), [2]);
  assert.equal(ops.gente.length, 4);
  // Dos responsables: si Paola reportara a Laura directo, Operaciones tendría a Jorge y Paola.
  const dos = arbolDepartamentos(gente.map((p) => (p.id === 3 ? { ...p, jefe: 1 } : p)));
  assert.deepEqual(dos[0].hijos.find((d) => d.departamento === "Operaciones").responsables.map((p) => p.id), [2, 3]);
});

test("por departamento: un rodeo (Ops → Dir → Ops) no arma un círculo de departamentos", () => {
  const rodeo = [P(1, "A", "x", "Ops", "M", null), P(2, "B", "x", "Dir", "M", 1), P(3, "C", "x", "Ops", "M", 2)];
  const r = arbolDepartamentos(rodeo);
  assert.deepEqual(r.map((d) => d.departamento), ["Ops"]);
  assert.deepEqual(r[0].hijos.map((d) => d.departamento), ["Dir"]);
  assert.deepEqual(r[0].hijos[0].hijos, []);
});

test("plegar al abrir con mucha gente, desplegar la ruta de lo buscado y círculo antes de confirmar", () => {
  const r = arbolPersonas(gente);
  const clave = (n) => n.persona.id;
  assert.deepEqual([...plegadosIniciales(r, clave, { total: 10 })], []);
  assert.deepEqual([...plegadosIniciales(r, clave, { total: 100, hasta: 1 })].sort(), [2, 6, 8]);
  assert.deepEqual([...rutaHasta(r, clave, (n) => coincide("daniela", n.persona.nombre))].sort(), [1, 2, 3]);
  assert.equal(formaCirculo(gente, 2, 4), true);
  assert.equal(formaCirculo(gente, 4, 6), false);
  assert.equal(formaCirculo(gente, 4, null), false);
});

test("colores estables, iniciales y búsqueda sin acentos", () => {
  const c = colores(["Ventas", "Dirección", "Ventas"]);
  assert.equal(c.get("Ventas"), PALETA[0]);
  assert.equal(c.get("Dirección"), PALETA[1]);
  assert.equal(iniciales("  laura  méndez soto"), "LM");
  assert.equal(iniciales(""), "?");
  assert.equal(coincide("mendez", "Laura Méndez"), true);
  assert.equal(coincide("", "algo"), false);
});
