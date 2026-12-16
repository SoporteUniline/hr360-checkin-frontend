// Cupones desde Administración (17/12/2026): reglas de presentación de src/lib/precios/cupones.mjs.
// Uso: node --test scripts/test-cupones-empresa.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { etiquetaRegla, notaPeriodo, textoPeriodo, textoVigencia, totalesVista, validarExcepcion } from "../src/lib/precios/cupones.mjs";

const vista = { fecha_inicio: "2026-12-16", fecha_fin: "2027-01-16", cupon: { duracion: "meses", para: "nuevas" } };

test("periodos: mes completo y parcial", () => {
  assert.equal(textoPeriodo("2027-01-01", "2027-01-31"), "Enero 2027");
  assert.equal(textoPeriodo("2027-02-01", "2027-02-28"), "Febrero 2027");
  assert.equal(textoPeriodo("2026-12-16", "2026-12-31"), "16 al 31 dic 2026");
});

test("qué pasa en cada periodo (fin exclusivo del cupón)", () => {
  assert.equal(notaPeriodo({ tipo: "emitida" }, vista), "Ya emitida: el cupón no la modifica");
  assert.equal(notaPeriodo({ tipo: "futuro", periodo_inicio: "2027-01-01", periodo_fin: "2027-01-31", original: 720, descuento: 348.39 }, vista), "Descuento del 1 al 15 de enero");
  assert.equal(notaPeriodo({ tipo: "futuro", periodo_inicio: "2027-02-01", periodo_fin: "2027-02-28", original: 720, descuento: 0 }, vista), "El cupón ya terminó");
  assert.equal(notaPeriodo({ tipo: "futuro", periodo_inicio: "2027-01-01", periodo_fin: "2027-01-31", original: 720, descuento: 720 }, { fecha_fin: "2027-03-01" }), "Gratis todo el mes");
  assert.equal(notaPeriodo({ tipo: "futuro", periodo_inicio: "2027-01-01", periodo_fin: "2027-01-31", original: 720, descuento: 72 }, { fecha_fin: null }), "Con descuento");
});

test("totales sin errores de redondeo", () => {
  const t = totalesVista([{ original: 371.61, descuento: 0, final: 371.61 }, { original: 720, descuento: 348.39, final: 371.61 }, { original: 720, descuento: 0, final: 720 }]);
  assert.deepEqual(t, { original: 1811.61, descuento: 348.39, final: 1463.22 });
});

test("píldora de la regla", () => {
  assert.deepEqual(etiquetaRegla({ regla: { cumple: true, razones: [] } }), { tono: "exito", texto: "Cumple la regla: empresa nueva" });
  assert.equal(etiquetaRegla({ regla: { cumple: false, razones: [{ clave: "ya_pago" }, { clave: "ya_tuvo_promocion" }] } }).texto, "No cumple: ya pagó");
  assert.equal(etiquetaRegla({ regla: { cumple: false, razones: [{ clave: "ya_tuvo_promocion" }] } }).texto, "No cumple: ya tuvo una promoción");
  assert.equal(etiquetaRegla({ regla: { cumple: true, no_aplica: true }, cupon: { para: "todas" } }).tono, "neutro");
});

test("vigencia y excepción", () => {
  assert.equal(textoVigencia(vista), "16/12/2026 → 16/01/2027");
  assert.equal(textoVigencia({ fecha_inicio: "2026-12-16", fecha_fin: null, cupon: { duracion: "siempre" } }), "16/12/2026 → sin fecha fin");
  assert.equal(validarExcepcion({ motivo: "corto", confirmo: true }).campo, "motivo");
  assert.equal(validarExcepcion({ motivo: "Compensación por falla", confirmo: false }).campo, "confirmo");
  assert.equal(validarExcepcion({ motivo: "x".repeat(301), confirmo: true }).campo, "motivo");
  assert.equal(validarExcepcion({ motivo: "  Compensación por falla  ", confirmo: true }), null);
});
