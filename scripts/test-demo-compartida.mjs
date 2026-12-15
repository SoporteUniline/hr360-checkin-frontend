import test from "node:test";
import assert from "node:assert/strict";
import { permiteDemo, paginasDemo, venceDemo, visitaTerminada } from "../src/lib/demo-compartida.mjs";
import { datosVisita, mismoOrigen, solicitudDemo } from "../src/lib/demo-servidor.mjs";

const operaciones = [
  ["POST", "demo/heartbeat"], ["GET", "demo/empleados"],
  ["GET", "checador/vacaciones/reporte"], ["PATCH", "checador/vacaciones/masivas"],
  ["GET", "checador/solicitudes-permiso/por-autorizar"], ["PATCH", "checador/solicitudes-permiso/1/estado"],
  ["GET", "checador/reloj/registros-del-dia-empleado"], ["POST", "checador/reloj/registrar"],
  ["GET", "checador/dashboard"], ["GET", "checador/empleados"],
  ["POST", "checador/empleados"], ["PUT", "checador/empleados/1"],
  ["GET", "checador/asistencias"], ["GET", "checador/asistencias/1/reloj"],
  ["PUT", "checador/asistencias/1/reloj"], ["POST", "checador/asistencias/1/comida"],
  ["POST", "checador/asistencias/masivo/estado-dia"], ["DELETE", "checador/asistencias/1/comida/2"],
  ["POST", "checador/departamentos"], ["DELETE", "checador/puestos/1"],
  ["PUT", "checador/estados-civiles/1"], ["GET", "checador/sucursales/1"],
  ["PUT", "checador/tiposPermiso/1"], ["POST", "checador/motivos-permiso"],
  ["POST", "checador/turnos/1/asignar"], ["DELETE", "checador/empleados/1/turno"],
  ["PUT", "checador/vacaciones-ley/1"], ["POST", "checador/vacaciones-periodo"],
  ["POST", "checador/contratos"], ["PATCH", "checador/contratos/1/estatus"],
];

test("el proxy solo admite métodos y rutas del inventario", () => {
  for (const [m, ruta] of operaciones) assert.equal(permiteDemo(m, ruta), true, `${m} ${ruta}`);
  for (const [m, ruta] of [
    ["GET", "users/verify/token"], ["POST", "demo"], ["GET", "demo/heartbeat"],
    ["GET", "checador/reloj/eventos-checada"], ["POST", "checador/reloj/registrar-facial"], ["POST", "checador/empleados/importar"],
    ["PUT", "checador/contratos/1/url"], ["DELETE", "checador/motivos-permiso/1"],
    ["GET", "checador/empleados/../dashboard"], ["GET", "checador/empleados/1%2Fturno"],
    ["toString", "checador/dashboard"],
  ]) assert.equal(permiteDemo(m, ruta), false, `${m} ${ruta}`);
});

test("las páginas del panel demo son explícitas", () => {
  for (const ruta of [
    "/panel/dashboard", "/panel/empleados", "/panel/registro-asistencia",
    "/panel/turnos", "/panel/contratos", "/panel/vacaciones/por-periodo",
    "/panel/vacaciones", "/panel/vacaciones/planeacion", "/empleado/panel/solicitudes",
    "/empleado/reloj-checador", "/panel/reloj-demo",
  ]) assert(paginasDemo.has(ruta));
  for (const ruta of ["/panel/admin", "/panel/mi-suscripcion", "/panel/monitor", "/panel/empleados/otro"])
    assert(!paginasDemo.has(ruta));
});

test("la expiración nunca supera el JWT ni 30 minutos", () => {
  const ahora = 2_000_000_000_000;
  const fecha = (ms) => new Date(ahora + ms).toISOString();
  assert.equal(venceDemo(fecha(1800000), (ahora + 1799000) / 1000, ahora), ahora + 1799000);
  assert.equal(venceDemo(fecha(10000), (ahora + 20000) / 1000, ahora), ahora + 10000);
  for (const fechaInvalida of [fecha(0), fecha(1800001), "invalida"])
    assert.equal(venceDemo(fechaInvalida, (ahora + 1900000) / 1000, ahora), null);
});

test("solo 401 y 410 dan por terminada la visita", () => {
  for (const status of [401, 410]) assert(visitaTerminada(status));
  for (const status of [204, 403, 409, 429, 503]) assert(!visitaTerminada(status));
});

test("la sesión exige claims de demo y rechaza cookies inválidas", () => {
  const exp = Math.floor(Date.now() / 1000) + 600;
  const payload = { exp, id_empresa: 1, tipo_usuario: "Recruiter", demo: true, visitaId: "visita",
    iss: "adamia-demo", aud: "adamia-demo-panel" };
  const representar = (datos) => `e30.${Buffer.from(JSON.stringify(datos)).toString("base64url")}.firma|${new Date(exp * 1000).toISOString()}`;
  assert.equal(datosVisita(representar(payload))?.datos.visitaId, "visita");
  assert.equal(datosVisita(representar({ ...payload, demo: false })), null);
  assert.equal(datosVisita(representar({ ...payload, tipo_usuario: "Admin" })), null);
  assert.equal(datosVisita("invalida"), null);
});

test("solo admite mutaciones originadas en la instancia", () => {
  const solicitud = (origin) => ({ nextUrl: new URL("http://127.0.0.1:3100/demo/entrar"),
    headers: new Headers({ host: "127.0.0.1:3100", ...(origin ? { origin } : {}) }) });
  assert(mismoOrigen(solicitud("http://127.0.0.1:3100")));
  assert(!mismoOrigen(solicitud("http://127.0.0.1:3000")));
  assert(!mismoOrigen(solicitud()));
});

test("el transporte usa solo loopback, sin caché ni redirecciones", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 204 }));
  await solicitudDemo("demo/heartbeat", { metodo: "POST", token: "jwt-ficticio" });
  const [url, opciones] = fetch.mock.calls[0].arguments;
  assert.equal(url, "http://127.0.0.1:4100/api/demo/heartbeat");
  assert.equal(opciones.headers.Authorization, "Bearer jwt-ficticio");
  assert.equal(opciones.redirect, "error");
  assert.equal(opciones.cache, "no-store");
});

test("la consulta completa de asistencias respeta 100 registros por página", async () => {
  const { cargarPeriodoCompleto } = await import("../src/lib/asistencia/consultaPeriodo.mjs");
  const consultas = [];
  const resultado = await cargarPeriodoCompleto(async (ruta) => {
    const params = new URLSearchParams(ruta.split("?")[1]);
    const page = Number(params.get("page"));
    const limit = Number(params.get("limit"));
    consultas.push([page, limit]);
    return { total: 103, registros: Array.from({ length: limit === 1 ? 1 : page === 1 ? 100 : 3 }) };
  }, { idEmpresa: 1 }, 100);
  assert.deepEqual(consultas, [[1, 1], [1, 100], [2, 100]]);
  assert.equal(resultado.registros.length, 103);
  assert.equal(resultado.completo, true);
});
