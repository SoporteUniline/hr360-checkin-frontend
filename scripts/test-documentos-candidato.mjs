// Documentos del candidato (18/12/2026): qué muestra Reclutamiento y cuándo se atenúa «Contratar».
import { test } from "node:test";
import assert from "node:assert/strict";
import { estadoDocumentos, urlWhatsappDocumentos } from "../src/lib/reclutamiento/documentosCandidato.mjs";

const base = { id: 9, fase: "documentos", estado: "en_proceso", obligatorios: { aprobados: 2, total: 6 }, por_revisar: 3, obligatorios_aprobados: false };

test("sin pedir: se puede pedir y Contratar no se bloquea", () => {
  const e = estadoDocumentos(null);
  assert.equal(e.tipo, "sin_pedir");
  assert.equal(e.bloqueaContratar, false);
});

test("pidiendo: resumen y Contratar atenuado hasta aprobar los obligatorios", () => {
  const e = estadoDocumentos(base);
  assert.equal(e.tipo, "pidiendo");
  assert.equal(e.resumen, "2 de 6 obligatorios aprobados · 3 por revisar");
  assert.equal(e.bloqueaContratar, true);
  assert.match(e.textoBloqueo, /Faltan 4 documentos obligatorios por aprobar/);
  const listo = estadoDocumentos({ ...base, obligatorios: { aprobados: 6, total: 6 }, por_revisar: 0, obligatorios_aprobados: true });
  assert.equal(listo.bloqueaContratar, false);
  assert.equal(listo.resumen, "6 de 6 obligatorios aprobados");
  assert.match(estadoDocumentos({ ...base, obligatorios: { aprobados: 5, total: 6 } }).textoBloqueo, /Falta 1 documento obligatorio por aprobar/);
});

test("descartado (cancelado) y ya en ingreso no bloquean Contratar", () => {
  assert.equal(estadoDocumentos({ ...base, estado: "cancelado" }).tipo, "cerrado");
  assert.equal(estadoDocumentos({ ...base, estado: "cancelado" }).bloqueaContratar, false);
  assert.equal(estadoDocumentos({ ...base, fase: "ingreso" }).tipo, "en_ingreso");
  assert.equal(estadoDocumentos({ ...base, fase: "ingreso" }).bloqueaContratar, false);
});

test("recordatorio por WhatsApp: número de 10 dígitos, saludo con su nombre y la liga", () => {
  const url = urlWhatsappDocumentos({ telefono: "55 5555 0123", nombre: "Mariana López", vacante: "Cajera", liga: "https://adamia.mx/ingreso/abc" });
  assert.ok(url.startsWith("https://wa.me/525555550123?text="));
  const texto = decodeURIComponent(url.split("text=")[1]);
  assert.match(texto, /^Hola Mariana,/);
  assert.match(texto, /Cajera/);
  assert.ok(texto.endsWith("https://adamia.mx/ingreso/abc"));
  assert.equal(urlWhatsappDocumentos({ telefono: "123", liga: "x" }), null);
});
