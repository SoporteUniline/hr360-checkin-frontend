// Venta de timbres de nómina (src/lib/nomina/timbres.mjs). Puras, sin navegador. La autoridad del precio es el backend.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  avisoSaldo, cantidadConSigno, configVenta, cuentaPaquete, cuerpoCompra, debeEsperar, mensajeRegreso, pasoCantidad, revisarLogo,
  textoFaltan, totalCantidad, validarCantidad, validarMovimientoTimbres, validarPaquete, validarPrecio, esWebp,
} from "../src/lib/nomina/timbres.mjs";

const omision = configVenta({});

test("cantidad libre: de 100 en 100 con mínimo 100 por omisión; otra configuración del admin también", () => {
  assert.deepEqual(validarCantidad("500", omision), { ok: true, cantidad: 500 });
  assert.deepEqual(validarCantidad("1,000", omision), { ok: true, cantidad: 1000 });
  for (const v of ["150", "50", "0", "abc", "", "100.5", "100100"]) assert.equal(validarCantidad(v, omision).ok, false, v);
  const cfg = configVenta({ precio_con_iva: 1.5, minimo: 50, multiplo: 50 });
  assert.equal(validarCantidad(150, cfg).ok, true);
  assert.match(validarCantidad(120, cfg).error, /de 50 en 50/);
  assert.equal(pasoCantidad(500, 1, omision), 600);
  assert.equal(pasoCantidad(100, -1, omision), 100, "no baja del mínimo");
  assert.equal(pasoCantidad(100000, 1, omision), 100000, "no pasa del máximo");
});

test("total con IVA incluido como lo calcula el servidor, y el cuerpo de la compra lleva el total que se vio", () => {
  assert.deepEqual(totalCantidad(500, omision), { total: 580, subtotal: 500, iva: 80 });
  assert.equal(totalCantidad(150, configVenta({ precio_con_iva: 1.5 })).total, 225);
  assert.deepEqual(cuerpoCompra({ empresa: 7, cantidad: 500, cfg: omision }), { empresa: 7, cantidad: 500, total_mxn: 580 });
  assert.deepEqual(cuerpoCompra({ empresa: 7, paquete: { id: 3, total_mxn: 990 } }), { empresa: 7, id_paquete: 3, total_mxn: 990 });
});

test("saldo: aviso de menos de 50, sin timbres y cobro apagado", () => {
  assert.equal(avisoSaldo({ disponible: true, cobro_activo: true, saldo: 49 }).tono, "ambar");
  assert.equal(avisoSaldo({ disponible: true, cobro_activo: true, saldo: 0 }).tono, "rojo");
  assert.equal(avisoSaldo({ disponible: true, cobro_activo: true, saldo: 50 }), null);
  assert.match(avisoSaldo({ disponible: true, cobro_activo: false, saldo: 0 }).texto, /aún no está activo/);
  assert.equal(textoFaltan(3), "Te faltan 3 timbres");
  assert.equal(cantidadConSigno(-42), "−42");
  assert.equal(cantidadConSigno(500), "+500");
});

test("regreso de Stripe y espera de la confirmación", () => {
  assert.match(mensajeRegreso({ compra: "ok", folio: 9 }, "pagada").texto, /TIM-9/);
  assert.equal(mensajeRegreso({ compra: "cancelada" }).tono, "azul");
  assert.equal(debeEsperar({ compra: "ok" }, "abierta"), true);
  assert.equal(debeEsperar({ compra: "ok" }, "pagada"), false);
});

test("admin: precio mayor a 0, mínimo múltiplo del múltiplo; paquete con descuento y advertencia de costo", () => {
  assert.match(validarPrecio({ precio: "0", minimo: 100, multiplo: 100 }).error, /mayor a \$0/);
  assert.match(validarPrecio({ precio: "1.16", minimo: 150, multiplo: 100 }).error, /múltiplo de 100/);
  assert.deepEqual(validarPrecio({ precio: "$1.50", minimo: "50", multiplo: "50", libre: false }).datos, { precio_con_iva: 1.5, minimo: 50, multiplo: 50, cantidad_libre: false });
  assert.deepEqual(validarPaquete({ nombre: "Empresa", cantidad: "1,000", total: "990", etiqueta: "Más vendido" }).datos,
    { nombre: "Empresa", cantidad: 1000, precio_total_mxn: 990, etiqueta: "Más vendido", activo: true, orden: 0 });
  assert.match(validarPaquete({ nombre: "Gratis", cantidad: 100, total: 0 }).error, /mayor a \$0/);
  assert.deepEqual(cuentaPaquete({ cantidad: 1000, total: 990, precio: 1.16, costoFolio: 0.5 }), { porTimbre: 0.99, ahorro: 170, descuento: 14.7, debajoDelCosto: false });
  assert.equal(cuentaPaquete({ cantidad: 10000, total: 4000, precio: 1.16, costoFolio: 0.5 }).debajoDelCosto, true);
  assert.deepEqual(validarMovimientoTimbres({ tipo: "reembolso", cantidad: "20", motivo: "Devolución del pago" }).datos, { tipo: "reembolso", cantidad: -20, motivo: "Devolución del pago" });
  assert.match(validarMovimientoTimbres({ tipo: "regalo", cantidad: -5, motivo: "xxxxx" }).error, /positiva/);
});

test("logo: PNG, JPG o WebP de hasta 2 MB", () => {
  assert.equal(revisarLogo({ type: "image/png", name: "a.png", size: 1000 }), null);
  assert.match(revisarLogo({ type: "image/gif", name: "a.gif", size: 10 }), /PNG, JPG o WebP/);
  assert.match(revisarLogo({ type: "image/png", name: "a.png", size: 3 * 1024 * 1024 }), /2 MB/);
  assert.equal(esWebp({ type: "image/webp" }), true);
});
