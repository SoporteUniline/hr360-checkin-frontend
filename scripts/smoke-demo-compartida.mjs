import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { SignJWT } from "jose";

const frontend = "http://127.0.0.1:3100";
const basePath = process.env.ADAMIA_DEMO_BASE_PATH || "";
const id = "visita-prueba";
const exp = Math.floor(Date.now() / 1000) + 300;
const token = await new SignJWT({
  demo: true, visitaId: id, id_empresa: 1, id_usuario: 1, tipo_usuario: "Recruiter",
  nombre: "RH de prueba", empresas_detalle: [{ id_empresa: 1, nombre: "Empresa ficticia" }],
}).setProtectedHeader({ alg: "HS256" }).setIssuer("adamia-demo").setAudience("adamia-demo-panel")
  .setExpirationTime(exp).sign(randomBytes(32));

let apertura = 429;
let presencia = 204;
let errorOperacion = 0;
let visitasCreadas = 0;
const operaciones = [];
const servicio = createServer(async (req, res) => {
  const responder = (status, data) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(data === undefined ? undefined : JSON.stringify(data));
  };
  if (req.method === "POST" && req.url === "/api/demo") {
    if (apertura === 429) return responder(429, { code: "DEMO_OCUPADA" });
    visitasCreadas++;
    return responder(201, { token, venceEn: new Date(exp * 1000).toISOString() });
  }
  if (req.headers.authorization !== `Bearer ${token}`) return responder(401);
  if (req.url === "/api/demo/heartbeat") return responder(presencia);
  if (req.url === "/api/demo/empleados") return responder(presencia === 410 ? 410 : 200, []);
  if (errorOperacion) return responder(errorOperacion, { codigo: "PRUEBA", message: "Error de prueba" });
  let texto = "";
  for await (const trozo of req) texto += trozo;
  operaciones.push({ metodo: req.method, ruta: req.url, cuerpo: texto ? JSON.parse(texto) : undefined });
  return responder(req.method === "POST" ? 201 : 200, { ok: true, data: {} });
});
servicio.listen(4100, "127.0.0.1");
await once(servicio, "listening");

try {
  const req = (ruta, opciones = {}) => fetch(frontend + basePath + ruta, { redirect: "manual", ...opciones });
  const inicio = await req("/demo");
  assert.equal(inicio.status, 200);
  assert.match(inicio.headers.get("content-security-policy"), /connect-src 'self'/);
  const htmlEntrada = await inicio.text();
  assert.match(htmlEntrada, /Iniciar demo/);
  const js = htmlEntrada.match(new RegExp('src="' + basePath + '(/_next/static/[^"]+\\.js)"'));
  assert(js, "La entrada debe servir JavaScript bajo el prefijo de la demo");
  assert.equal((await req(js[1])).status, 200);

  const redireccion = await req("/panel/dashboard");
  assert.equal(redireccion.status, 307);
  const destino = new URL(redireccion.headers.get("location"), frontend);
  assert.equal(destino.origin, frontend);
  assert.equal(destino.pathname, basePath + "/demo");
  for (const ruta of ["/panel/monitor", "/panel/mi-suscripcion", "/api/image-proxy", "/demo/api/checador/reloj/eventos-checada"]) {
    assert.equal((await req(ruta)).status, 404);
  }

  const abrir = (headers = {}) => req("/demo/entrar", { method: "POST", headers: { origin: frontend, ...headers } });
  assert.equal((await abrir({ origin: "http://otro.invalid" })).status, 403);
  assert.equal((await abrir()).status, 429);

  apertura = 201;
  const alta = await abrir({ cookie: "token=sesion-normal-ficticia" });
  assert.equal(alta.status, 201);
  const setCookie = alta.headers.get("set-cookie");
  assert.match(setCookie, /^adamia_visita=/);
  assert.match(setCookie, /HttpOnly/i);
  assert(setCookie.includes("Path=" + (basePath || "/")));
  assert.match(setCookie, /SameSite=strict/i);
  const cookie = setCookie.split(";")[0];
  assert(!Object.hasOwn(await alta.json(), "token"));
  assert.equal((await abrir({ cookie })).status, 200);
  assert.equal(visitasCreadas, 1);

  for (const ruta of ["/panel/dashboard", "/panel/empleados", "/panel/registro-asistencia", "/panel/turnos", "/panel/contratos",
    "/panel/catalogos/unidades-de-negocio", "/panel/catalogos/departamentos", "/panel/catalogos/puestos",
    "/panel/catalogos/estado-civil", "/panel/catalogos/tipos-registro", "/panel/vacaciones/por-ley", "/panel/vacaciones/por-periodo",
    "/panel/empleados/nuevo", "/panel/permisos/nuevo", "/panel/dashboard"]) {
    const pagina = await req(ruta, { headers: { cookie } });
    assert.equal(pagina.status, 200, ruta);
    const html = await pagina.text();
    assert.match(html, /Datos ficticios/, ruta);
    assert(!html.includes(token), ruta);
  }

  const api = (ruta, method = "GET", cuerpo, sesion = id) => req("/demo/api/" + ruta, {
    method, headers: { cookie, origin: frontend, "x-adamia-visita": sesion, "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });

  assert.equal((await api("demo/heartbeat", "POST")).status, 204);
  assert.equal((await api("checador/dashboard", "GET", null, "visita-anterior")).status, 401);
  for (const [metodo, ruta, cuerpo] of [
    ["GET", "checador/dashboard"],
    ["POST", "checador/empleados", { nombre: "Prueba" }],
    ["PUT", "checador/empleados/1", { nombre: "Prueba editada" }],
    ["GET", "checador/asistencias"],
    ["PUT", "checador/asistencias/1/reloj", { registros: [] }],
    ["POST", "checador/turnos/1/asignar", { id_empleado: 1 }],
    ["POST", "checador/contratos", { id_empleado: 1 }],
  ]) {
    assert((await api(ruta, metodo, cuerpo)).ok);
    assert.deepEqual(operaciones.at(-1), { metodo, ruta: "/api/" + ruta, cuerpo });
  }
  assert.equal((await api("checador/empleados/importar", "POST", {})).status, 404);

  for (const status of [403, 409, 503]) {
    errorOperacion = status;
    const error = await api("checador/asistencias/1/reloj", "PUT", { registros: [] });
    assert.equal(error.status, status);
    assert.equal((await error.json()).codigo, "PRUEBA");
    assert.equal(error.headers.get("set-cookie"), null);
  }
  errorOperacion = 0;
  presencia = 410;
  const fin = await api("demo/heartbeat", "POST");
  assert.equal(fin.status, 410);
  assert.match(fin.headers.get("set-cookie"), /^adamia_visita=;/);
  const terminada = await req("/panel/dashboard", { headers: { cookie } });
  assert.equal(terminada.status, 307);
  assert.match(terminada.headers.get("location"), /motivo=fin/);
  const salida = await req("/demo/salir", { method: "POST", headers: { cookie, origin: frontend, "x-adamia-visita": id } });
  assert.equal(salida.status, 204);
  assert.match(salida.headers.get("set-cookie"), /^adamia_visita=;/);
  console.log("Prueba HTTP del frontend completada con backend simulado.");
} finally {
  servicio.closeAllConnections();
  servicio.close();
}
