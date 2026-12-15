// Pruebas de las reglas del detalle del empleado (29/11/2026, estilo ADAMIA): etiqueta de estado, datos fiscales que
// faltan, rostro, contrato por vencer o vencido y sin contrato vigente. node --test scripts/test-detalle-empleado.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { avisosEmpleado, faltanFiscales, fechaCorta, tieneRostro, tonoEstadoEmpleado, usaRostro } from "../src/lib/empleado/detalleEmpleado.mjs";

const COMPLETA = { estado: "Activo", rfc: "UNDP900502AB1", curp: "UNDP900502MDFRRR09", nss: "12345678901", metodo_chequeo: "ambos", descriptor_facial: [0.1] };
const claves = (l) => l.map((a) => a.clave);

test("etiqueta de estado", () => {
  assert.equal(tonoEstadoEmpleado("Activo"), "exito");
  assert.equal(tonoEstadoEmpleado("Baja"), "error");
  assert.equal(tonoEstadoEmpleado("Suspendido"), "aviso");
  assert.equal(tonoEstadoEmpleado("Inactivo"), "neutro");
  assert.equal(tonoEstadoEmpleado(null), "neutro");
});

test("datos fiscales que faltan (vacío o solo espacios)", () => {
  assert.deepEqual(faltanFiscales(COMPLETA), []);
  assert.deepEqual(faltanFiscales({ rfc: "", curp: "  ", nss: null }), ["RFC", "CURP", "NSS"]);
  assert.deepEqual(faltanFiscales({ ...COMPLETA, nss: "" }), ["NSS"]);
});

test("rostro: arreglo, texto JSON o bandera de la lista; el método «código» no lo pide", () => {
  assert.equal(tieneRostro({ descriptor_facial: [0.2] }), true);
  assert.equal(tieneRostro({ descriptor_facial: "[0.2]" }), true);
  assert.equal(tieneRostro({ descriptor_facial: "[]" }), false);
  assert.equal(tieneRostro({ descriptor_facial: "no es json" }), false);
  assert.equal(tieneRostro({ tiene_rostro: true }), true);
  assert.equal(usaRostro("codigo"), false);
  assert.equal(usaRostro("codigo_cara"), true);
  assert.equal(usaRostro(undefined), true);
});

test("sin avisos con todo en orden y contrato vigente lejos de vencer", () => {
  assert.deepEqual(avisosEmpleado({ empleado: COMPLETA, salario: { origen: "contrato" }, contrato: { estatus: "activo", fecha_fin: "2027-06-30" }, hoy: "2026-11-29" }), []);
  // Contrato indefinido (sin fecha de fin): tampoco.
  assert.deepEqual(avisosEmpleado({ empleado: COMPLETA, salario: { origen: "contrato" }, contrato: { estatus: "activo", fecha_fin: null }, hoy: "2026-11-29" }), []);
});

test("fiscales y rostro, con la pestaña a donde lleva «Completar»", () => {
  const l = avisosEmpleado({ empleado: { estado: "Activo", rfc: "", curp: "X", nss: "", metodo_chequeo: "facial", descriptor_facial: [] }, hoy: "2026-11-29" });
  assert.deepEqual(l.map((a) => [a.clave, a.tono, a.pestana, a.texto]), [
    ["fiscales", "aviso", "personal", "Faltan datos fiscales: RFC, NSS"],
    ["rostro", "aviso", "checador", "Sin rostro registrado"],
  ]);
  // Con el método «código» no se pide rostro.
  assert.deepEqual(claves(avisosEmpleado({ empleado: { ...COMPLETA, metodo_chequeo: "codigo", descriptor_facial: [] }, hoy: "2026-11-29" })), []);
});

test("contrato por vencer (≤ 30 días), hoy y vencido; terminado no avisa", () => {
  const con = (fecha_fin, estatus = "activo") => avisosEmpleado({ empleado: COMPLETA, salario: { origen: "contrato" }, contrato: { estatus, fecha_fin }, hoy: "2026-11-29" });
  assert.deepEqual(con("2026-12-20").map((a) => [a.tono, a.texto]), [["aviso", "El contrato vence en 21 días"]]);
  assert.deepEqual(con("2026-11-30").map((a) => a.texto), ["El contrato vence en 1 día"]);
  assert.deepEqual(con("2026-11-29").map((a) => a.texto), ["El contrato vence hoy"]);
  assert.deepEqual(con("2026-11-10").map((a) => [a.tono, a.texto]), [["error", "Contrato vencido el 10 nov 2026"]]);
  assert.deepEqual(con("2026-11-10", "terminado"), []);
  assert.deepEqual(con("2026-12-30"), []);
});

test("sin contrato vigente solo si el sueldo sale de la ficha; nada si no se pudo leer; nada de esto con baja", () => {
  assert.deepEqual(claves(avisosEmpleado({ empleado: COMPLETA, salario: { origen: "ficha" }, hoy: "2026-11-29" })), ["sin_contrato"]);
  assert.deepEqual(claves(avisosEmpleado({ empleado: COMPLETA, salario: null, hoy: "2026-11-29" })), []);
  const baja = { ...COMPLETA, estado: "Baja", descriptor_facial: [], rfc: "" };
  assert.deepEqual(claves(avisosEmpleado({ empleado: baja, salario: { origen: "ficha" }, contrato: { estatus: "activo", fecha_fin: "2026-11-01" }, hoy: "2026-11-29" })), ["fiscales"]);
});

test("fecha corta", () => {
  assert.equal(fechaCorta("2026-03-05"), "5 mar 2026");
  assert.equal(fechaCorta("2026-03-05T00:00:00.000Z"), "5 mar 2026");
  assert.equal(fechaCorta(null), null);
});
