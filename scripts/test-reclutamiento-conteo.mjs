import test from "node:test";
import assert from "node:assert/strict";
import { candidatosDeVacante } from "../src/lib/reclutamiento/conteo.mjs";

const data = {
  candidates: [
    { id: "1", vacancyId: "7", origin: "web", stage: "new" },
    { id: "2", vacancyId: "7", origin: "whatsapp", stage: "review" },
    { id: "3", vacancyId: 7, origin: "bolsa", stage: "new" },
    { id: "4", vacancyId: "8", origin: "web", stage: "new" },
  ],
  whatsappCandidates: [
    { id: "w1", vacancyId: "7", origin: "whatsapp", stage: "new", readOnly: true },
    { id: "w2", vacancyId: "9", origin: "whatsapp", stage: "new", readOnly: true },
  ],
};

test("cuenta cada persona una sola vez (WhatsApp con proceso no se duplica)", () => {
  const c = candidatosDeVacante(data, "7");
  assert.equal(c.total, 4);
  assert.equal(c.postulaciones.length, 3);
  assert.equal(c.sinProceso.length, 1);
  assert.equal(c.porWhatsapp, 2);
  assert.equal(c.porRevisar, 3);
});

test("id numérico o texto da lo mismo", () => {
  assert.equal(candidatosDeVacante(data, 7).total, candidatosDeVacante(data, "7").total);
});

test("sin datos no truena", () => {
  assert.equal(candidatosDeVacante(undefined, "7").total, 0);
  assert.equal(candidatosDeVacante({ candidates: [] }, "7").total, 0);
});
