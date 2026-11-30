// Timbrado de nómina: apoyos de las pantallas (src/lib/nomina/timbrado.mjs). Puras, sin navegador.
import { test } from "node:test";
import assert from "node:assert/strict";
import { accionesTimbre, agruparFaltantes, avance, estadoDe, mesTexto, revisarArchivosCsd, timbrePorRecibo, uuidCorto, vigenciaCsd, MOTIVOS } from "../src/lib/nomina/timbrado.mjs";

test("estado de cada recibo con su tono (sin timbre = «Sin timbrar»)", () => {
  assert.deepEqual(estadoDe(null), { texto: "Sin timbrar", tono: "neutro" });
  assert.deepEqual(estadoDe({ estado: "timbrado" }), { texto: "Timbrado", tono: "exito" });
  assert.equal(estadoDe({ estado: "error" }).tono, "error");
  assert.equal(estadoDe({ estado: "en_proceso" }).texto, "Timbrando…");
});

test("lo que falta: primero la empresa, luego cada persona por quién lo completa, con su enlace", () => {
  const g = agruparFaltantes({
    faltantes_empresa: [{ quien: "timbrado", campo: "csd", texto: "Sello digital (CSD)." }, { quien: "empresa", campo: "rfc", texto: "RFC." }],
    recibos: [
      { id_recibo: 21, id_empleado: 15, nombre: "Ana", faltantes: [{ quien: "ficha", texto: "Falta la CURP." }, { quien: "persona", texto: "Código postal fiscal." }] },
      { id_recibo: 22, id_empleado: 16, nombre: "Beto", faltantes: [{ quien: "ficha", texto: "NSS." }], timbre: { estado: "timbrado" } },
    ],
  });
  assert.deepEqual(g.map((x) => [x.titulo, x.enlace]), [
    ["Datos fiscales de la empresa", "/panel/nomina/configuracion"],
    ["Sello digital y datos para timbrar", "/panel/nomina/timbrado"],
    ["Ana · Ficha de la persona", "/panel/empleados"],
    ["Ana · Datos fiscales de la persona", "/panel/nomina/configuracion/personas/15"],
  ], "un recibo ya timbrado no se lista");
  assert.deepEqual(agruparFaltantes({}), []);
});

test("vigencia del CSD: sin cargar, vigente, por vencer (30 días) y vencido", () => {
  assert.equal(vigenciaCsd(null).texto, "Sin cargar");
  assert.equal(vigenciaCsd({ estado: "error", error: "La contraseña no abre la llave" }).detalle, "La contraseña no abre la llave");
  assert.deepEqual(vigenciaCsd({ estado: "cargado", vigencia_hasta: "2027-11-28T23:00:00", dias_para_vencer: 365 }), { tono: "exito", texto: "Vigente", detalle: "Vigente hasta el 28/11/2027." });
  assert.deepEqual(vigenciaCsd({ estado: "cargado", vigencia_hasta: "2026-12-20", dias_para_vencer: 1, por_vencer: true }).texto, "Vence en 1 día");
  assert.equal(vigenciaCsd({ estado: "cargado", vigencia_hasta: "2026-11-01", vencido: true }).tono, "error");
});

test("avance del lote en una frase y mes en palabras", () => {
  assert.equal(avance({ total: 4, timbrados: 2, pendientes: 1, errores: 1, cancelados: 0 }), "2 de 4 timbrados · 1 en proceso · 1 con error");
  assert.equal(avance({ total: 0 }), "No hay recibos en esta nómina.");
  assert.equal(mesTexto("2026-12"), "diciembre de 2026");
});

test("archivos del CSD: .cer, .key y contraseña", () => {
  assert.deepEqual(Object.keys(revisarArchivosCsd({})), ["cer", "key", "password"]);
  assert.deepEqual(revisarArchivosCsd({ cer: { name: "a.cer", size: 1500 }, key: { name: "a.key", size: 1300 }, password: "x" }), {});
  assert.match(revisarArchivosCsd({ cer: { name: "a.pdf", size: 1 }, key: { name: "a.key", size: 1 }, password: "x" }).cer, /\.cer/);
  assert.match(revisarArchivosCsd({ cer: { name: "a.cer", size: 1 }, key: { name: "a.key", size: 99999 }, password: "x" }).key, /pesa/);
});

test("acciones por estado y motivos del SAT (02 primero, el 01 sustituye)", () => {
  assert.deepEqual(accionesTimbre({ estado: "timbrado", tiene_xml: true }), { descargar: true, reenviar: true, cancelar: true, acuse: false, volverATimbrar: false });
  assert.deepEqual(accionesTimbre({ estado: "cancelado", tiene_acuse: true }), { descargar: true, reenviar: false, cancelar: false, acuse: true, volverATimbrar: true });
  assert.deepEqual(accionesTimbre({ estado: "error" }), { descargar: false, reenviar: false, cancelar: false, acuse: false, volverATimbrar: false });
  assert.deepEqual(MOTIVOS.map((m) => m.clave), ["02", "01", "03", "04"]);
});

test("«Mis recibos»: el timbre vigente de cada recibo", () => {
  const m = timbrePorRecibo([{ id: 1, id_recibo: 21, estado: "cancelado" }, { id: 2, id_recibo: 21, estado: "timbrado" }, { id: 3, id_recibo: 22, estado: "cancelado" }]);
  assert.equal(m.get(21).id, 2);
  assert.equal(m.get(22).estado, "cancelado");
  assert.equal(uuidCorto("AB12CD34-0000-4000-8000-000000000001"), "AB12CD34…0001");
});
