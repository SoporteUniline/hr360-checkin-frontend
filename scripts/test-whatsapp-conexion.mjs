// Pruebas de WhatsApp propio por empresa (OT-006): textos por estado y regreso del enlace de Hades.
// Uso: node --test scripts/test-whatsapp-conexion.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { leerRegreso, sinRegreso, textoConexion } from "../src/lib/whatsapp/conexion.mjs";

test("textos por estado: sin conectar, desconectado y error ofrecen conectar; pausado por ADAMIA no", () => {
  const nuevo = textoConexion({ estado: "sin_conectar" });
  assert.equal(nuevo.puedeConectar, true);
  assert.equal(nuevo.boton, "Conectar mi WhatsApp");
  assert.match(nuevo.texto, /TU número/);
  assert.equal(textoConexion(undefined).titulo, nuevo.titulo, "sin respuesta del API se ve como sin conectar");
  const error = textoConexion({ estado: "error", error: "Token revocado" });
  assert.equal(error.tono, "rojo");
  assert.equal(error.boton, "Volver a conectar");
  assert.match(error.texto, /Meta avisó: «Token revocado»/);
  assert.equal(textoConexion({ estado: "desconectado" }).puedeConectar, true);
  const pausado = textoConexion({ estado: "pausado" });
  assert.equal(pausado.puedeConectar, false, "solo ADAMIA la reactiva");
  assert.match(pausado.titulo, /ADAMIA pausó/);
});

test("regreso del enlace: solo con ?conectar=1 y un id válido", () => {
  const p = (q) => new URLSearchParams(q);
  assert.equal(leerRegreso(p("c=5")), null);
  assert.deepEqual(leerRegreso(p("conectar=1&empresa=3&conexion_id=c6edd2b2-1710-42d9-8ab2-53480782eae8")), { conexionId: "c6edd2b2-1710-42d9-8ab2-53480782eae8" });
  assert.deepEqual(leerRegreso(p("conectar=1&empresa=3")), { conexionId: null }, "Hades regresó sin conexión (canceló)");
  assert.deepEqual(leerRegreso(p("conectar=1&conexion_id=<script>")), { conexionId: null });
  assert.deepEqual(leerRegreso(p("conectar=1&conexion_id=corto")), { conexionId: null });
});

test("al terminar se limpian los parámetros del regreso y se conservan los demás", () => {
  assert.equal(sinRegreso("/panel/whatsapp", new URLSearchParams("conectar=1&empresa=3&conexion_id=abcdefgh")), "/panel/whatsapp");
  assert.equal(sinRegreso("/panel/whatsapp", new URLSearchParams("vista=salud&conectar=1&conexion_id=abcdefgh")), "/panel/whatsapp?vista=salud");
});
