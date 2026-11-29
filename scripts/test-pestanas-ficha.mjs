// Pruebas de las pestañas del formulario del empleado (29/11/2026, estilo ADAMIA): qué pestaña tiene errores, cuántos,
// a cuál se salta al guardar y el campo al que va el foco. node --test scripts/test-pestanas-ficha.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  PESTANAS_FICHA, CAMPOS_POR_PESTANA, erroresPorPestana, primeraPestanaConError, primerCampoConError, pestanaDeCampo, pestanaValida,
} from "../src/lib/empleado/pestanasFicha.mjs";

const err = (m = "x") => ({ message: m });

test("cada campo vive en una sola pestaña", () => {
  const todos = Object.values(CAMPOS_POR_PESTANA).flat();
  assert.equal(new Set(todos).size, todos.length);
  assert.equal(pestanaDeCampo("puesto"), "trabajo");
  assert.equal(pestanaDeCampo("nip"), "checador");
  assert.equal(pestanaDeCampo("numero_cuenta"), "pago");
  assert.equal(pestanaDeCampo("no_existe"), null);
});

test("cuenta errores por pestaña (un arreglo cuenta 1)", () => {
  const e = { nombre: err(), correo: err(), sucursal: err(), periodo_pago: err(), horarios: [undefined, { entrada: err() }] };
  assert.deepEqual(erroresPorPestana(e), { personal: 2, trabajo: 2, pago: 1 });
  assert.deepEqual(erroresPorPestana({}), {});
  assert.deepEqual(erroresPorPestana(null), {});
});

test("salta a la PRIMERA pestaña con error en el orden de la pantalla, no la del primer error del esquema", () => {
  // El esquema pone «periodo_pago» antes de que se toque «nombre»: aun así va a Personal.
  assert.equal(primeraPestanaConError({ periodo_pago: err(), nombre: err() }), "personal");
  assert.equal(primeraPestanaConError({ forma_pago: err(), sucursal: err() }), "trabajo");
  assert.equal(primeraPestanaConError({ forma_pago: err() }), "pago");
  assert.equal(primeraPestanaConError({}), null);
});

test("campos personalizados: cuentan en la pestaña donde se pintan", () => {
  const campos = [{ id: 4, pestana: "nomina" }, { id: 5, pestana: "personales" }, { id: 6 }];
  assert.deepEqual(erroresPorPestana({ campos_personalizados: { 4: err(), 6: err() } }, campos), { pago: 1, trabajo: 1 });
  assert.equal(primeraPestanaConError({ campos_personalizados: { 4: err(), 5: err() } }, campos), "personal");
});

test("foco: el primer campo con error de la pestaña, en el orden en que se pinta", () => {
  assert.equal(primerCampoConError({ correo: err(), apellido_paterno: err() }, "personal"), "apellido_paterno");
  assert.equal(primerCampoConError({ puesto: err(), sucursal: err() }, "trabajo"), "sucursal");
  assert.equal(primerCampoConError({ nombre: err() }, "pago"), null);
});

test("?pestana= solo acepta pestañas que existen", () => {
  assert.deepEqual(PESTANAS_FICHA.map((p) => p.clave), ["personal", "trabajo", "checador", "pago", "documentos"]);
  assert.equal(pestanaValida("pago"), "pago");
  assert.equal(pestanaValida("cualquiera"), "personal");
  assert.equal(pestanaValida(undefined), "personal");
});
