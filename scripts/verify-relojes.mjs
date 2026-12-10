// Verificación en navegador de Ajustes › Relojes checadores (01/12/2026), con el backend simulado, a 1440 y 390:
//   1. Lista de la empresa: las dos marcas, «Último evento» con aviso (nunca llegó / código de empleado no encontrado),
//      pedida con ?empresa= de la empresa elegida; cambiar de empresa (usuario con dos) pide y muestra solo la otra.
//   2. Acciones: editar nombre (ventana chica), apagar (interruptor), generar credenciales (confirmar y verlas una vez),
//      eliminar (confirmar).
//   3. Asistente ZKTeco: marca, validación del número de serie, registro con nombre, valores con «Copiar» (servidor
//      copiado; el puerto lo da soporte), personas y prueba: al cambiar el último evento → «Llegó la checada de las 10:32».
//   4. Asistente Hikvision: registro, «Generar usuario y contraseña» (se ven), prueba que llega con «Código de empleado no
//      encontrado».
//   5. Permisos: un acceso con Asistencias entra (no es «solo del dueño»); uno sin Asistencias ve «No tienes acceso».
//   6. Admin de ADAMIA: Dashboard › Checadores sigue funcionando y «Agregar con asistente» abre el asistente con todas las
//      empresas.
//   7. (02/12/2026) Detalle del reloj, las dos marcas: se abre desde el nombre (o «Ver detalle») de la lista; estado
//      «Recibiendo checadas» / «Nunca ha mandado», franja (último evento, hoy, 7 días, personas), «Checadas recibidas» que
//      se actualiza sola (llega una nueva sin tocar nada), «Personas» con filtros y su estado en el reloj (ZKTeco) o el
//      aviso de que ADAMIA no lee la lista (Hikvision), y «Sincronizar empleados» (ZKTeco) con confirmación. El Admin lo
//      abre desde Dashboard › Checadores.
//   8. (02/12/2026) Paso 4 del asistente ZKTeco: «Enviar empleados al reloj» con confirmación, resultado y enlace a
//      «Personas»; en Hikvision no hay botón (no se inventa un envío).
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta/capturas PLAYWRIGHT_MODULE_PATH=… node scripts/verify-relojes.mjs
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { revisarDiseno } from "./lib/reglasDiseno.mjs";

const REPO = process.cwd();
const OUT = process.env.CAPTURAS || null;
if (OUT) mkdirSync(OUT, { recursive: true });
const API_ORIGEN = "https://api.prueba.invalid";
const require = createRequire(REPO + "/package.json");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const secret = randomUUID();
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const next = spawn(process.execPath, [REPO + "/node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"],
  { cwd: REPO, stdio: "ignore", env: { ...process.env, JWT_SECRET: secret } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const firmar = (tipo) => {
  const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
  const payload = Buffer.from(JSON.stringify({ tipo_usuario: tipo, id_usuario: -1, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;
};
const DUENA = {
  id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Diana Robles", correo: "diana@panaderia.mx", id_empresa: 7, empresas: [7, 9],
  empresas_detalle: [{ id_empresa: 7, nombre: "Panadería La Espiga" }, { id_empresa: 9, nombre: "Espiga Norte" }], zona_horaria: "America/Mexico_City",
};
const ADMIN = { id_usuario: 2, tipo_usuario: "Admin", nombre: "Soporte ADAMIA", correo: "soporte@adamia.com.mx", id_empresa: 1, empresas: [], empresas_detalle: [] };
const EMPRESAS = { 7: "Panadería La Espiga", 9: "Espiga Norte", 12: "Taller Ruiz" };
const CRED = { username: "hik_21_9f3a2b1c", password: "4e8d1a0c7b2f9e63" };

function estadoInicial() {
  return {
    pedidos: [],
    envios: [],
    detalle: detalles(),
    zk: [
      { id: 5, sn: "AYK8261700627", id_empresa: 7, nombre: "Entrada principal", activo: 1, ultimo_evento: "2026-12-01 08:58:12", ultimo_resultado: "ok" },
      { id: 6, sn: "CQZ7232560118", id_empresa: 7, nombre: "Bodega", activo: 1, ultimo_evento: null, ultimo_resultado: null },
      { id: 8, sn: "NORTE0000001", id_empresa: 9, nombre: "Sucursal Norte", activo: 1, ultimo_evento: "2026-11-30 19:02:00", ultimo_resultado: "ok" },
      { id: 9, sn: "RUIZ00000009", id_empresa: 12, nombre: "Taller", activo: 1, ultimo_evento: null, ultimo_resultado: null },
    ],
    hik: [
      { id: 3, device_serial: "FV1234567", id_empresa: 7, nombre: "Puerta de empleados", activo: 1, eventos: 41, ultimo_evento: "2026-12-01T15:01:00.000Z", ultimo_procesado: 2, ultimo_detalle: "Empleado no encontrado en empresa 7 con NIP 88" },
    ],
  };
}
// Hora local de México de hace `min` minutos («AAAA-MM-DD HH:MM:SS», como la manda el servidor).
const haceMin = (min) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(Date.now() - min * 60000)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
};
const PERSONAS_ZK = [
  { id_empleado: 15, nombre: "Ana López Ruiz", codigo: "101", estado_reloj: "enviado", detalle_reloj: null, ultima_checada: null, checadas: 4 },
  { id_empleado: 16, nombre: "Beto Ramírez", codigo: "102", estado_reloj: "pendiente", detalle_reloj: null, ultima_checada: null, checadas: 0 },
  { id_empleado: 17, nombre: "Carla Díaz Mora", codigo: "103", estado_reloj: "error", detalle_reloj: "Comando sin confirmación después de 3 intentos", ultima_checada: null, checadas: 0 },
  { id_empleado: 18, nombre: "Dora Paz", codigo: "104", estado_reloj: "no_enviado", detalle_reloj: null, ultima_checada: null, checadas: 0 },
];
function detalles() {
  const zkPersonas = PERSONAS_ZK.map((x) => ({ ...x, ultima_checada: x.id_empleado === 15 ? haceMin(12) : null }));
  return {
    zk5: {
      reloj: { id: 5, marca: "zkteco", serie: "AYK8261700627", nombre: "Entrada principal", id_empresa: 7, nombre_empresa: "Panadería La Espiga", activo: true },
      // (10/12/2026) «Hora del reloj»: quedó en China pero manda la hora del lugar.
      hora: { modo: "UTC8", zona: "America/Mexico_City", zona_nombre: "CDMX", estado: "modo_distinto", modo_sugerido: "LOCAL", hora_reloj: "2026-12-10 15:54:00", hora_real: "2026-12-10 15:54:00", zona_parecida: null, zona_parecida_nombre: null },
      conexion: { ultimo_evento: haceMin(12), ultimo_resultado: "ok", ultimo_detalle: "Entrada registrada (ZKTeco)", hoy: 6, ultimos_7_dias: 41 },
      eventos: [
        { id: 902, hora: haceMin(12), codigo: "101", id_empleado: 15, empleado: "Ana López Ruiz", resultado: "ok", detalle: "Entrada registrada (ZKTeco)" },
        { id: 901, hora: haceMin(40), codigo: "88", id_empleado: null, empleado: null, resultado: "empleado_no_encontrado", detalle: null },
      ],
      personas: { dias: 90, total: 4, en_reloj: 1, con_checadas: 1, lista: zkPersonas },
      limite_eventos: 30,
    },
    zk6: {
      reloj: { id: 6, marca: "zkteco", serie: "CQZ7232560118", nombre: "Bodega", id_empresa: 7, nombre_empresa: "Panadería La Espiga", activo: true },
      conexion: { ultimo_evento: null, ultimo_resultado: null, ultimo_detalle: null, hoy: 0, ultimos_7_dias: 0 },
      eventos: [], personas: { dias: 90, total: 4, en_reloj: 0, con_checadas: 0, lista: PERSONAS_ZK.map((x) => ({ ...x, estado_reloj: "no_enviado", detalle_reloj: null })) }, limite_eventos: 30,
    },
    hik3: {
      reloj: { id: 3, marca: "hikvision", serie: "FV1234567", nombre: "Puerta de empleados", id_empresa: 7, nombre_empresa: "Panadería La Espiga", activo: true, tiene_credenciales: true },
      conexion: { ultimo_evento: haceMin(5), ultimo_procesado: 1, ultimo_detalle: "Entrada registrada (Hikvision)", hoy: 3, ultimos_7_dias: 20 },
      eventos: [
        { id: 77, hora: haceMin(5), codigo: "102", id_empleado: 16, empleado: "Beto Ramírez", procesado: 1, detalle: "Entrada registrada (Hikvision)" },
        { id: 76, hora: haceMin(30), codigo: "88", id_empleado: null, empleado: "Visita", procesado: 2, detalle: "Empleado no encontrado en empresa 7 con NIP 88" },
      ],
      personas: { dias: 90, total: 4, en_reloj: null, con_checadas: 1, lista: PERSONAS_ZK.map((x) => ({ ...x, estado_reloj: "no_aplica", detalle_reloj: null, ultima_checada: x.id_empleado === 16 ? haceMin(5) : null })) },
      limite_eventos: 30,
    },
  };
}
const RESULTADO_ENVIO = { sincronizado: true, idEmpresa: 7, checadores: 2, empleadosEncontrados: 5, empleadosSinNip: 1, asistenciaAutomatica: 0, empleadosProcesados: 4, empleadosConComandos: 4, comandosCreados: 8, comandosOmitidos: 0, errores: [] };

let S = estadoInicial();
let usuario = DUENA;
let permisosAcceso = null;

async function instalarMocks(ctx) {
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base && !url.pathname.startsWith("/api/")) return route.continue();
    const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" };
    const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", headers: cors, body: JSON.stringify(data) });
    if (url.origin === base) return json({});
    if (url.origin !== API_ORIGEN) return route.abort();
    if (req.method() === "OPTIONS") return json({});
    const p = url.pathname.replace(/^\/api/, "");
    if (p === "/users/verify/token") return json(permisosAcceso ? { user: usuario, permisos: permisosAcceso } : { user: usuario });
    if (p.startsWith("/empresas")) return json({ data: Object.entries(EMPRESAS).map(([id, n]) => ({ id_empresa: Number(id), nombre_empresa: n })) });
    let m0;
    if ((m0 = p.match(/^\/checador\/empleados\/sincronizar-empresa\/(\d+)$/)) && req.method() === "POST") {
      S.envios.push(Number(m0[1]));
      // Tras enviar, las que no estaban quedan en cola.
      for (const x of S.detalle.zk5.personas.lista) if (x.estado_reloj !== "enviado") Object.assign(x, { estado_reloj: "pendiente", detalle_reloj: null });
      return json({ ok: true, mensaje: "Sincronización masiva encolada correctamente", resultado: RESULTADO_ENVIO });
    }
    const zk = p.startsWith("/checador/dispositivos");
    const hik = p.startsWith("/hikvision/dispositivos");
    if (!zk && !hik) return json({});
    let cuerpo = null;
    try { cuerpo = req.postData() ? JSON.parse(req.postData()) : null; } catch { cuerpo = req.postData(); }
    const metodo = req.method();
    const ruta = p.replace(/^\/(checador|hikvision)\/dispositivos/, "");
    S.pedidos.push({ marca: zk ? "zkteco" : "hikvision", metodo, ruta, params: url.search, cuerpo });
    const lista = zk ? S.zk : S.hik;
    const conEmpresa = (f) => ({ ...f, nombre_empresa: EMPRESAS[f.id_empresa] });
    // Igual que el servidor: un usuario de empresa solo ve las suyas; el Admin, todas.
    const propias = usuario.tipo_usuario === "Admin" ? null : usuario.empresas;
    let m;
    if (metodo === "GET" && ruta === "/detectados") return json({ checadores: [] });
    if ((m = ruta.match(/^\/(\d+)\/modo-hora$/)) && metodo === "PUT") {
      const d = S.detalle[`zk${m[1]}`];
      if (d?.hora) Object.assign(d.hora, { modo: cuerpo.modo, estado: "correcta", modo_sugerido: null });
      return json({ message: "Hora del reloj actualizada", modo: cuerpo.modo });
    }
    if ((m = ruta.match(/^\/(\d+)\/detalle$/)) && metodo === "GET") {
      const fila = lista.find((f) => f.id === Number(m[1]));
      if (!fila) return json({ error: "Checador no encontrado" }, 404);
      if (propias && !propias.includes(fila.id_empresa)) return json({ error: "No tienes permiso sobre este registro." }, 403);
      const d = S.detalle[`${zk ? "zk" : "hik"}${fila.id}`];
      if (d) return json(d);
      // Reloj sin datos (recién agregado): nunca ha mandado nada.
      return json({ ...S.detalle.zk6, reloj: { id: fila.id, marca: zk ? "zkteco" : "hikvision", serie: zk ? fila.sn : fila.device_serial, nombre: fila.nombre, id_empresa: fila.id_empresa, nombre_empresa: EMPRESAS[fila.id_empresa], activo: Boolean(fila.activo) } });
    }
    if (metodo === "GET" && ruta === "") {
      const empresa = Number(url.searchParams.get("empresa")) || null;
      if (empresa && propias && !propias.includes(empresa)) return json({ error: "No tienes permiso sobre este registro." }, 403);
      return json({ checadores: lista.filter((f) => (empresa ? f.id_empresa === empresa : !propias || propias.includes(f.id_empresa))).map(conEmpresa) });
    }
    if (metodo === "POST" && ruta === "") {
      const serie = zk ? cuerpo.sn : cuerpo.device_serial;
      if ([...S.zk.map((f) => f.sn), ...S.hik.map((f) => f.device_serial)].includes(serie)) return json({ error: "El número de serie ya está registrado" }, 409);
      const id = zk ? 20 : 21;
      lista.push(zk
        ? { id, sn: serie, id_empresa: Number(cuerpo.id_empresa), nombre: cuerpo.nombre, activo: 1, ultimo_evento: null, ultimo_resultado: null }
        : { id, device_serial: serie, id_empresa: Number(cuerpo.id_empresa), nombre: cuerpo.nombre, activo: 1, eventos: 0, ultimo_evento: null, ultimo_procesado: null, ultimo_detalle: null });
      return json({ id, message: "registrado" }, 201);
    }
    if ((m = ruta.match(/^\/(\d+)\/toggle$/))) { Object.assign(lista.find((f) => f.id === Number(m[1])), { activo: cuerpo.activo ? 1 : 0 }); return json({ message: "ok" }); }
    if ((m = ruta.match(/^\/(\d+)\/credenciales$/))) return json({ message: "ok", credentials: CRED, warning: "Guarda la contraseña ahora." });
    if ((m = ruta.match(/^\/(\d+)$/)) && metodo === "PUT") { Object.assign(lista.find((f) => f.id === Number(m[1])), { nombre: cuerpo.nombre }); return json({ message: "ok" }); }
    if ((m = ruta.match(/^\/(\d+)$/)) && metodo === "DELETE") { lista.splice(lista.findIndex((f) => f.id === Number(m[1])), 1); return json({ message: "ok" }); }
    return json({});
  });
}

const captura = async (page, nombre, completa = false) => { if (OUT) await page.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: completa }); };
const pedidos = (filtro) => S.pedidos.filter((x) => Object.entries(filtro).every(([k, v]) => x[k] === v));

async function nuevoContexto(browser, { ancho, alto }, tipo = "Recruiter") {
  const movil = ancho < 1024;
  const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: "es-MX", timezoneId: "America/Mexico_City", deviceScaleFactor: movil ? 2 : 1, hasTouch: movil, isMobile: movil, permissions: ["clipboard-read", "clipboard-write"] });
  await ctx.addCookies([{ name: "token", value: firmar(tipo), url: base }]);
  await instalarMocks(ctx);
  return ctx;
}

// Espera a que el asistente pida la lista (foto del paso «Probar») y luego simula la checada en el reloj.
async function simularChecada(page, marca, id, cambios) {
  const antes = S.pedidos.length;
  await page.locator("[data-esperando]").waitFor({ timeout: 15000 });
  assert.ok(S.pedidos.slice(0, S.pedidos.length).some((x) => x.marca === marca && x.metodo === "GET"), "tomó la foto del reloj al abrir el paso");
  await dormir(1200);
  assert.equal(await page.locator("[data-llego]").count(), 0, "sin checada nueva no dice que llegó");
  Object.assign((marca === "zkteco" ? S.zk : S.hik).find((f) => f.id === id), cambios);
  await page.locator("[data-llego]").waitFor({ timeout: 15000 });
  assert.ok(S.pedidos.length > antes, "volvió a preguntar");
}

async function recorrido(browser, { ancho, alto, sufijo }) {
  S = estadoInicial();
  usuario = DUENA;
  permisosAcceso = null;
  const movil = ancho < 1024;
  const ctx = await nuevoContexto(browser, { ancho, alto });
  const page = await ctx.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  // Escritorio: renglón de la tabla; celular (< 1024 px): renglón de la lista.
  const fila = (clave) => page.locator(movil ? `[data-reloj-tarjeta='${clave}']` : `tr[data-reloj='${clave}']`);
  const filas = () => page.locator(movil ? "[data-reloj-tarjeta]" : "tr[data-reloj]");

  // ——— 1. Lista de la empresa ———
  await page.goto(base + "/panel/integraciones/relojes", { waitUntil: "domcontentloaded" });
  await fila("zkteco-5").waitFor({ timeout: 30000 });
  assert.equal(await filas().count(), 3, "solo los 3 relojes de la empresa 7");
  assert.ok(pedidos({ marca: "zkteco", metodo: "GET" }).every((x) => x.params === "?empresa=7"), "ZKTeco con ?empresa=7");
  assert.ok(pedidos({ marca: "hikvision", metodo: "GET" }).every((x) => x.params === "?empresa=7"), "Hikvision con ?empresa=7");
  assert.match(await fila("zkteco-5").innerText(), /Entrada principal[\s\S]*(AYK8261700627[\s\S]*ZKTeco|ZKTeco · AYK8261700627)[\s\S]*01 dic 2026, 08:58[\s\S]*Registrada/);
  assert.match(await fila("zkteco-6").innerText(), /Nunca ha llegado una checada/);
  assert.match(await fila("hikvision-3").innerText(), /Hikvision[\s\S]*Código de empleado no encontrado/);
  assert.match(await page.locator("[data-vista=relojes]").innerText(), /2 relojes activos no tienen checadas o su última checada no se registró/);
  assert.equal(await fila("zkteco-5").getByRole("button", { name: "Generar credenciales" }).count(), 0, "ZKTeco no tiene credenciales");
  await revisarDiseno(page, movil, `relojes ${sufijo}`, "[data-vista=relojes]", { estandar: true });
  await captura(page, `01-lista-${sufijo}`);

  // ——— 2. Acciones de la fila ———
  await fila("zkteco-6").getByRole("button", { name: "Editar nombre" }).click();
  const ventana = page.getByRole("dialog", { name: "Nombre del reloj" });
  await ventana.waitFor();
  await ventana.getByLabel("Nombre").fill("Bodega trasera");
  await captura(page, `02-editar-nombre-${sufijo}`);
  await ventana.getByRole("button", { name: "Guardar" }).click();
  await ventana.waitFor({ state: "detached" });
  assert.deepEqual(pedidos({ marca: "zkteco", metodo: "PUT", ruta: "/6" })[0].cuerpo, { id_empresa: 7, nombre: "Bodega trasera" });
  await fila("zkteco-6").getByText("Bodega trasera").waitFor();

  await fila("zkteco-6").getByRole("switch").click();
  await page.getByText("quedó apagado").first().waitFor();
  assert.deepEqual(pedidos({ marca: "zkteco", ruta: "/6/toggle" })[0].cuerpo, { activo: false });

  await fila("hikvision-3").getByRole("button", { name: "Generar credenciales" }).click();
  const confirmar = page.getByRole("alertdialog");
  await confirmar.waitFor();
  assert.match(await confirmar.innerText(), /dejan de funcionar al momento/);
  await confirmar.getByRole("button", { name: "Generar credenciales" }).click();
  const cred = page.locator("[data-credenciales]");
  await cred.waitFor();
  assert.match(await cred.innerText(), new RegExp(`${CRED.username}[\\s\\S]*${CRED.password}`));
  assert.match(await cred.innerText(), /hikvision\/events/);
  await captura(page, `03-credenciales-lista-${sufijo}`);
  await page.getByRole("button", { name: "Ya las escribí" }).click();
  await cred.waitFor({ state: "detached" });
  assert.equal(await page.getByText(CRED.password).count(), 0, "la contraseña ya no está en la página");

  await fila("zkteco-6").getByRole("button", { name: "Eliminar" }).click();
  const borrar = page.getByRole("alertdialog");
  await borrar.getByRole("button", { name: "Eliminar reloj" }).click();
  await fila("zkteco-6").waitFor({ state: "detached" });
  assert.equal(pedidos({ marca: "zkteco", metodo: "DELETE" })[0].ruta, "/6");

  // ——— 3. Cambiar de empresa (usuario con dos): solo la otra ———
  const selector = page.locator("[data-vista=relojes] select").first();
  await selector.selectOption("9");
  await fila("zkteco-8").waitFor();
  assert.equal(await filas().count(), 1, "Espiga Norte solo tiene su reloj");
  assert.ok(pedidos({ marca: "zkteco", metodo: "GET" }).some((x) => x.params === "?empresa=9"));
  assert.equal(await page.getByText("RUIZ00000009").count(), 0, "nunca aparece el reloj de otra cuenta");
  await captura(page, `04-otra-empresa-${sufijo}`);
  await selector.selectOption("7");
  await fila("zkteco-5").waitFor();

  // ——— 4. Asistente ZKTeco ———
  await page.getByRole("link", { name: "Agregar reloj" }).click();
  await page.locator("[data-vista=asistente-reloj][data-paso-asistente=marca]").waitFor({ timeout: 30000 });
  assert.equal(await page.locator("[data-accion=continuar]").isDisabled(), true, "sin marca no avanza");
  await captura(page, `05-asistente-marca-${sufijo}`);
  await page.locator("[data-marca=zkteco]").click();
  await revisarDiseno(page, movil, `asistente marca ${sufijo}`, "[data-vista=asistente-reloj]", { estandar: true });
  await page.locator("[data-accion=continuar]").click();
  await page.locator("[data-paso-asistente=datos]").waitFor();
  await page.locator("[data-accion=registrar]").click();
  assert.match(await page.locator("[data-campo=reloj-serie]").innerText(), /Escribe el número de serie/);
  assert.equal(pedidos({ metodo: "POST", ruta: "" }).length, 0, "no se manda vacío");
  await page.locator("#reloj-serie").fill("ayk8261700627");
  await page.locator("[data-accion=registrar]").click();
  await page.getByText("ya está registrado en ADAMIA").waitFor();
  await page.locator("#reloj-serie").fill(" zkt9900112 ");
  await page.locator("#reloj-nombre").fill("Cocina");
  await revisarDiseno(page, movil, `asistente datos ${sufijo}`, "[data-vista=asistente-reloj]", { estandar: true });
  await captura(page, `06-asistente-datos-${sufijo}`);
  await page.locator("[data-accion=registrar]").click();
  await page.locator("[data-paso-asistente=configurar]").waitFor();
  const alta = pedidos({ marca: "zkteco", metodo: "POST", ruta: "" }).at(-1);
  assert.deepEqual(alta.cuerpo, { sn: "ZKT9900112", id_empresa: 7, nombre: "Cocina" });
  const valoresZk = await page.locator("[data-valores=zkteco]").innerText();
  assert.match(valoresZk, /Dirección del servidor[\s\S]*api\.prueba\.invalid/);
  assert.match(valoresZk, /Puerto del servidor[\s\S]*El que te indique soporte de ADAMIA/);
  assert.match(await page.locator("[data-menu]").innerText(), /Servidor en la nube/);
  await page.getByRole("button", { name: "Copiar dirección del servidor" }).click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "api.prueba.invalid");
  await revisarDiseno(page, movil, `asistente configurar ${sufijo}`, "[data-vista=asistente-reloj]", { estandar: true });
  await captura(page, `07-asistente-configurar-zkteco-${sufijo}`, true);
  await page.locator("[data-accion=continuar]").click();
  await page.locator("[data-paso-asistente=personas]").waitFor();
  assert.match(await page.locator("[data-personas=zkteco]").innerText(), /Sincronizar con reloj/);
  // (02/12/2026) «Enviar empleados al reloj»: confirma (a todos los ZKTeco activos, solo con código…) y muestra el resultado.
  await page.getByRole("button", { name: "Enviar empleados al reloj" }).click();
  const confirmarEnvio = page.getByRole("alertdialog");
  await confirmarEnvio.waitFor();
  assert.match(await confirmarEnvio.innerText(), /TODOS los relojes ZKTeco activos[\s\S]*código de empleado[\s\S]*Asistencia Automática apagada[\s\S]*1 a 2 minutos[\s\S]*rostro y la huella no se envían/);
  await dormir(400);
  await captura(page, `08a-asistente-confirmar-envio-${sufijo}`);
  assert.equal(S.envios.length, 0, "sin confirmar no se manda nada");
  await confirmarEnvio.getByRole("button", { name: "Enviar empleados" }).click();
  await page.locator("[data-resultado-envio]").waitFor();
  assert.deepEqual(S.envios, [7], "POST /checador/empleados/sincronizar-empresa/7");
  assert.match(await page.locator("[data-resultado-envio]").innerText(), /4 personas enviadas a 2 relojes\.[\s\S]*1 sin código de empleado[\s\S]*1 a 2 minutos/);
  assert.equal(await page.locator("[data-ver-personas]").getAttribute("href"), "/panel/integraciones/relojes/zkteco-20?pestana=personas");
  await dormir(400);
  await captura(page, `08-asistente-personas-${sufijo}`);
  await page.locator("[data-accion=continuar]").click();
  await page.locator("[data-paso-asistente=probar]").waitFor();
  await simularChecada(page, "zkteco", 20, { ultimo_evento: "2026-12-02 10:32:41", ultimo_resultado: "ok" });
  assert.match(await page.locator("[data-llego]").innerText(), /Llegó la checada de las 10:32[\s\S]*ya se registró/);
  await revisarDiseno(page, movil, `asistente probar ${sufijo}`, "[data-vista=asistente-reloj]", { estandar: true });
  await captura(page, `09-asistente-prueba-ok-${sufijo}`);
  await page.locator("[data-accion=terminar]").click();
  await fila("zkteco-20").waitFor({ timeout: 30000 });

  // ——— 5. Asistente Hikvision: credenciales y prueba con código no encontrado ———
  await page.getByRole("link", { name: "Agregar reloj" }).click();
  await page.locator("[data-paso-asistente=marca]").waitFor({ timeout: 30000 });
  await page.locator("[data-marca=hikvision]").click();
  await page.locator("[data-accion=continuar]").click();
  await page.locator("#reloj-serie").fill("DS-K1T341AMF0001");
  await page.locator("[data-accion=registrar]").click();
  await page.locator("[data-paso-asistente=configurar]").waitFor();
  assert.deepEqual(pedidos({ marca: "hikvision", metodo: "POST", ruta: "" }).at(-1).cuerpo, { device_serial: "DS-K1T341AMF0001", id_empresa: 7, nombre: null });
  assert.match(await page.locator("[data-valores=hikvision]").innerText(), /Protocolo[\s\S]*HTTPS[\s\S]*api\.prueba\.invalid[\s\S]*443[\s\S]*\/api\/hikvision\/events[\s\S]*Genera el usuario y la contraseña/);
  assert.match(await page.locator("[data-menu]").innerText(), /HTTP Listening[\s\S]*Notify Surveillance Center/);
  await captura(page, `10-asistente-hikvision-sin-credenciales-${sufijo}`, true);
  await page.getByRole("button", { name: "Generar usuario y contraseña" }).click();
  await page.locator("[data-valor=contrasena]").getByText(CRED.password).waitFor();
  assert.ok(pedidos({ marca: "hikvision", metodo: "POST", ruta: "/21/credenciales" }).length === 1);
  assert.match(await page.locator("[data-valores=hikvision]").innerText(), new RegExp(`Usuario[\\s\\S]*${CRED.username}[\\s\\S]*Contraseña[\\s\\S]*${CRED.password}`));
  await page.getByRole("button", { name: "Copiar contraseña" }).click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), CRED.password);
  assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage) + document.cookie)).includes(CRED.password), "no se guarda en el navegador");
  await revisarDiseno(page, movil, `asistente hikvision ${sufijo}`, "[data-vista=asistente-reloj]", { estandar: true });
  await captura(page, `11-asistente-hikvision-credenciales-${sufijo}`, true);
  await page.locator("[data-accion=continuar]").click();
  await page.locator("[data-personas=hikvision]").waitFor();
  assert.equal(await page.getByRole("button", { name: "Enviar empleados al reloj" }).count(), 0, "a Hikvision no se le mandan personas");
  await captura(page, `11b-asistente-personas-hikvision-${sufijo}`);
  await page.locator("[data-accion=continuar]").click();
  await simularChecada(page, "hikvision", 21, { ultimo_evento: "2026-12-02T16:45:00.000Z", eventos: 1, ultimo_procesado: 2, ultimo_detalle: "Empleado no encontrado en empresa 7 con NIP 31" });
  assert.match(await page.locator("[data-llego]").innerText(), /Llegó la checada de las 10:45[\s\S]*no se registró: Código de empleado no encontrado/);
  await captura(page, `12-asistente-prueba-codigo-${sufijo}`);
  await page.locator("[data-accion=terminar]").click();
  await fila("hikvision-21").waitFor({ timeout: 30000 });

  // «Configurar y probar» desde la lista abre el reloj ya registrado en «Configurar».
  await fila("zkteco-5").getByRole("link", { name: "Configurar y probar" }).click();
  await page.locator("[data-vista=asistente-reloj][data-paso-asistente=configurar]").waitFor({ timeout: 30000 });
  assert.match(await page.locator("[data-vista=asistente-reloj] h1").innerText(), /Configurar «Entrada principal»/);
  await page.locator("[data-accion=continuar]").click();
  await page.locator("[data-accion=continuar]").click();
  await page.locator("[data-esperando]").waitFor({ timeout: 15000 });
  await captura(page, `12b-asistente-esperando-${sufijo}`);
  await page.locator("[data-accion=saltar]").click();
  await fila("zkteco-5").waitFor({ timeout: 30000 });

  // ——— 7. Detalle del reloj ———
  await revisarDetalle(page, { movil, sufijo, fila });

  // ——— 6. Permisos de un acceso ———
  usuario = { ...DUENA, esAcceso: true, nombre: "RH Espiga", empresas: [7], empresas_detalle: [DUENA.empresas_detalle[0]] };
  permisosAcceso = { plantilla: "personalizado", modulos: { asistencias: "editar", empleados: "ver" }, empresas: [7] };
  await page.goto(base + "/panel/integraciones/relojes", { waitUntil: "domcontentloaded" });
  await fila("zkteco-5").waitFor({ timeout: 30000 });
  assert.equal(await page.locator("[data-vista=relojes] select").count(), 0, "con una empresa no hay selector");
  await page.goto(base + "/panel/integraciones", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Solo para el dueño de la cuenta" }).waitFor({ timeout: 30000 });
  permisosAcceso = { plantilla: "personalizado", modulos: { asistencias: "sin_acceso", empleados: "editar" }, empresas: [7] };
  await page.goto(base + "/panel/integraciones/relojes", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "No tienes acceso a este módulo" }).waitFor({ timeout: 30000 });
  await captura(page, `13-acceso-sin-asistencias-${sufijo}`);

  assert.deepEqual(errores, [], `errores de la página: ${errores.join(" | ")}`);
  await ctx.close();
}

// Detalle (las dos marcas). Escritorio: tabla; celular: renglones.
async function revisarDetalle(page, { movil, sufijo, fila }) {
  const renglones = (sel = "") => page.locator(movil ? `[data-seccion] [data-renglon]${sel}` : `[data-seccion] tr[data-fila]${sel}`);
  const vista = page.locator("[data-vista=detalle-reloj]");
  S.detalle = detalles(); // el paso 4 del asistente ya envió empleados: se empieza de nuevo
  await page.goto(base + "/panel/integraciones/relojes", { waitUntil: "domcontentloaded" });
  await fila("zkteco-5").waitFor({ timeout: 30000 });
  // El nombre abre el detalle.
  await fila("zkteco-5").getByRole("link", { name: "Entrada principal" }).click();
  await page.waitForURL(/\/panel\/integraciones\/relojes\/zkteco-5$/, { timeout: 30000 });
  await vista.waitFor({ timeout: 30000 });
  await renglones().first().waitFor({ timeout: 15000 });
  assert.match(await vista.locator("header").innerText(), /Entrada principal[\s\S]*Recibiendo checadas[\s\S]*ZKTeco · Número de serie AYK8261700627/);
  assert.equal(await vista.locator("[data-estado=recibiendo]").count(), 1);
  const franja = await vista.locator("[data-franja]").innerText();
  assert.match(franja, /Último evento[\s\S]*Checadas hoy\s*6[\s\S]*Últimos 7 días\s*41[\s\S]*Personas en el reloj\s*1 de 4 con código/);
  assert.match(await vista.innerText(), /La última checada llegó pero no se registró|Checadas recibidas/);
  assert.equal(await renglones().count(), 2);
  assert.match(await renglones().nth(0).innerText(), /101[\s\S]*Ana López Ruiz|Ana López Ruiz[\s\S]*101/);
  assert.match(await renglones().nth(0).innerText(), /Registrada/);
  assert.match(await renglones().nth(1).innerText(), /Sin coincidencia[\s\S]*Código de empleado no encontrado|Código de empleado no encontrado[\s\S]*Sin coincidencia/);
  assert.equal(await page.getByRole("button", { name: "Generar credenciales" }).count(), 0, "ZKTeco no tiene credenciales");
  await revisarDiseno(page, movil, `detalle zkteco ${sufijo}`, "[data-vista=detalle-reloj]", { estandar: true });
  await captura(page, `16-detalle-zkteco-checadas-${sufijo}`, true);
  // (10/12/2026) «Hora del reloj»: dato en la franja, aviso «modo distinto» y «Cambiar a «Local»» con la ventana.
  assert.match(await vista.locator("[data-dato=hora]").innerText(), /Hora del reloj\s*China \(UTC\+8\)/);
  assert.match(await vista.locator("[data-aviso-hora=modo_distinto]").innerText(), /manda la hora del lugar \(15:54\)[\s\S]*«China \(UTC\+8\)»/);
  await vista.locator("[data-aviso-hora]").getByRole("button", { name: "Cambiar a «Local»" }).click();
  const ventanaHora = page.locator("[data-ventana-hora]");
  await ventanaHora.waitFor({ timeout: 10000 });
  assert.equal(await ventanaHora.locator("[data-modo=LOCAL] input").isChecked(), true, "viene marcada la sugerida");
  assert.match(await ventanaHora.innerText(), /La misma hora que mi celular[\s\S]*CDMX[\s\S]*14 horas adelante/);
  await page.waitForTimeout(500);
  await captura(page, `16b-hora-reloj-cambiar-${sufijo}`);
  await page.getByRole("dialog").getByRole("button", { name: "Guardar" }).click();
  await ventanaHora.waitFor({ state: "detached", timeout: 10000 });
  assert.deepEqual(pedidos({ marca: "zkteco", ruta: "/5/modo-hora" }).map((x) => [x.metodo, x.cuerpo]), [["PUT", { modo: "LOCAL" }]]);
  await vista.locator("[data-dato=hora]").filter({ hasText: "Local · CDMX" }).waitFor({ timeout: 10000 });
  assert.equal(await vista.locator("[data-aviso-hora]").count(), 0, "ya cuadra: sin aviso");
  await captura(page, `16c-hora-reloj-local-${sufijo}`);
  // Se actualiza sola: llega una checada nueva sin tocar nada.
  const pedidosAntes = pedidos({ marca: "zkteco", ruta: "/5/detalle" }).length;
  S.detalle.zk5.eventos.unshift({ id: 903, hora: haceMin(0), codigo: "104", id_empleado: 18, empleado: "Dora Paz", resultado: "ok", detalle: "Salida registrada (ZKTeco)" });
  S.detalle.zk5.conexion.hoy = 7;
  await renglones("[data-" + (movil ? "renglon" : "fila") + "='903']").waitFor({ timeout: 25000 });
  assert.ok(pedidos({ marca: "zkteco", ruta: "/5/detalle" }).length > pedidosAntes, "volvió a pedir el detalle");
  assert.match(await vista.locator("[data-dato=hoy]").innerText(), /7/);

  // Personas: estado en el reloj y filtros.
  await page.locator("[data-pestana=personas]").click();
  await vista.locator("[data-seccion=personas]").waitFor();
  assert.match(await vista.locator("[data-seccion=personas]").innerText(), /rostro y la huella viven en cada reloj/);
  assert.equal(await renglones().count(), 4);
  const textoPersonas = await vista.locator("[data-seccion=personas]").innerText();
  assert.match(textoPersonas, /Enviado ✓[\s\S]*Pendiente[\s\S]*Error[\s\S]*No enviado/);
  assert.match(textoPersonas, /Nunca \(en 90 días\)/);
  await page.locator("[data-filtro=sin_checar]").click();
  assert.equal(await renglones().count(), 3, "nunca han checado aquí");
  await page.locator("[data-filtro=con_error]").click();
  assert.equal(await renglones().count(), 1);
  assert.match(await renglones().first().innerText(), /Carla Díaz Mora[\s\S]*sin confirmación/);
  await revisarDiseno(page, movil, `detalle personas ${sufijo}`, "[data-vista=detalle-reloj]", { estandar: true });
  await dormir(400); // que termine la transición del filtro elegido
  await captura(page, `17-detalle-zkteco-personas-${sufijo}`, true);
  await page.locator("[data-filtro=todas]").click();

  // Sincronizar empleados (con confirmación) → resultado y estado actualizado.
  await page.getByRole("button", { name: "Sincronizar empleados" }).click();
  const confirmar = page.getByRole("alertdialog");
  await confirmar.waitFor();
  assert.match(await confirmar.innerText(), /TODOS los relojes ZKTeco activos de la empresa \(no solo a este\)/);
  const enviosAntes = S.envios.length;
  await confirmar.getByRole("button", { name: "Enviar empleados" }).click();
  await vista.locator("[data-resultado-envio]").waitFor();
  assert.equal(S.envios.length, enviosAntes + 1);
  assert.equal(S.envios.at(-1), 7);
  await page.waitForFunction(() => !/No enviado/.test(document.querySelector("[data-seccion=personas]")?.innerText ?? "No enviado"), null, { timeout: 10000 });
  assert.match(await vista.locator("[data-resultado-envio]").innerText(), /4 personas enviadas a 2 relojes/);
  await dormir(400);
  await captura(page, `18-detalle-zkteco-sincronizado-${sufijo}`, true);

  // ?pestana=personas abre directo esa pestaña (enlace del asistente).
  await page.goto(base + "/panel/integraciones/relojes/zkteco-20?pestana=personas", { waitUntil: "domcontentloaded" });
  await vista.locator("[data-seccion=personas]").waitFor({ timeout: 30000 });
  assert.equal(await vista.locator("[data-estado=nunca]").count(), 1, "nunca ha mandado");
  assert.match(await vista.innerText(), /nunca ha mandado una checada a ADAMIA/);
  await captura(page, `19-detalle-nunca-${sufijo}`);

  // Hikvision: desde «Ver detalle».
  await page.goto(base + "/panel/integraciones/relojes", { waitUntil: "domcontentloaded" });
  await fila("hikvision-3").waitFor({ timeout: 30000 });
  await fila("hikvision-3").getByRole("link", { name: "Ver detalle" }).click();
  await page.waitForURL(/\/relojes\/hikvision-3$/, { timeout: 30000 });
  await renglones().first().waitFor({ timeout: 30000 });
  assert.match(await vista.locator("header").innerText(), /Puerta de empleados[\s\S]*Recibiendo checadas[\s\S]*Hikvision · Número de serie FV1234567/);
  assert.match(await vista.locator("[data-franja]").innerText(), /Han checado aquí \(90 días\)\s*1 de 4 con código/);
  assert.equal(await page.getByRole("button", { name: "Sincronizar empleados" }).count(), 0, "a Hikvision no se le mandan personas");
  assert.match(await renglones().nth(0).innerText(), /Beto Ramírez[\s\S]*Registrada|Registrada[\s\S]*Beto Ramírez/);
  assert.match(await renglones().nth(1).innerText(), /Visita/);
  await revisarDiseno(page, movil, `detalle hikvision ${sufijo}`, "[data-vista=detalle-reloj]", { estandar: true });
  await captura(page, `20-detalle-hikvision-checadas-${sufijo}`, true);
  await page.locator("[data-pestana=personas]").click();
  await vista.locator("[data-seccion=personas]").waitFor();
  assert.match(await vista.locator("[data-seccion=personas]").innerText(), /ADAMIA no puede leer la lista de personas de un reloj Hikvision/);
  assert.equal(await page.locator("[data-filtro=con_error]").count(), 0, "en Hikvision no hay «Con error»");
  await page.locator("[data-filtro=sin_checar]").click();
  assert.equal(await renglones().count(), 3);
  await dormir(400); // que termine la transición del filtro elegido
  await captura(page, `21-detalle-hikvision-personas-${sufijo}`, true);
  // Credenciales desde el menú «⋯».
  await page.getByRole("button", { name: "Más acciones" }).click();
  await page.getByRole("menuitem", { name: "Generar credenciales" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Generar credenciales" }).click();
  await page.locator("[data-credenciales]").waitFor();
  await page.getByRole("button", { name: "Ya las escribí" }).click();

  // Un reloj de otra empresa no se ve.
  await page.goto(base + "/panel/integraciones/relojes/zkteco-9", { waitUntil: "domcontentloaded" });
  await page.getByText("No tienes permiso sobre este registro.").waitFor({ timeout: 30000 });
  assert.equal(await page.getByText("RUIZ00000009").count(), 0);
}

async function recorridoAdmin(browser, { ancho, alto, sufijo }) {
  S = estadoInicial();
  usuario = ADMIN;
  permisosAcceso = null;
  const ctx = await nuevoContexto(browser, { ancho, alto }, "Admin");
  const page = await ctx.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.goto(base + "/dashboard/checadores", { waitUntil: "domcontentloaded" });
  await page.getByText("RUIZ00000009").waitFor({ timeout: 30000 });
  assert.ok(await page.getByText("AYK8261700627").count(), "el Admin ve los relojes de todas las empresas");
  await captura(page, `14-admin-checadores-${sufijo}`);
  await page.getByRole("link", { name: "Agregar con asistente" }).click();
  await page.locator("[data-vista=asistente-reloj]").waitFor({ timeout: 30000 });
  await page.locator("[data-marca=hikvision]").click();
  await page.locator("[data-accion=continuar]").click();
  const opciones = await page.locator("#reloj-empresa").innerText().catch(() => "");
  assert.ok(/Taller Ruiz|Panadería La Espiga/.test(opciones) || (await page.locator("[data-campo=reloj-empresa]").count()) === 1, "el Admin elige entre todas las empresas");
  await captura(page, `15-admin-asistente-${sufijo}`);
  // (02/12/2026) Detalle desde Dashboard › Checadores (mismo componente), de cualquier empresa.
  await page.goto(base + "/dashboard/checadores", { waitUntil: "domcontentloaded" });
  await page.getByText("AYK8261700627").waitFor({ timeout: 30000 });
  await page.getByRole("row").filter({ hasText: "AYK8261700627" }).getByRole("link", { name: "Ver detalle" }).click();
  await page.waitForURL(/\/dashboard\/checadores\/zkteco\/5$/, { timeout: 30000 });
  const vista = page.locator("[data-vista=detalle-reloj]");
  await vista.locator("[data-seccion=checadas]").waitFor({ timeout: 30000 });
  assert.match(await vista.locator("header").innerText(), /Entrada principal[\s\S]*Panadería La Espiga/);
  assert.equal(await vista.getByRole("link", { name: "Configurar y probar" }).first().getAttribute("href"), "/dashboard/checadores/nuevo?empresa=7&reloj=zkteco-5");
  await captura(page, `22-admin-detalle-zkteco-${sufijo}`, true);
  await page.goto(base + "/dashboard/checadores/hikvision/3?pestana=personas", { waitUntil: "domcontentloaded" });
  await vista.locator("[data-seccion=personas]").waitFor({ timeout: 30000 });
  await captura(page, `23-admin-detalle-hikvision-${sufijo}`, true);
  assert.deepEqual(errores, [], `errores de la página: ${errores.join(" | ")}`);
  await ctx.close();
}

let browser;
try {
  for (let i = 0; i < 60; i += 1) {
    try { if ((await fetch(base + "/login")).status < 500) break; } catch { /* aún no levanta */ }
    await dormir(500);
  }
  browser = await chromium.launch();
  await recorrido(browser, { ancho: 1440, alto: 900, sufijo: "1440" });
  console.log("✔ escritorio 1440");
  await recorrido(browser, { ancho: 390, alto: 844, sufijo: "390" });
  console.log("✔ teléfono 390");
  await recorridoAdmin(browser, { ancho: 1440, alto: 900, sufijo: "1440" });
  console.log("✔ Admin de ADAMIA");
  console.log("Relojes checadores: todo bien.");
} finally {
  await browser?.close();
  next.kill();
}
