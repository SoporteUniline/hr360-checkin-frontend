// INC-016: el borrador de una cotización se guarda con «Con IVA» y el descuento general que eligió el administrador.
// Uso: node --test scripts/test-cotizaciones-cuerpo.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { cuerpoCotizacion } from "../src/lib/cotizaciones/cuerpo.mjs";
import { calcularTotales } from "../src/lib/cotizaciones/totales.mjs";

const base = {
  cliente: { nombre: "Ana", empresa: "Transportes Sur", correo: "ana@ejemplo.mx", telefono: "" },
  items: [{ concepto: "Plan anual", descripcion: "", cantidad: 1, precio: 10000, descuento: 0 }],
  estilo: "moderna", asunto: "Cotización", mensaje: "Hola", boton: { texto: "", url: "" }, vence: "", moneda: "MXN",
  asesor: "Laura", adjuntos: [],
};

test("sin IVA y con descuento general: viajan al servidor (antes el borrador los perdía)", () => {
  const c = cuerpoCotizacion({ ...base, conIva: false, descuentoGeneral: "1000" });
  assert.equal(c.con_iva, false);
  assert.equal(c.descuento_general, 1000);
  assert.equal(c.vence, null);
  // Con esos datos el total es el mismo que ve el administrador en pantalla.
  assert.equal(calcularTotales(c.conceptos, { conIva: c.con_iva, descuentoGeneral: c.descuento_general }).total, 9000);
});

test("valores por omisión: con IVA y sin descuento general; un descuento vacío o inválido es 0", () => {
  const c = cuerpoCotizacion({ ...base, conIva: true, descuentoGeneral: "" });
  assert.deepEqual([c.con_iva, c.descuento_general], [true, 0]);
  assert.equal(cuerpoCotizacion({ ...base, descuentoGeneral: "abc" }).descuento_general, 0);
  assert.equal(cuerpoCotizacion({ ...base }).con_iva, true);
});

test("INC-COTIZACION-002: el id del borrador viaja solo si es válido", () => {
  assert.equal(cuerpoCotizacion({ ...base, id: 7 }).id, 7);
  for (const id of [null, undefined, 0, -1, "7", 1.5]) assert.equal("id" in cuerpoCotizacion({ ...base, id }), false, String(id));
});
