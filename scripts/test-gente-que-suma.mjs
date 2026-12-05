// Panel de «Gente que Suma» e importación de contactos (05/12/2026, docs/marketing-rh.md): pestañas, estados (la edición
// mensual nunca dice «Programado» sin aprobar), edición (solo lo que cambió) e importación (textos del resumen).
// node --test scripts/test-gente-que-suma.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as M from "../src/lib/newsletter/marketing.mjs";

const contenido = {
  asunto: "La IA ya entrevista", introduccion: "Hola",
  tendencia: { titulo: "IA en reclutamiento", texto: "Más empresas filtran con IA.", dato: { cifra: "45%" } },
  ley: [{ texto: "Registro" }, { texto: "Jornada" }],
  recurso: { titulo: "Política" },
  novedad: { titulo: "Firma en línea", texto: "Firma desde el celular.", ruta: "/funcionalidades/firma-en-linea" },
  encuesta: { pregunta: "¿Cómo registran la asistencia?", opciones: ["Papel", "Reloj", "App", "No"] },
};

test("pestañas y mes", () => {
  assert.deepEqual(M.VISTAS.map((v) => v.id), ["semanal", "gente-que-suma", "contactos"]);
  assert.equal(M.vistaDe("gente-que-suma"), "gente-que-suma");
  assert.equal(M.vistaDe("otra"), "semanal");
  assert.equal(M.textoMes("2026-12"), "Diciembre 2026");
});

test("estados: borrador = «Espera tu aprobación»; error, preparando, enviada", () => {
  assert.deepEqual(M.estadoEdicion({ estado: "borrador", generado_en: "2026-12-01 08:00:00", contenido: {} }), { texto: "Espera tu aprobación", tono: "alerta" });
  assert.equal(M.estadoEdicion({ estado: "borrador", error: "x" }).texto, "No se pudo preparar");
  assert.equal(M.estadoEdicion({ estado: "borrador" }).texto, "Preparándose…");
  assert.equal(M.estadoEdicion({ estado: "programado" }).texto, "Aprobada, por enviar");
  assert.equal(M.estadoEdicion({ estado: "enviado" }).tono, "exito");
  assert.equal(M.editable({ estado: "borrador", contenido: {} }), true);
  assert.equal(M.editable({ estado: "programado", contenido: {} }), false);
  assert.equal(M.enCursoMensual({ estado: "enviando" }), true);
});

test("edición: solo manda lo que cambió; el dato solo se quita; la novedad exige ruta interna; la pregunta 2 a 4 opciones", () => {
  const b = M.borradorEdicion(contenido);
  assert.deepEqual(M.cambiosEdicion(b, contenido), {});
  assert.deepEqual(M.erroresEdicion(b), {});
  const b2 = { ...b, asunto: "Nuevo asunto", quitar_dato: true, ley_quitar: [1], recurso: "2", novedad_ruta: "/funcionalidades/nomina", encuesta_opciones: ["Papel", "Reloj", "", ""] };
  assert.deepEqual(M.cambiosEdicion(b2, contenido), {
    asunto: "Nuevo asunto", tendencia: { quitar_dato: true }, ley: [{ indice: 1, quitar: true }], recurso: { indice: 2 },
    novedad: { titulo: "Firma en línea", texto: "Firma desde el celular.", ruta: "/funcionalidades/nomina" },
    encuesta: { pregunta: "¿Cómo registran la asistencia?", opciones: ["Papel", "Reloj"] },
  });
  assert.ok(M.erroresEdicion({ ...b, novedad_ruta: "https://otro.com" }).novedad_ruta);
  assert.ok(M.erroresEdicion({ ...b, encuesta_opciones: ["Uno", "", "", ""] }).encuesta_opciones);
  assert.ok(M.erroresEdicion({ ...b, encuesta_opciones: ["Uno", "uno", "", ""] }).encuesta_opciones);
  assert.equal(M.erroresEdicion({ ...b, encuesta_opciones: ["Uno", "", "", ""] }, { conEncuesta: false }).encuesta_opciones, undefined);
  assert.deepEqual(M.cambiosEdicion({ ...b, quitar_encuesta: true, quitar_tendencia: true }, contenido), { tendencia: { quitar: true }, encuesta: { quitar: true } });
  assert.ok(M.erroresEdicion({ ...b, asunto: "ab" }).asunto);
});

test("importación: archivo válido y resumen que explica la doble confirmación y las bajas", () => {
  assert.equal(M.archivoValido({ name: "c.xlsx", size: 1000 }), true);
  assert.equal(M.archivoValido({ name: "c.pdf", size: 1000 }), false);
  assert.equal(M.archivoValido({ name: "c.csv", size: 3 * 1024 * 1024 }), false);
  const r = { nuevos: 10, existentes: 2, suscritos: 3, bajas: 1, ya_pedidas: 0, invalidos: 2, repetidos: 1 };
  const t = M.textoResumen(r);
  assert.match(t[0], /12 personas recibirán UNA vez el correo para confirmar/);
  assert.ok(t.some((x) => /se dieron de baja antes: se respeta/.test(x)));
  assert.equal(M.porConfirmar(r), 12);
  assert.deepEqual(M.ORIGENES.map((o) => o.id), ["cliente", "evento", "contacto", "otro"]);
  assert.ok(M.ACCIONES.baja && M.ACCIONES.nuevo && M.ACCIONES.invalido);
});
