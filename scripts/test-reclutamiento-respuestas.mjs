// Respuestas del cuestionario en la ficha del candidato (OT-004 · F2c, 18/12/2026): agrupar por pregunta en el orden del
// cuestionario, textos de valor, origen y corrección, cuándo se pide motivo y la entrada del diálogo «Corregir respuesta».
import test from "node:test";
import assert from "node:assert/strict";
import {
  agrupar, textoValor, textoOrigen, textoCorreccion, pideMotivo, entradaInicial, aValor, errorEntrada, pendienteEn,
} from "../src/lib/reclutamiento/respuestasCuestionario.mjs";

const q = (id, texto, tipo, extra = {}) => ({ id, texto, tipo, opciones: null, uso: "dato", escala: null, en_pagina: true, en_whatsapp: false, en_entrevista: false, version: 1, activa: true, ...extra });
const r = (id, id_pregunta, valor, extra = {}) => ({ id, id_pregunta, valor, origen: "pagina", version: 1, texto_pregunta: "", corregida: null, historial: [], calificacion: null, ...extra });

test("agrupar: en el orden del cuestionario, con sus respuestas y las pendientes vacías", () => {
  const preguntas = [q(1, "Licencia", "si_no"), q(2, "Zona", "texto"), q(3, "Turno", "opciones")];
  const g = agrupar(preguntas, [r(10, 2, "Centro"), r(11, 1, "Sí"), r(12, 1, "No", { origen: "whatsapp" })]);
  assert.deepEqual(g.map((x) => [x.pregunta.id, x.respuestas.map((y) => y.id)]), [[1, [11, 12]], [2, [10]], [3, []]]);
  assert.deepEqual(agrupar(preguntas, []).map((x) => x.respuestas.length), [0, 0, 0]);
});

test("textos: valor por tipo, origen y corrección", () => {
  assert.equal(textoValor(["A", "B"]), "A, B");
  assert.equal(textoValor(1500), "1,500");
  assert.equal(textoValor(null), "Sin respuesta escrita");
  assert.equal(textoValor("2026-02-03", "fecha"), "3 feb 2026");
  assert.equal(textoOrigen("pagina"), "Página");
  assert.equal(textoOrigen("whatsapp"), "Asistente de WhatsApp");
  assert.equal(textoOrigen("formulario"), "Formulario por enlace");
  assert.equal(textoOrigen("rh"), "Anotada por RH");
  const c = textoCorreccion(r(1, 1, "Sí", { origen: "whatsapp", corregida: { por: "Rita RH", valor_original: "No", origen_original: "whatsapp" } }));
  assert.equal(c, "Corregida por Rita RH · el asistente había anotado «No»");
  assert.equal(textoCorreccion(r(1, 1, "Norte", { corregida: { por: "Rita", valor_original: "Centro", origen_original: "pagina" } })), "Corregida por Rita · en la página había contestado «Centro»");
  assert.equal(textoCorreccion(r(1, 1, "x")), "");
});

test("motivo: lo del candidato o del asistente lo pide; lo anotado por RH no", () => {
  assert.equal(pideMotivo(r(1, 1, "x", { origen: "pagina" })), true);
  assert.equal(pideMotivo(r(1, 1, "x", { origen: "whatsapp" })), true);
  assert.equal(pideMotivo(r(1, 1, "x", { origen: "rh" })), false);
  assert.equal(pideMotivo(r(1, 1, "x", { origen: "rh", corregida: { por: "a" } })), true);
  assert.equal(pideMotivo(null), false);
});

test("entrada del diálogo: valor inicial, conversión y errores por tipo", () => {
  assert.equal(entradaInicial(q(1, "a", "varias", { opciones: ["A", "B"] }), r(1, 1, ["B"])).join(), "B");
  assert.equal(entradaInicial(q(1, "a", "numero"), r(1, 1, 3)), "3");
  assert.equal(entradaInicial(q(1, "a", "texto"), null), "");
  assert.equal(aValor(q(1, "a", "numero"), "1500"), 1500);
  assert.deepEqual(aValor(q(1, "a", "varias"), ["A"]), ["A"]);
  assert.equal(aValor(q(1, "a", "texto"), "  hola "), "hola");
  assert.equal(errorEntrada(q(1, "a", "numero"), "x"), "Escribe un número.");
  assert.equal(errorEntrada(q(1, "a", "texto"), "  "), "Escribe la respuesta.");
  assert.equal(errorEntrada(q(1, "a", "varias"), []), "Escribe la respuesta.");
  assert.equal(errorEntrada(q(1, "a", "texto"), "ok"), "");
});

test("pendiente: dice dónde se pregunta", () => {
  assert.equal(pendienteEn(q(1, "a", "texto", { en_pagina: true, en_whatsapp: true })), "Pendiente · se pregunta en la página y en WhatsApp");
  assert.equal(pendienteEn(q(1, "a", "texto", { en_pagina: false, en_entrevista: true })), "Pendiente · se pregunta en la entrevista");
  assert.equal(pendienteEn(q(1, "a", "texto", { en_pagina: false, activa: false })), "Ya no se pregunta");
});
