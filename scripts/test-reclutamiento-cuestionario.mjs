// Cuestionario único (OT-004 · F2b): escalas configurables, reglas de filtro con el editor del agente, validación rápida,
// límites y cuerpo del PUT. node --test scripts/test-reclutamiento-cuestionario.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "../src/lib/reclutamiento/cuestionario.mjs";

test("escala: símbolos por estilo, caritas repartidas en 3 niveles, estrellas que se llenan", () => {
  const caritas = { estilo: "caritas", niveles: 3, etiquetas: ["Mal", "Regular", "Bien"] };
  assert.deepEqual([1, 2, 3].map((i) => C.simbolo(caritas, i)), ["😞", "😐", "😄"]);
  const estrellas = C.escalaNueva("estrellas", 5);
  assert.deepEqual([1, 2, 3, 4, 5].map((i) => C.simbolo(estrellas, i, 3)).join(""), "★★★☆☆");
  assert.equal(C.simbolo({ estilo: "numeros", niveles: 10 }, 7), "7");
  assert.equal(C.simbolo({ estilo: "etiquetas", niveles: 2, etiquetas: ["No", "Sí"] }, 2), "Sí");
  assert.equal(C.resumenEscala(caritas), "Caritas · 3 niveles");
});

test("escala: cambiar niveles conserva nombres escritos y completa; validación 2–10 y nombres", () => {
  const propia = { estilo: "puntos", niveles: 3, etiquetas: ["Nada", "Algo", "Mucho"], id_escala: 4 };
  assert.deepEqual(C.cambiarNiveles(propia, 4), { estilo: "puntos", niveles: 4, etiquetas: ["Nada", "Algo", "Mucho", "Excelente"], id_escala: null });
  assert.deepEqual(C.cambiarNiveles(C.escalaNueva("puntos", 5), 3).etiquetas, ["Bajo", "Medio", "Alto"], "si no las tocó, usa las de ese número");
  assert.equal(C.cambiarNiveles(propia, 40).niveles, 10);
  assert.equal(C.errorEscala(propia), "");
  assert.match(C.errorEscala({ ...propia, etiquetas: ["a", "", "c"] }), /nombre de cada nivel/);
  assert.match(C.errorEscala({ ...propia, etiquetas: ["Bien", "bién", "x"] }), /mismo nombre/);
});

test("regla de filtro: ida y vuelta con el editor del agente (sí/no y número)", () => {
  const p = { tipo: "si_no", regla: { descartan: ["No"], alertan: null } };
  const f = C.reglaAFormulario(p);
  assert.deepEqual(f.opciones.map((o) => [o.texto, o.efecto]), [["Sí", "ok"], ["No", "descarta"]]);
  assert.deepEqual(C.reglaDesdeFormulario(f).regla, { descartan: ["No"], alertan: null });
  const n = C.reglaAFormulario({ tipo: "numero", regla: { descartan: { min: 18 }, alertan: null } });
  assert.deepEqual(C.reglaDesdeFormulario({ ...n, alerta: { min: "", max: "60" } }).regla, { descartan: { min: 18 }, alertan: { max: 60 } });
  assert.match(C.reglaDesdeFormulario({ ...f, opciones: f.opciones.map((o) => ({ ...o, efecto: "descarta" })) }).error, /dejar pasar/);
  assert.equal(C.resumenRegla({ descartan: ["No"], alertan: { min: 18 } }), "Descarta si «No» · Alerta si menos de 18");
});

test("validación rápida: dónde, archivo en página, varias por WhatsApp, opciones, filtro de texto, escala", () => {
  const p = { ...C.preguntaNueva(), texto: "¿Licencia?" };
  assert.equal(C.errorPregunta(p), "");
  assert.match(C.errorPregunta({ ...p, en_pagina: false }), /dónde/);
  assert.match(C.errorPregunta({ ...p, tipo: "archivo" }), /currículum/);
  assert.match(C.errorPregunta({ ...p, tipo: "varias", opciones: ["a", "b"], en_whatsapp: true }), /WhatsApp/);
  assert.match(C.errorPregunta({ ...p, tipo: "opciones", opciones: ["a", "A"] }), /repetidas/);
  assert.match(C.errorPregunta({ ...p, tipo: "opciones", opciones: Array.from({ length: 11 }, (_, i) => `o${i}`), en_whatsapp: true }), /10 opciones/);
  assert.match(C.errorPregunta({ ...p, uso: "filtro" }), /pueden filtrar/);
  assert.match(C.errorPregunta({ ...p, uso: "criterio", escala: { estilo: "x", niveles: 3, etiquetas: [] } }), /estilo/);
});

test("cambiar tipo y uso limpian lo que ya no aplica", () => {
  const p = { ...C.preguntaNueva(), texto: "x", tipo: "si_no", en_whatsapp: true, uso: "filtro", regla: { descartan: ["No"] } };
  const texto = C.cambiarTipo(p, "texto");
  assert.deepEqual([texto.uso, texto.regla], ["dato", null]);
  assert.deepEqual(C.cambiarTipo(p, "opciones").opciones, ["", ""]);
  assert.equal(C.cambiarTipo(p, "archivo").en_pagina, false);
  assert.equal(C.cambiarTipo({ ...p, en_pagina: false }, "varias").en_whatsapp, false);
  const calificar = C.cambiarUso(p, "criterio");
  assert.deepEqual([calificar.regla, calificar.escala.estilo, calificar.escala.niveles], [null, "estrellas", 5]);
  assert.equal(C.cambiarUso({ ...p, uso: "dato", obligatoria: false }, "filtro").obligatoria, true);
});

test("límites, mover y cuerpo del PUT (sin texto de WhatsApp si no va por WhatsApp)", () => {
  const filtros = Array.from({ length: 9 }, (_, i) => ({ en_whatsapp: true, uso: "filtro", texto: `F${i}` }));
  assert.match(C.errorLimites(filtros), /8 preguntas de filtro/);
  assert.deepEqual(C.conteos([{ en_pagina: true }, { en_whatsapp: true, uso: "filtro" }]), { total: 2, pagina: 1, whatsapp: 1, filtros: 1 });
  assert.deepEqual(C.mover([1, 2, 3], 2, 1), [1, 2, 3]);
  assert.deepEqual(C.mover([1, 2, 3], 1, -1), [2, 1, 3]);
  const cuerpo = C.aCuerpo({ ...C.preguntaNueva(), id: 9, texto: " ¿Zona? ", texto_whatsapp: "¿En qué zona vives?", que_buscar: "x", escala: C.escalaNueva() });
  assert.deepEqual(cuerpo, { id: 9, texto: "¿Zona?", texto_whatsapp: null, tipo: "texto", opciones: null, obligatoria: false, en_pagina: true,
    en_whatsapp: false, en_entrevista: false, uso: "dato", regla: null, que_buscar: null, escala: null, agente_sugiere: false });
  assert.equal(C.copiaDe({ ...C.preguntaNueva(), id: 9, texto: "a" }).id, null);
});

test("sugerencia de la IA (formulario del agente) → pregunta por WhatsApp con su regla", () => {
  const s = { id: null, texto: "¿Tienes licencia?", tipo: "si_no", uso: "filtro", opciones: [{ clave: "a", texto: "Sí", efecto: "ok" }, { clave: "b", texto: "No", efecto: "descarta" }], descarta: { min: "", max: "" }, alerta: { min: "", max: "" } };
  const p = C.desdeSugerencia(s);
  assert.deepEqual([p.texto, p.tipo, p.en_pagina, p.en_whatsapp, p.uso, p.regla], ["¿Tienes licencia?", "si_no", false, true, "filtro", { descartan: ["No"], alertan: null }]);
});
