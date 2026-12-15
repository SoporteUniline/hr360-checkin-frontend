// Cobranza de ADAMIA (18/01/2027) · reglas puras del navegador: quién ve la franja, ámbar/roja/info, cerrar por hoy con
// localStorage que falla, archivos de comprobante, situación y pago de «Por cobrar», último aviso, WhatsApp y CSV.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CLAVE_CERRADA, cerradaHoy, cerrarPorHoy, csvCartera, dineroCorto, enlaceWhatsapp, fechaLarga, franja, hoyCDMX, revisarArchivo, situacionFila, textoPago,
  textoUltimoAviso, veFranja,
} from "../src/lib/cobranza/reglas.mjs";

test("solo el dueño ve la franja (ni usuarios con acceso ni empleados ni Admin)", () => {
  assert.equal(veFranja({ tipo_usuario: "Recruiter" }), true);
  assert.equal(veFranja({ tipo_usuario: "Recruiter", esAcceso: true }), false);
  assert.equal(veFranja({ tipo_usuario: "Empleado", esEmpleado: true }), false);
  assert.equal(veFranja({ tipo_usuario: "Admin" }), false);
  assert.equal(veFranja(null), false);
});

test("franja ámbar: una factura por vencer → Pagar con su enlace", () => {
  const f = franja({ nivel: "por_vencer", saldo: 2340, saldo_vencido: 0, facturas_pendientes: 1, facturas_vencidas: 0, proximo_vencimiento: "2026-12-08", enlace_pago: "https://pay/1", factura_mas_vieja: { periodo: "Diciembre 2026" } });
  assert.equal(f.tono, "ambar");
  assert.equal(f.titulo, "Tienes una factura de $2,340 por pagar");
  assert.equal(f.detalle, "Diciembre 2026 · vence el martes 8 de diciembre");
  assert.equal(f.enlacePago, "https://pay/1");
});

test("franja roja: vencida con la fecha de suspensión de la regla real; con varias, sin enlace directo", () => {
  const f = franja({ nivel: "vencida", saldo: 4620, saldo_vencido: 2280, facturas_pendientes: 2, facturas_vencidas: 1, meses_con_saldo: 2, suspension_estimada: "2027-01-01", enlace_pago: null, factura_mas_vieja: { periodo: "Noviembre 2026" } });
  assert.equal(f.tono, "roja");
  assert.equal(f.titulo, "Tu factura de noviembre está vencida · $2,280");
  assert.match(f.detalle, /se suspende el 1 de enero\./);
  assert.equal(f.montoPagar, 4620);
  assert.equal(f.enlacePago, null);
  const una = franja({ nivel: "vencida", saldo: 2280, saldo_vencido: 2280, facturas_pendientes: 1, facturas_vencidas: 1, meses_con_saldo: 1, suspension_estimada: "2027-01-01", factura_mas_vieja: { periodo: "Noviembre 2026" } });
  assert.match(una.detalle, /Si se junta con la siguiente mensualidad sin pagar/);
});

test("comprobante en revisión: «Recibimos tu comprobante»; al corriente y suspendida: nada", () => {
  assert.equal(franja({ nivel: "ninguno", saldo: 0 }), null);
  assert.equal(franja({ nivel: "suspendida", saldo: 100 }), null);
  const f = franja({ nivel: "ninguno", saldo: 0, comprobante_en_revision: { id: 1 } });
  assert.equal(f.tono, "info");
  assert.match(f.titulo, /Recibimos tu comprobante/);
});

test("cerrar por hoy: guarda el día; si localStorage falla, no truena y se vuelve a mostrar", () => {
  const mapa = new Map();
  const almacen = { getItem: (k) => mapa.get(k) ?? null, setItem: (k, v) => mapa.set(k, v) };
  assert.equal(cerradaHoy(almacen, "2026-12-05"), false);
  cerrarPorHoy(almacen, "2026-12-05");
  assert.equal(mapa.get(CLAVE_CERRADA), "2026-12-05");
  assert.equal(cerradaHoy(almacen, "2026-12-05"), true);
  assert.equal(cerradaHoy(almacen, "2026-12-06"), false, "vuelve al día siguiente");
  const roto = { getItem: () => { throw new Error("bloqueado"); }, setItem: () => { throw new Error("bloqueado"); } };
  assert.doesNotThrow(() => cerrarPorHoy(roto));
  assert.equal(cerradaHoy(roto), false);
  assert.match(hoyCDMX(new Date("2026-12-11T05:30:00Z")), /2026-12-10/);
});

test("archivo del comprobante: imagen o PDF de hasta 8 MB", () => {
  assert.equal(revisarArchivo({ type: "image/png", size: 1000 }), null);
  assert.equal(revisarArchivo({ type: "application/pdf", size: 1000 }), null);
  assert.match(revisarArchivo({ type: "image/svg+xml", size: 100 }), /foto/);
  assert.match(revisarArchivo({ type: "text/html", size: 100 }), /foto/);
  assert.match(revisarArchivo({ type: "image/jpeg", size: 9 * 1024 * 1024 }), /8 MB/);
  assert.match(revisarArchivo(null), /Adjunta/);
});

test("Por cobrar: situación, pago (con domiciliación), último aviso, WhatsApp y CSV", () => {
  const fila = { empresa: "Ferretería del Centro", situacion: "por_suspender", situacion_base: "por_suspender", suspension_estimada: "2027-01-01", atraso_dias: 38, saldo: 4620,
    facturas: [{ mes: "nov" }, { mes: "dic" }], forma_pago: "enlace", ultimo_aviso: { tipo: "vencida", canal: "correo", creado_en: "2026-12-09 09:02:00" } };
  assert.deepEqual(situacionFila(fila), { texto: "Se suspende el 1/ene", tono: "error" });
  assert.deepEqual(situacionFila({ ...fila, situacion: "comprobante" }), { texto: "Comprobante por revisar", tono: "exito" });
  assert.equal(situacionFila({ situacion: "por_vencer", situacion_base: "por_vencer", proximo_vencimiento: "2026-12-08" }).texto, "Vence el 8/dic");
  assert.equal(textoPago(fila), "Enlace");
  assert.equal(textoPago({ ...fila, domiciliacion: { activa: true, ultimo_cargo_fallo: true } }), "Domiciliado · cargo falló");
  assert.equal(textoUltimoAviso(fila.ultimo_aviso, "2026-12-10"), "Correo al vencer ayer");
  assert.equal(textoUltimoAviso(null), "—");
  assert.equal(enlaceWhatsapp("+52 317 123 4567", "Hola & adiós"), "https://wa.me/523171234567?text=Hola%20%26%20adi%C3%B3s");
  const csv = csvCartera([{ ...fila, empresa: "=HYPERLINK(\"x\")" }]);
  assert.match(csv, /^Empresa,Situación/);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/, "sin fórmulas de Excel");
  assert.equal(dineroCorto(2340), "$2,340");
  assert.equal(dineroCorto(2340.5), "$2,340.50");
  assert.equal(fechaLarga("2027-01-01", { anio: false }), "1 de enero");
});
