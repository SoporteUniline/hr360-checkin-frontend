import assert from "node:assert/strict";
import test from "node:test";
import { registrarEnLinea } from "../src/lib/reloj/registrarEnLinea.mjs";
import { ACCION_PERMISO, SEGUNDOS_A_QUE_SALES, cuerpoEleccion, duracionCorta, esPreguntaPermiso, opcionesAQueSales, resumenRegreso, textoPermiso, tipoChecada } from "../src/lib/reloj/aQueSales.mjs";

function navegador(t, onLine) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { onLine } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "navigator", original);
    else delete globalThis.navigator;
  });
}

test("envía código, QR y rostro a las rutas en línea con los datos originales", async t => {
  navegador(t, true);
  const calls = [];
  const response = { data: { requiereDecision: true, opciones: ["salida_temporal", "cerrar_turno"] } };
  const api = { post: async (...args) => { calls.push(args); return response; } };
  const codigo = { id_empresa: 7, codigo: "1234" };
  const rostro = { id_empresa: 7, descriptor_facial: [0.12], accion: "cerrar_turno" };
  assert.equal(await registrarEnLinea(api, codigo), response);
  assert.equal(await registrarEnLinea(api, rostro), response);
  assert.deepEqual(calls, [
    ["/checador/reloj/registrar", codigo],
    ["/checador/reloj/registrar-facial", rostro],
  ]);
});

test("sin internet rechaza la captura antes de llamar al servidor", async t => {
  navegador(t, false);
  const api = { post: () => assert.fail("No debe enviar solicitudes sin conexión") };
  await assert.rejects(registrarEnLinea(api, { codigo: "1234" }), /Necesitas conexión/);
});

test("una conexión caída durante el envío devuelve el error sin guardar una captura", async t => {
  navegador(t, true);
  const failure = new Error("Network Error");
  const api = { post: async () => { throw failure; } };
  await assert.rejects(registrarEnLinea(api, { codigo: "1234" }), error => error === failure);
});

test("la confirmación de una checada repetida conserva los datos y pide una hora nueva", async t => {
  navegador(t, true);
  const api = { post: async () => ({ data: { ignorada: true, rebote: { tipo: "entrada", hora: "09:00:00" } } }) };
  const { data } = await registrarEnLinea(api, { id_empresa: 7, codigo: "1234", captured_at: "2026-11-24T15:00:00.000Z" });
  assert.equal(data.repetida, true);
  assert.match(data.pregunta, /Acabas de registrar tu entrada/);
  assert.deepEqual(data.reintentar, { id_empresa: 7, codigo: "1234", repetir: true });
});

test("kiosco «Código y cara»: la cara y el código van juntos en un solo POST a registrar-facial", async t => {
  navegador(t, true);
  const calls = [];
  const api = { post: async (...args) => { calls.push(args); return { data: { success: true } }; } };
  const cuerpo = { id_empresa: 7, codigo: "1234", descriptor_facial: Array(128).fill(0.1), captured_at: "2026-11-24T15:00:00.000Z" };
  await registrarEnLinea(api, cuerpo);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "/checador/reloj/registrar-facial");
  assert.equal(calls[0][1].codigo, "1234");
  assert.equal(calls[0][1].descriptor_facial.length, 128);
});

// (26/11/2026) «Voy a comer»: la siguiente checada lleva accion = salida_comida; la regla la decide el servidor.
test("«Voy a comer»: agrega salida_comida solo si está prendido y la checada no trae acción; cuenta 30 s", async () => {
  const { conVoyAComer, segundosRestantes, DURACION_VOY_A_COMER_S } = await import("../src/lib/reloj/voyAComer.mjs");
  const codigo = { id_empresa: 7, codigo: "1234" };
  assert.deepEqual(conVoyAComer(codigo, true), { id_empresa: 7, codigo: "1234", accion: "salida_comida" });
  assert.equal(conVoyAComer(codigo, false), codigo, "apagado: la checada va igual");
  const elegida = { ...codigo, accion: "cerrar_turno" };
  assert.equal(conVoyAComer(elegida, true), elegida, "lo que eligió en la pregunta del servidor manda");
  const rostro = { id_empresa: 7, descriptor_facial: [0.1], modo: "app" };
  assert.deepEqual(conVoyAComer(rostro, true), { ...rostro, accion: "salida_comida" });
  assert.equal(DURACION_VOY_A_COMER_S, 30);
  assert.equal(segundosRestantes(31000, 1000), 30);
  assert.equal(segundosRestantes(31000, 30500), 1);
  assert.equal(segundosRestantes(31000, 31000), 0);
  assert.equal(segundosRestantes(31000, 40000), 0);
});

// (02/12/2026, maqueta aprobada) «¿A qué sales?»: solo con la pregunta del servidor; la elección va como motivo_salida.
test("«¿A qué sales?»: pregunta, opciones, elección y regreso de permiso", () => {
  const permiso = { id: 31, hora_inicio: "10:00", hora_fin: "11:00", motivo: "Trámite en el banco", tratamiento: "repone" };
  assert.equal(esPreguntaPermiso({ pregunta: "a_que_sales", opciones: ["salida_permiso", "salida_comida", "salida"] }), true);
  assert.equal(esPreguntaPermiso({ requiereDecision: true, opciones: ["salida_comida", "salida"] }), false, "sin permiso: la pregunta de siempre");
  assert.equal(SEGUNDOS_A_QUE_SALES, 10);
  assert.equal(textoPermiso(permiso), "Sale y regresa de 10:00 a.m. a 11:00 a.m. · Trámite en el banco");
  const o = opcionesAQueSales(["salida_permiso", "salida_comida", "salida"], { minutosComida: 60 });
  assert.deepEqual(o.map((x) => [x.opcion, x.titulo, x.detalle, x.sugerida]), [
    ["salida_permiso", "Salgo con mi permiso", "Al regresar checa entrada; contamos lo que estés fuera", true],
    ["salida_comida", "Voy a comer", "Tu comida de 1 h", false],
    ["salida", "Ya me voy", "Termina tu jornada", false],
  ]);
  assert.deepEqual(opcionesAQueSales(["salida_permiso", "salida_temporal", "cerrar_turno"]).map((x) => x.titulo), ["Salgo con mi permiso", "Salida temporal", "Ya me voy"]);
  assert.deepEqual(cuerpoEleccion(ACCION_PERMISO), { motivo_salida: "permiso" });
  assert.deepEqual(cuerpoEleccion("salida_comida"), { motivo_salida: "comida" });
  assert.deepEqual(cuerpoEleccion("salida"), { motivo_salida: "fin" });
  assert.deepEqual(cuerpoEleccion("cerrar_turno"), { motivo_salida: "fin" });
  assert.deepEqual(cuerpoEleccion("salida_temporal"), { accion: "salida_temporal" });
  assert.deepEqual([duracionCorta(65), duracionCorta(60), duracionCorta(5), duracionCorta(0)], ["1 h 05 min", "1 h", "5 min", "0 min"]);
  const r = resumenRegreso({ salio: "11:15", regreso: "12:20", minutos_fuera: 65, minutos_pedidos: 60, excedente: 5, tratamiento: "repone" });
  assert.deepEqual(r, { saliste: "11:15 a.m.", regresaste: "12:20 p.m.", fuera: "1 h 05 min",
    nota: "Pediste 1 h · los 5 min de más también van a tu permiso (se reponen).", excedente: 5 });
  assert.equal(resumenRegreso({ salio: "11:15", regreso: "12:00", minutos_fuera: 45, minutos_pedidos: 60, excedente: 0, tratamiento: "rebaja" }).nota,
    "Pediste 1 h · estuviste dentro de lo pedido.");
  assert.equal(resumenRegreso(null), null);
  assert.equal(resumenRegreso({ salio: "11:15" }), null);
});

test("«Últimos»: salida con permiso y regreso de permiso", () => {
  assert.equal(tipoChecada({ salida: "2026-12-02 11:15:00", tipo_cierre: "permiso" }), "permiso");
  assert.equal(tipoChecada({ salida: "2026-12-02 14:00:00", tipo_cierre: "comida" }), "comida");
  assert.equal(tipoChecada({ salida: "2026-12-02 18:00:00" }), "salida");
  assert.equal(tipoChecada({ salida: null }, { salida: "2026-12-02 11:15:00", tipo_cierre: "permiso" }), "regreso_permiso");
  assert.equal(tipoChecada({ salida: null }, { salida: "2026-12-02 14:00:00", tipo_cierre: "comida" }), "entrada");
  assert.equal(tipoChecada({ salida: null }), "entrada");
});
