// Candidatos en el servidor (F1 · OT-003): dirección de la consulta, traducción de la respuesta y «mover varios».
import test from "node:test";
import assert from "node:assert/strict";
import { FILTROS_INICIALES } from "../src/lib/reclutamiento/regreso.mjs";
import { rutaCandidatos, aListaCandidatos, accionDeFila, separarSeleccion, resumenMovidos } from "../src/lib/reclutamiento/candidatos.mjs";

const f = (extra = {}) => ({ ...FILTROS_INICIALES, ...extra });

test("la consulta lleva los filtros con los nombres del servidor; sin empresa no se pide nada", () => {
  assert.equal(rutaCandidatos(null, f()), null);
  assert.equal(rutaCandidatos(7, f()), "/reclutamiento/panel/postulaciones?empresa=7&orden=recientes&pagina=1&por_pagina=25");
  const url = new URL(rutaCandidatos(7, f({ stages: ["offer", "hired"], origin: "whatsapp", search: " ana ", days: "30", sort: "activity", page: 3, limit: 50, vacancy: "9" }), {}), "http://x");
  assert.equal(url.searchParams.get("etapa"), "oferta,contratado");
  assert.equal(url.searchParams.get("origen"), "whatsapp");
  assert.equal(url.searchParams.get("q"), "ana");
  assert.equal(url.searchParams.get("dias"), "30");
  assert.equal(url.searchParams.get("orden"), "actividad");
  assert.equal(url.searchParams.get("pagina"), "3");
  assert.equal(url.searchParams.get("por_pagina"), "50");
  assert.equal(url.searchParams.get("vacante"), "9");
});

test("la pestaña de la vacante manda sobre el filtro; Kanban pide la primera página de 100", () => {
  const url = new URL(rutaCandidatos(7, f({ vacancy: "9", page: 4 }), { vacanteFija: "3", kanban: true }), "http://x");
  assert.equal(url.searchParams.get("vacante"), "3");
  assert.equal(url.searchParams.get("pagina"), "1");
  assert.equal(url.searchParams.get("por_pagina"), "100");
});

test("la respuesta se traduce al modelo de las pantallas, también WhatsApp sin proceso", () => {
  const r = aListaCandidatos({
    datos: [
      { id: 101, id_vacante: 1, nombre: "Ana", etapa: "revision", origen: "web", titulo_vacante: "Chofer", ultima_actividad: "2026-12-10T09:00:00-06:00", recibida_en: "2026-12-01T09:00:00-06:00", contratacion: {} },
      { id: "wa-32", id_vacante: 1, nombre: "Diana", sin_proceso: true, etapa: "revision", calificacion: "califica", origen: "whatsapp", titulo_vacante: "Chofer", recibida_en: "2026-12-07T09:00:00-06:00", ultima_actividad: "2026-12-07T09:00:00-06:00" },
    ],
    total: 2, pagina: 1, por_pagina: 25,
    conteos_por_etapa: { nuevo: 0, revision: 2, entrevista: 0, documentos: 0, oferta: 0, contratado: 0, descartado: 0 },
  });
  assert.equal(r.total, 2);
  assert.equal(r.counts.review, 2);
  assert.equal(r.counts.new, 0);
  assert.deepEqual(r.rows.map((c) => [c.id, c.stage, c.readOnly, c.vacancyTitle]), [["101", "review", false, "Chofer"], ["wa-32", "review", true, "Chofer"]]);
  assert.equal(r.rows[0].lastActivity, "2026-12-10T09:00:00-06:00");
});

test("botón de la fila según la etapa", () => {
  assert.deepEqual(accionDeFila({ stage: "offer" }), { texto: "Contratar", tab: "hiring", primaria: true });
  assert.equal(accionDeFila({ stage: "hired" }).texto, "Ver ingreso");
  assert.equal(accionDeFila({ stage: "review" }).texto, "Abrir");
  assert.equal(accionDeFila({ stage: "new", readOnly: true }).texto, "Ver");
});

test("mover varios: WhatsApp sin proceso se omite antes de ir al servidor", () => {
  const sel = new Map([["101", { id: "101", stage: "new" }], ["wa-3", { id: "wa-3", readOnly: true }]]);
  const r = separarSeleccion(sel);
  assert.deepEqual(r.ids, [101]);
  assert.deepEqual(r.omitidos.map((o) => [o.id, o.razon]), [["wa-3", "sin_proceso"]]);
});

test("resumen de mover varios: cuántos y por qué se omitieron, con nombres", () => {
  const nombres = new Map([["104", "Dora"], ["101", "Ana"], ["102", "Bruno"]]);
  const r = resumenMovidos({ movidos: [1, 2, 3], omitidos: [{ id: 104, razon: "ya_contratada" }, { id: 101, razon: "misma_etapa" }, { id: 102, razon: "misma_etapa" }, { id: 9, razon: "raro" }] }, "En revisión", nombres);
  assert.equal(r.titulo, "3 movidos a En revisión");
  assert.deepEqual(r.detalles, ["1 ya fue contratada: Dora", "2 ya estaban en esa etapa: Ana, Bruno", "1 cambió mientras se movía"]);
  assert.equal(resumenMovidos({ movidos: [], omitidos: [] }, "Oferta").titulo, "Ninguno se movió a Oferta");
  assert.equal(resumenMovidos({ movidos: [5] }, "Oferta").titulo, "1 movido a Oferta");
});

test("direcciones de antes: Selección → Kanban y Contrataciones → Oferta y Contratados, con sus filtros", async () => {
  const { redirigirACandidatos } = await import("../src/lib/reclutamiento/redirecciones.mjs");
  assert.equal(redirigirACandidatos("seleccion", {}), "/panel/reclutamiento/candidatos?vista=kanban");
  assert.equal(redirigirACandidatos("seleccion", { vacante: "4", q: "ana" }), "/panel/reclutamiento/candidatos?vacante=4&q=ana&vista=kanban");
  assert.equal(redirigirACandidatos("contrataciones", {}), "/panel/reclutamiento/candidatos?etapa=offer%2Chired");
  assert.equal(redirigirACandidatos("contrataciones", { etapa: "hired", dias: "30" }), "/panel/reclutamiento/candidatos?etapa=hired&dias=30");
  assert.equal(redirigirACandidatos("otra", { x: ["1", "2"] }), "/panel/reclutamiento/candidatos?x=1");
});
