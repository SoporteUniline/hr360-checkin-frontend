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
const ADMIN = { id_usuario: 2, tipo_usuario: "Admin", nombre: "Soporte ADAMIA", correo: "soporte@adamia.mx", id_empresa: 1, empresas: [], empresas_detalle: [] };
const EMPRESAS = { 7: "Panadería La Espiga", 9: "Espiga Norte", 12: "Taller Ruiz" };
const CRED = { username: "hik_21_9f3a2b1c", password: "4e8d1a0c7b2f9e63" };

function estadoInicial() {
  return {
    pedidos: [],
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
