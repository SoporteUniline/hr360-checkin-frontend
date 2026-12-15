// «Traer personas del reloj» (16/01/2027): reglas de presentación sin navegador (src/lib/relojes/traerReloj.mjs).
// Uso: node --test scripts/test-traer-reloj.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FILTROS_SITUACION, SITUACIONES, apiPersonasReloj, elegible, filtrarPersonasReloj, pinsNuevas, puedeTraer, resumenCreacion, revisarSeleccion,
  rutaPorCompletar, textoEmpleado, textoLectura, textoRegistro,
} from "../src/lib/relojes/traerReloj.mjs";

const conectado = { migracion: true, reloj: { activo: true }, senal: { conectado: true, ultima: "2026-12-09 10:41:00" }, lectura: { estado: "sin_leer", terminado: true } };

test("botón: se puede traer solo con señal reciente; si no, «Conecta el reloj primero»", () => {
  assert.deepEqual([puedeTraer(conectado).puede, puedeTraer(conectado).texto], [true, "Traer personas del reloj"]);
  const nunca = puedeTraer({ ...conectado, senal: { conectado: false, ultima: null } });
  assert.deepEqual([nunca.puede, nunca.motivo, nunca.texto], [false, "sin_senal", "Conecta el reloj primero"]);
  assert.match(nunca.ayuda, /todavía no se ha comunicado/);
  assert.match(puedeTraer({ ...conectado, senal: { conectado: false, ultima: "2026-12-01 08:00:00" } }).ayuda, /últimos minutos/);
  assert.equal(puedeTraer({ ...conectado, migracion: false }).motivo, "sin_migracion");
  assert.equal(puedeTraer({ ...conectado, reloj: { activo: false } }).motivo, "apagado");
  assert.deepEqual([puedeTraer({ ...conectado, lectura: { estado: "esperando", terminado: false } }).puede, puedeTraer({ ...conectado, lectura: { estado: "esperando", terminado: false } }).texto], [false, "Pidiendo la lista…"]);
  assert.equal(puedeTraer({ ...conectado, lectura: { estado: "lista", terminado: true } }).texto, "Volver a leer");
  assert.equal(puedeTraer(null).puede, false);
  assert.equal(puedeTraer({}).motivo, "cargando", "una respuesta vacía no muestra avisos");
});

test("estado de la lectura en palabras", () => {
  assert.equal(textoLectura({ estado: "sin_leer" }), null);
  assert.deepEqual([textoLectura({ estado: "esperando" }).tono, textoLectura({ estado: "esperando" }).titulo], ["espera", "Pidiendo la lista al reloj…"]);
  assert.match(textoLectura({ estado: "leyendo" }).detalle, /ya recibió/);
  assert.equal(textoLectura({ estado: "lista" }, 38).titulo, "Llegó la lista: 38 personas en el reloj");
  assert.equal(textoLectura({ estado: "lista" }, 1).titulo, "Llegó la lista: 1 persona en el reloj");
  assert.equal(textoLectura({ estado: "sin_datos" }).tono, "aviso");
  assert.equal(textoLectura({ estado: "sin_respuesta" }).tono, "aviso");
  assert.match(textoLectura({ estado: "error", codigo_retorno: -1002 }).detalle, /-1002/);
});

const LISTA = [
  { pin: "1001", nombre_reloj: "MARIA LOPEZ", nombre_propuesto: "Maria Lopez", situacion: "nueva", motivo: null, registro: { rostro: true, huella: true } },
  { pin: "1004", nombre_reloj: "LUIS ANGEL", nombre_propuesto: "Luis Angel", situacion: "ya_esta", motivo: null, registro: { rostro: true, tarjeta: true }, empleado: { nombre: "Luis Ángel García", estado: "Activo" } },
  { pin: "1005", nombre_reloj: "ANA LEON", nombre_propuesto: "Ana Leon", situacion: "ya_esta", motivo: null, registro: {}, empleado: { nombre: "Ana León", estado: "Baja" } },
  { pin: "1006", nombre_reloj: "CARLOS R", nombre_propuesto: "Carlos R", situacion: "revisar", motivo: "nombre_distinto", registro: { huella: true }, empleado: { nombre: "Frida Serrano" } },
  { pin: "1007", nombre_reloj: null, nombre_propuesto: null, situacion: "revisar", motivo: "sin_nombre", registro: { contrasena: true } },
];

test("tabla: registro, empleado en ADAMIA, buscador sin acentos y filtro", () => {
  assert.equal(textoRegistro(LISTA[0].registro), "Rostro · Huella");
  assert.equal(textoRegistro({ tarjeta: true, contrasena: true, foto: true }), "Tarjeta · Contraseña · Foto");
  assert.equal(textoRegistro({}), "Sin registro");
  assert.equal(textoEmpleado(LISTA[0]), "Se crea: Maria Lopez");
  assert.equal(textoEmpleado(LISTA[1]), "Luis Ángel García · código 1004");
  assert.equal(textoEmpleado(LISTA[2]), "Ana León (Baja) · código 1005");
  assert.equal(textoEmpleado(LISTA[3]), "El código 1006 es de Frida Serrano: nombre distinto");
  assert.equal(textoEmpleado(LISTA[4]), "El reloj no trae nombre: escríbelo al crear");
  assert.equal(textoEmpleado(LISTA[4], " Pedro "), "Se crea: Pedro");
  assert.deepEqual(filtrarPersonasReloj(LISTA, { buscar: "garcia" }).map((p) => p.pin), ["1004"]);
  assert.deepEqual(filtrarPersonasReloj(LISTA, { buscar: "100" }).length, 5);
  assert.deepEqual(filtrarPersonasReloj(LISTA, { situacion: "revisar" }).map((p) => p.pin), ["1006", "1007"]);
  assert.deepEqual(FILTROS_SITUACION.map((f) => f.texto), ["Todas", "Nuevas", "Ya están", "Revisar"]);
  assert.deepEqual(Object.keys(SITUACIONES), ["nueva", "ya_esta", "revisar"]);
});

test("selección: «Ya está» no se elige; las nuevas; revisión antes de crear", () => {
  assert.deepEqual(LISTA.filter(elegible).map((p) => p.pin), ["1001", "1006", "1007"]);
  assert.deepEqual(pinsNuevas(LISTA), ["1001"]);
  assert.deepEqual(revisarSeleccion(LISTA, ["1001", "1006", "1007"], {}), { listos: 1, sinNombre: ["1007"], codigoUsado: 1 });
  assert.deepEqual(revisarSeleccion(LISTA, ["1007"], { 1007: "Pedro" }), { listos: 1, sinNombre: [], codigoUsado: 0 });
});

test("resultado de crear y rutas", () => {
  assert.equal(resumenCreacion({ creados: 31, saltados: { ya_usados: 2, sin_nombre: 0, no_en_reloj: 0 } }), "31 empleados creados. 2 se saltaron (código ya usado).");
  assert.equal(resumenCreacion({ creados: 1, saltados: {} }), "1 empleado creado.");
  assert.equal(resumenCreacion({ creados: 0, saltados: { ya_usados: 1, sin_nombre: 1, no_en_reloj: 1 } }), "0 empleados creados. 3 se saltaron (1 con código ya usado, 1 sin nombre, 1 que ya no están en la lista del reloj).");
  assert.equal(apiPersonasReloj(5), "/checador/dispositivos/5/usuarios-reloj");
  assert.equal(rutaPorCompletar(7), "/panel/empleados?vista=por-completar&empresa=7");
  assert.equal(rutaPorCompletar(null), "/panel/empleados?vista=por-completar");
});
