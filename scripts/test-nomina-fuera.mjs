// «Quién no entró y por qué» (04/12/2026): títulos, enlaces para arreglar cada motivo y el paso siguiente por estado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirDeEntrada, arregloDe, pasoSiguiente, tituloFuera } from "../src/lib/nomina/fuera.mjs";

test("título en singular y plural", () => {
  assert.equal(tituloFuera(1), "No entró 1 persona a esta nómina");
  assert.equal(tituloFuera(4), "No entraron 4 personas a esta nómina");
});

test("cada motivo lleva a donde se arregla", () => {
  assert.deepEqual(arregloDe({ codigo: "sin_datos", arreglo: "pago" }, 15), { texto: "Completar datos de nómina", href: "/panel/empleados/15/editar?pestana=pago" });
  assert.deepEqual(arregloDe({ codigo: "periodo_pago", arreglo: "pago" }, 15), { texto: "Cambiar periodo de pago", href: "/panel/empleados/15/editar?pestana=pago" });
  assert.deepEqual(arregloDe({ codigo: "periodo_formato", arreglo: "pago" }, 15).href, "/panel/empleados/15/editar?pestana=pago");
  assert.deepEqual(arregloDe({ codigo: "ingreso", arreglo: "trabajo" }, 15), { texto: "Corregir fecha de ingreso", href: "/panel/empleados/15/editar?pestana=trabajo" });
  assert.deepEqual(arregloDe({ codigo: "otra_nomina", arreglo: "nomina", id_periodo: 41 }, 15), { texto: "Abrir nómina #41", href: "/panel/nomina/41" });
  assert.deepEqual(arregloDe({ codigo: "baja", arreglo: "ficha" }, 15), { texto: "Ver ficha", href: "/panel/empleados/15" });
  assert.equal(arregloDe({ codigo: "otra_nomina", arreglo: "nomina" }, 15), null);
});

test("«recalcular» solo es botón cuando la nómina se puede recalcular (borrador)", () => {
  assert.equal(arregloDe({ codigo: "recalcular", arreglo: "recalcular" }, 15), null);
  assert.deepEqual(arregloDe({ codigo: "recalcular", arreglo: "recalcular" }, 15, { puedeRecalcular: true }), { texto: "Recalcular", recalcular: true });
});

test("qué hacer después de corregir, por estado", () => {
  assert.match(pasoSiguiente("borrador"), /recalcula/);
  assert.match(pasoSiguiente("por_autorizar"), /regresa la nómina a borrador/);
  assert.match(pasoSiguiente("autorizado"), /siguiente/);
  assert.equal(pasoSiguiente("cancelado"), "");
});

test("la lista se abre sola cuando quedaron fuera más de los que entraron", () => {
  assert.equal(abrirDeEntrada([{}, {}, {}], 1), true);
  assert.equal(abrirDeEntrada([{}], 10), false);
  assert.equal(abrirDeEntrada([], 0), false);
});
