// Redes sociales (/dashboard/redes): reglas puras del panel de publicación automática en Facebook. Sin navegador ni red.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CUENTA_TEXTO, accionesDe, conteo, estadoPublicacion, fechaCorta, filtrar, textoHorario, textoResumen, textoSiguiente, textoTipo,
} from "../src/lib/redes/panel.mjs";

const LISTA = [
  { id: 1, tipo: "blog", referencia: "7", titulo: "Aguinaldo 2026: cómo calcularlo", origen: "auto", estado: "publicado", url_post: "https://www.facebook.com/x/posts/1" },
  { id: 2, tipo: "ebook", referencia: "ley-2027", titulo: "Ley 2027 sin sustos", origen: "auto", estado: "fallido", intentos: 1 },
  { id: 3, tipo: "ebook", referencia: "nom-035", titulo: "NOM-035 en pymes", origen: "auto", estado: "fallido", intentos: 3, agotada: true },
  { id: 4, tipo: "otro", referencia: "zernio-g1", titulo: "Tip de ley", origen: "gestor", estado: "pendiente", url_post: "http://inseguro" },
];

test("la cuenta siempre se muestra como «Facebook · Adamia.oficial»", () => {
  assert.equal(CUENTA_TEXTO, "Facebook · Adamia.oficial");
});

test("estados, conteo, leyenda y tipo (los del gestor se distinguen)", () => {
  assert.deepEqual(conteo(LISTA), { publicado: 1, pendiente: 1, fallido: 2 });
  assert.deepEqual(["publicado", "pendiente", "fallido"].map(textoResumen), ["Publicados", "Pendientes", "Fallidos"]);
  assert.deepEqual(estadoPublicacion(LISTA[1]), { texto: "Fallido · se reintenta", tono: "error" });
  assert.deepEqual(estadoPublicacion(LISTA[2]), { texto: "Fallido · sin más intentos", tono: "error" });
  assert.deepEqual(estadoPublicacion(LISTA[0]), { texto: "Publicado", tono: "exito" });
  assert.deepEqual(LISTA.map(textoTipo), ["Blog", "Ebook", "Ebook", "Gestor de RS AI"]);
});

test("acciones: reintentar solo una fallida propia; el enlace solo si es https", () => {
  assert.deepEqual(LISTA.map((p) => accionesDe(p).reintentar), [false, true, true, false]);
  assert.deepEqual(LISTA.map((p) => accionesDe(p).verPost), [true, false, false, false]);
});

test("filtros, fechas, horario y la siguiente", () => {
  assert.deepEqual(filtrar(LISTA, { texto: "ley" }).map((p) => p.id), [2, 4]);
  assert.deepEqual(filtrar(LISTA, { estado: "fallido" }).map((p) => p.id), [2, 3]);
  assert.deepEqual(filtrar(LISTA, { texto: "gestor" }).map((p) => p.id), [4]);
  assert.equal(fechaCorta("2027-01-19 09:15:00"), "19 ene 2027, 9:15");
  assert.equal(fechaCorta(null), "—");
  assert.equal(textoHorario({ dias: [1, 2, 3, 4, 5], hora_inicio: 9, hora_fin: 10 }), "de lunes a viernes, de 9:00 a 10:00");
  assert.equal(textoHorario({ dias: [1, 3], hora_inicio: 9, hora_fin: 11 }), "lunes, miércoles, de 9:00 a 11:00");
  assert.equal(textoSiguiente({ tipo: "ebook", referencia: "ley-2027", titulo: "Ley 2027 sin sustos" }), "Ebook · Ley 2027 sin sustos");
  assert.equal(textoSiguiente({ tipo: "blog", reintento: true, referencia: "7", titulo: "X" }), "Reintento · Blog · X");
  assert.equal(textoSiguiente(null), "Nada pendiente por ahora.");
});
