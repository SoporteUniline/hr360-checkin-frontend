// Verificación en navegador de «¿A qué sales?» (maqueta aprobada por el dueño 02/12/2026) en el reloj de la empresa
// (kiosco /<slug>, 1440 y 390) y en el reloj de la app del empleado (390 y 1440). Backend simulado con la MISMA regla del
// servidor (backend: services/salidaPermiso.js): «Carlos» (1500) tiene un permiso «Sale y regresa» aprobado hoy y un tramo
// abierto → la salida responde pregunta "a_que_sales" con su permiso; «Ana» (1001) no tiene permiso → la pregunta de
// comida de siempre. Revisa: la tarjeta sobre la cámara con el nombre, el permiso (horas y motivo), las tres opciones
// («Salgo con mi permiso» sugerida, «Voy a comer», «Ya me voy») y la cuenta de 10 s; cada opción manda su motivo_salida
// (permiso | comida | fin); sin elegir, a los 10 s se manda «permiso»; el regreso dice «Bienvenido de tu permiso» con
// Saliste / Regresaste / Fuera y lo de más; «Últimos» dice «Salida con permiso» / «Regreso de permiso» en violeta; sin
// permiso nada cambia; sin desplazamiento ni errores de JavaScript. Nada sale a internet.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-a-que-sales.mjs
// Capturas: CAPTURAS=/ruta/carpeta node scripts/verify-a-que-sales.mjs
// Captura del Centro de ayuda (public/ayuda/capturas/permisos/reloj-a-que-sales.webp): AYUDA=1 node scripts/verify-a-que-sales.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { AUDIO_FALSO } from "./audio-falso.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const secret = randomUUID();
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"],
  { stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secret } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
if (process.env.CAPTURAS) await mkdir(process.env.CAPTURAS, { recursive: true });
const captura = (pg, nombre, loc = null) => (process.env.CAPTURAS ? (loc ?? pg).screenshot({ path: `${process.env.CAPTURAS}/${nombre}.png` }) : null);
const hace = (min) => new Date(Date.now() - min * 60000 - 6 * 3600000).toISOString().slice(0, 19).replace("T", " ");
const empleadoApp = { tipo_usuario: "Empleado", esEmpleado: true, id_usuario: 15, id_empleado: 15, id_empresa: 7, empresas: [7], nombre: "Carlos Ramírez", zona_horaria: "America/Mexico_City" };
function token(u) {
  const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
  const payload = Buffer.from(JSON.stringify({ ...u, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;
}

const PERMISO = { id: 31, hora_inicio: "10:00", hora_fin: "11:00", motivo: "Trámite en el banco", tratamiento: "repone" };
const REGRESO = { salio: "11:15", regreso: "12:20", minutos_fuera: 65, minutos_fuera_dia: 65, minutos_pedidos: 60, excedente: 5, tratamiento: "repone",
  hora_inicio: "10:00", hora_fin: "11:00", motivo: "Trámite en el banco" };

function backend() {
  const estado = { envios: [], fuera: false };
  const persona = { 1500: { nombre: "Carlos", apellido_paterno: "Ramírez", permiso: true }, 1001: { nombre: "Ana", apellido_paterno: "Torres", permiso: false } };
  async function manejar(route) {
    const req = route.request(); const url = new URL(req.url());
    const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS" };
    const json = (d) => route.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify(d) });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (url.pathname.startsWith("/api/empresas/check-subscription/")) return json({ hasActivePlan: true });
    if (url.origin === base && !url.pathname.startsWith("/api/")) return route.continue();
    if (url.hostname !== "api.prueba.invalid") return route.abort(); // nada sale a internet
    const p = url.pathname.replace(/^\/api/, "");
    if (p.endsWith("/users/verify/token")) return json({ user: empleadoApp });
    if (p.endsWith("/empresas/slug/fercom")) return json({ id_empresa: 7, nombre: "FercomAM" });
    if (p.endsWith("/eventos-checada")) return route.abort();
    if (p.endsWith("/registros-del-dia") || p.endsWith("/registros-del-dia-empleado")) {
      // Del más reciente al más antiguo: Carlos regresó de su permiso; Sofía salió con permiso; Luis salió normal.
      return json({ registrosHoy: [
        { nip: "1500", nombre: "Carlos Ramírez", entrada: hace(10), salida: null, estado: "Abierto" },
        { nip: "1600", nombre: "Sofía Méndez", entrada: hace(200), salida: hace(30), estado: "Cerrado", tipo_cierre: "permiso" },
        { nip: "1500", nombre: "Carlos Ramírez", entrada: hace(200), salida: hace(75), estado: "Cerrado", tipo_cierre: "permiso" },
        { nip: "1700", nombre: "Luis Pérez", entrada: hace(300), salida: hace(90), estado: "Cerrado", tipo_cierre: null },
      ], activosHoy: 1, totalRegistrosHoy: 4, zona_horaria: "America/Mexico_City", permiso_sale_regresa_hoy: PERMISO });
    }
    if (p.endsWith("/reloj/registrar") || p.endsWith("/reloj/registrar-facial")) {
      const ev = req.postDataJSON();
      estado.envios.push(ev);
      const quien = persona[ev.codigo] ?? persona[1500];
      const empleado = { nombre: quien.nombre, apellido_paterno: quien.apellido_paterno };
      const motivo = ev.motivo_salida ?? null;
      const accion = ev.accion ?? (motivo === "permiso" ? "salida_permiso" : motivo === "comida" ? "salida_comida" : motivo === "fin" ? "salida" : null);
      // Regresa de su permiso: la siguiente checada es entrada.
      if (estado.fuera && ev.codigo === "1500") {
        estado.fuera = false;
        return json({ message: "Entrada registrada", salida_programada: "18:00", regreso_permiso: REGRESO, empleado });
      }
      if (accion === "salida_permiso" && quien.permiso) {
        estado.fuera = true;
        return json({ message: "Salida con permiso registrada", salida_permiso: true, permiso_sale_regresa_hoy: PERMISO, empleado });
      }
      if (accion === "salida_comida") return json({ message: "Salida a comer registrada. ¡Buen provecho!", salida_programada: "18:00", regreso_comida: "13:15", empleado });
      if (accion === "salida") return json({ message: "Salida registrada", salida_programada: "18:00", puntualidad: { estado: "salio_antes", minutos: 405 }, empleado });
      if (quien.permiso) {
        return json({ requiereDecision: true, pregunta: "a_que_sales", opciones: ["salida_permiso", "salida_comida", "salida"],
          message: `${quien.nombre}, ¿a qué sales?`, permiso_sale_regresa_hoy: PERMISO, minutos_comida: 60, empleado });
      }
      // Sin permiso: la pregunta de comida de siempre.
      return json({ requiereDecision: true, opciones: ["salida_comida", "salida"], message: "¿Sales a comer o terminas tu jornada?", empleado });
    }
    return json({ data: [], results: [], employees: [], total: 0 });
  }
  return { estado, manejar };
}

const dentro = async (loc, t, que) => {
  const b = await loc.boundingBox();
  assert.ok(b, `${t.nombre}: ${que} visible`);
  assert.ok(b.x >= -0.5 && b.y >= -0.5 && b.x + b.width <= t.width + 0.5 && b.y + b.height <= t.height + 0.5, `${t.nombre}: ${que} dentro de la pantalla ${JSON.stringify(b)}`);
  return b;
};
const TAMANOS = [
  { nombre: "1440", width: 1440, height: 900 },
  { nombre: "390", width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
];
const espacio = (t) => String(t).replace(/\s+/g, " ").trim();

let exito = false;
const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
async function aWebp(png) {
  const pg = await (await browser.newContext()).newPage();
  const dataUrl = await pg.evaluate(async (b64png) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64png}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext("2d").drawImage(img, 0, 0);
    return c.toDataURL("image/webp", 0.8);
  }, png.toString("base64"));
  return Buffer.from(dataUrl.split(",")[1], "base64");
}
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }

  // ——— 1) Reloj de la empresa (kiosco) ———
  for (const t of TAMANOS) {
    const ctx = await browser.newContext({ viewport: { width: t.width, height: t.height }, isMobile: !!t.isMobile, hasTouch: !!t.hasTouch, deviceScaleFactor: t.deviceScaleFactor || 1, locale: "es-MX", timezoneId: "America/Mexico_City", permissions: ["camera"] });
    const { estado, manejar } = backend();
    await ctx.route("**/*", manejar);
    await ctx.addInitScript({ content: AUDIO_FALSO });
    const pg = await ctx.newPage();
    const errores = [];
    pg.on("pageerror", (e) => errores.push(e.message));
    await pg.goto(base + "/fercom", { waitUntil: "domcontentloaded" });
    await pg.locator("[data-metodo=codigo]").click({ timeout: 30000 });
    const codigo = pg.getByPlaceholder("Ingresa tu código");
    await codigo.waitFor({ state: "visible", timeout: 30000 });
    await dormir(2500);
    const registrar = pg.getByRole("button", { name: "Checar", exact: true });
    const teclear = async (c) => { await codigo.fill(c); await registrar.click(); };
    const tarjeta = pg.locator("[data-a-que-sales]");
    const resultado = pg.locator("[data-resultado-zona]");
    const sinScroll = () => pg.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight && document.scrollingElement.scrollWidth <= innerWidth);

    // «Últimos» (a 1440 junto al código): Regreso de permiso y Salida con permiso en violeta.
    if (t.nombre === "1440") {
      const ultimos = pg.locator("section[aria-label='Últimos registros']").filter({ visible: true });
      await ultimos.locator("li", { hasText: "Carlos Ramírez" }).waitFor({ timeout: 15000 });
      const regreso = ultimos.locator("li", { hasText: "Carlos Ramírez" }).locator("[data-tipo-ultimo]");
      assert.equal(await regreso.innerText(), "Regreso de permiso");
      const salida = ultimos.locator("li", { hasText: "Sofía Méndez" }).locator("[data-tipo-ultimo]");
      assert.equal(await salida.innerText(), "Salida con permiso");
      for (const l of [regreso, salida]) {
        assert.match(await l.evaluate((e) => getComputedStyle(e).color), /rgb\(109, 40, 217\)|oklch\(0\.491 0\.27 292\.581\)/, "violeta");
      }
      assert.equal(await ultimos.locator("li", { hasText: "Luis Pérez" }).locator("[data-tipo-ultimo]").innerText(), "Salida");
      await captura(pg, "ultimos-permiso-1440", ultimos);
    }

    // Con permiso: «Carlos, ¿a qué sales?» sobre la cámara con el permiso y las tres opciones.
    await teclear("1500");
    await tarjeta.waitFor({ timeout: 20000 });
    assert.equal(await tarjeta.getByRole("heading").innerText(), "Carlos, ¿a qué sales?");
    assert.equal(espacio(await tarjeta.locator("[data-permiso-hoy]").innerText()),
      "Tienes un permiso hoy: Sale y regresa de 10:00 a.m. a 11:00 a.m. · Trámite en el banco");
    const opciones = tarjeta.locator("[data-opcion]");
    assert.deepEqual(await opciones.evaluateAll((l) => l.map((b) => b.dataset.opcion)), ["salida_permiso", "salida_comida", "salida"]);
    assert.match(espacio(await opciones.nth(0).innerText()), /^Salgo con mi permiso Al regresar checa entrada; contamos lo que estés fuera Sugerido$/);
    assert.match(espacio(await opciones.nth(1).innerText()), /^Voy a comer Tu comida de 1 h$/);
    assert.match(espacio(await opciones.nth(2).innerText()), /^Ya me voy Termina tu jornada$/);
    assert.match(espacio(await tarjeta.locator("[data-cuenta-a-que-sales]").innerText()), /^Si no eliges en (10|9) s se guarda como «Salgo con mi permiso»\.$/);
    for (let i = 0; i < 3; i++) {
      const b = await dentro(opciones.nth(i), t, `opción ${i + 1}`);
      assert.ok(b.height >= 56, `${t.nombre}: opción táctil (${Math.round(b.height)} px)`);
      // Que se vea de verdad (nada recortado ni encima): el centro de la opción es la opción.
      assert.ok(await opciones.nth(i).evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }),
        `${t.nombre}: opción ${i + 1} a la vista`);
    }
    assert.ok(await sinScroll(), `${t.nombre}: una sola pantalla con la pregunta`);
    // En el kiosco va sobre la cámara (no tapa el panel de la derecha a 1440).
    if (t.nombre === "1440") {
      const cam = await pg.locator("[data-a-que-sales]").evaluate((el) => el.closest("section")?.getAttribute("aria-label") ?? el.parentElement.parentElement.tagName);
      assert.ok(cam, "dentro de la zona de la cámara");
    }
    await dormir(300);
    await captura(pg, `kiosco-${t.nombre}-sale`);
    if (t.nombre === "1440" && process.env.AYUDA) {
      const webp = await aWebp(await pg.screenshot());
      await writeFile("public/ayuda/capturas/permisos/reloj-a-que-sales.webp", webp);
      console.log(`captura de ayuda: ${Math.round(webp.length / 1024)} KB`);
    }
    await opciones.nth(0).click();
    await resultado.filter({ hasText: "Salida con permiso registrada" }).waitFor({ state: "visible", timeout: 20000 });
    assert.deepEqual([estado.envios.at(-1).codigo, estado.envios.at(-1).motivo_salida, estado.envios.at(-1).accion], ["1500", "permiso", undefined]);
    const fondo = await resultado.evaluate((e) => getComputedStyle(e).backgroundColor);
    assert.match(fondo, /rgb\(245, 243, 255\)|oklch\(0\.969 0\.016 293\.756\)/, `${t.nombre}: salida con permiso en violeta (${fondo})`);
    await dormir(400);
    await captura(pg, `kiosco-${t.nombre}-salida-con-permiso`);
    await resultado.waitFor({ state: "hidden", timeout: 10000 });

    // Regresa: «Bienvenido de tu permiso, Carlos» con Saliste / Regresaste / Fuera y lo de más.
    await teclear("1500");
    const regreso = pg.locator("[data-resultado-zona][data-regreso-permiso]");
    await regreso.waitFor({ timeout: 20000 });
    assert.match(espacio(await regreso.innerText()), /Bienvenido de tu permiso, Carlos/);
    assert.match(espacio(await regreso.innerText()), /Entrada registrada a las \d{1,2}:\d{2} (a|p)\.m\./);
    assert.equal(espacio(await regreso.locator("[data-datos-regreso]").innerText()), "Saliste 11:15 a.m. Regresaste 12:20 p.m. Fuera 1 h 05 min");
    assert.equal(await regreso.locator("[data-nota-regreso]").innerText(), "Pediste 1 h · los 5 min de más también van a tu permiso (se reponen).");
    await dentro(regreso.locator("[data-nota-regreso]"), t, "nota del regreso");
    assert.ok(await sinScroll(), `${t.nombre}: el regreso cabe en la pantalla`);
    await dormir(500);
    await captura(pg, `kiosco-${t.nombre}-regresa`);
    await regreso.waitFor({ state: "hidden", timeout: 12000 });

    // «Voy a comer» y «Ya me voy» mandan su motivo_salida.
    await teclear("1500");
    await tarjeta.waitFor({ timeout: 20000 });
    await tarjeta.locator("[data-opcion=salida_comida]").click();
    await resultado.filter({ hasText: "Salida a comer registrada" }).waitFor({ state: "visible", timeout: 20000 });
    assert.equal(estado.envios.at(-1).motivo_salida, "comida");
    await resultado.waitFor({ state: "hidden", timeout: 10000 });
    await teclear("1500");
    await tarjeta.waitFor({ timeout: 20000 });
    await tarjeta.locator("[data-opcion=salida]").click();
    await resultado.filter({ hasText: "Salida registrada" }).waitFor({ state: "visible", timeout: 20000 });
    assert.equal(estado.envios.at(-1).motivo_salida, "fin");
    await resultado.waitFor({ state: "hidden", timeout: 10000 });

    // Cancelar: no registra nada.
    const antes = estado.envios.length;
    await teclear("1500");
    await tarjeta.waitFor({ timeout: 20000 });
    await tarjeta.getByRole("button", { name: "Cancelar" }).click();
    await tarjeta.waitFor({ state: "hidden", timeout: 5000 });
    await dormir(11000);
    assert.equal(estado.envios.length, antes + 1, `${t.nombre}: cancelar no manda nada (ni a los 10 s)`);

    // Sin elegir: a los 10 s se guarda como «Salgo con mi permiso».
    if (t.nombre === "1440") {
      await teclear("1500");
      await tarjeta.waitFor({ timeout: 20000 });
      await dormir(4000);
      assert.match(await tarjeta.locator("[data-cuenta-a-que-sales]").innerText(), /en [5-7] s/, "la cuenta baja");
      await resultado.filter({ hasText: "Salida con permiso registrada" }).waitFor({ state: "visible", timeout: 10000 });
      assert.equal(estado.envios.at(-1).motivo_salida, "permiso", "a los 10 s: con mi permiso");
      await resultado.waitFor({ state: "hidden", timeout: 10000 });
      await teclear("1500"); // regresa
      await pg.locator("[data-regreso-permiso]").waitFor({ timeout: 20000 });
      await pg.locator("[data-regreso-permiso]").waitFor({ state: "hidden", timeout: 12000 });
    }

    // Sin permiso: nada cambia (la pregunta de comida de siempre, sin «¿A qué sales?»).
    await teclear("1001");
    await pg.getByRole("heading", { name: "¿Sales a comer?" }).waitFor({ timeout: 20000 });
    assert.equal(await tarjeta.count(), 0, `${t.nombre}: sin permiso no hay «¿A qué sales?»`);
    await pg.getByRole("button", { name: "Salir a comer" }).click();
    await resultado.filter({ hasText: "Salida a comer registrada" }).waitFor({ state: "visible", timeout: 20000 });
    assert.deepEqual([estado.envios.at(-1).accion, estado.envios.at(-1).motivo_salida], ["salida_comida", undefined]);
    await resultado.waitFor({ state: "hidden", timeout: 10000 });

    assert.deepEqual(errores, [], `${t.nombre}: sin errores de JavaScript`);
    console.log(`ok kiosco ${t.nombre}: «¿A qué sales?» sobre la cámara, motivo_salida por opción, 10 s, regreso, «Últimos» y sin permiso igual`);
    await ctx.close();
  }

  // ——— 2) Reloj de la app del empleado (por código) ———
  for (const t of [...TAMANOS].reverse()) {
    const ctx = await browser.newContext({ viewport: { width: t.width, height: t.height }, isMobile: !!t.isMobile, hasTouch: !!t.hasTouch, deviceScaleFactor: t.deviceScaleFactor || 1, locale: "es-MX", timezoneId: "America/Mexico_City", permissions: ["camera"] });
    await ctx.addCookies([{ name: "token", value: token(empleadoApp), url: base }]);
    const { estado, manejar } = backend();
    await ctx.route("**/*", manejar);
    const pg = await ctx.newPage();
    const errores = [];
    pg.on("pageerror", (e) => errores.push(e.message));
    await pg.goto(base + "/empleado/reloj-checador", { waitUntil: "domcontentloaded" });
    const tabCodigo = pg.getByRole("button", { name: /^Código$/ });
    if (t.width < 768) { await tabCodigo.waitFor({ timeout: 30000 }); await tabCodigo.click(); }
    const codigo = pg.getByPlaceholder("Ingresa tu código").filter({ visible: true }).first();
    await codigo.waitFor({ timeout: 30000 });
    await dormir(2500);
    await codigo.fill("1500");
    await codigo.press("Enter");
    const tarjeta = pg.locator("[data-a-que-sales]");
    await tarjeta.waitFor({ timeout: 20000 });
    assert.equal(await tarjeta.getByRole("heading").innerText(), "Carlos, ¿a qué sales?");
    for (const o of await tarjeta.locator("[data-opcion]").all()) {
      await dentro(o, t, "opción");
      assert.ok(await o.evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }), `app ${t.nombre}: opción a la vista`);
    }
    assert.ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `app ${t.nombre}: sin desborde horizontal`);
    await dormir(300);
    await captura(pg, `app-${t.nombre}-sale`);
    await tarjeta.locator("[data-opcion=salida_permiso]").click();
    await pg.getByText("Salida con permiso registrada").filter({ visible: true }).first().waitFor({ timeout: 20000 });
    assert.equal(estado.envios.at(-1).motivo_salida, "permiso");
    await captura(pg, `app-${t.nombre}-salida-con-permiso`);
    assert.deepEqual(errores, [], `app ${t.nombre}: sin errores de JavaScript`);
    console.log(`ok app ${t.nombre}: la misma pregunta en ventana y manda motivo_salida`);
    await ctx.close();
  }
  exito = true;
  console.log("OK «¿A qué sales?»: kiosco y app a 1440 y 390");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
