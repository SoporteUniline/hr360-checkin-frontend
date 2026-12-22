// Verificación en navegador de INC-016 (22/12/2026): «Guardar borrador» de una cotización manda «Cobrar IVA» y el
// descuento general que eligió el administrador (antes los perdía y el borrador quedaba con IVA y sin descuento).
// INC-COTIZACION-002: guardar otra vez manda el id del mismo borrador, «Enviar» también, y después de enviar guardar
// ya no lo manda (una cotización enviada no se modifica). Backend simulado. Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//                        CAPTURAS=/ruta node scripts/verify-cotizaciones-borrador.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { OPCIONALES } from "../src/lib/modulos/catalogo.mjs";

const REPO = process.cwd();
const OUT = process.env.CAPTURAS || null;
const API = "https://api.prueba.invalid";
const require = createRequire(REPO + "/package.json");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const secret = randomUUID();
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const next = spawn(process.execPath, [REPO + "/node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { cwd: REPO, stdio: "ignore", env: { ...process.env, JWT_SECRET: secret } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const firmar = (tipo) => {
  const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
  const payload = Buffer.from(JSON.stringify({ tipo_usuario: tipo, id_usuario: -1, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;
};
const empresas = [{ id_empresa: 10, nombre: "Uniline", estado: "Activo", zona_horaria: "America/Mexico_City" }];
const admin = { id_usuario: 1, tipo_usuario: "Admin", nombre: "Soporte ADAMIA", correo: "soporte@ejemplo.mx", id_empresa: 10, empresas: [10], empresas_detalle: empresas };
const sesion = () => ({ todos: true, modulos: { 10: [...OPCIONALES] } });
const emisor = { nombre: "ADAMIA", correo: "ventas@ejemplo.mx", banco: { moneda: "MXN" }, politicas: [] };
const pedidos = [];

const esperar = async (fn, msg, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { if (await fn()) return; await dormir(150); }
  assert.fail(msg);
};

const visible = (loc) => loc.locator("visible=true").first();

let exito = false;
const errores = [];
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  for (const [ancho, alto] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: "es-MX", timezoneId: "America/Mexico_City" });
    await ctx.addCookies([{ name: "token", value: firmar("Admin"), url: base }]);
    await ctx.route("**/*", async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin === base) return route.continue();
      if (url.origin !== API) return route.abort();
      const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" }, body: JSON.stringify(data) });
      if (req.method() === "OPTIONS") return json({});
      const p = url.pathname.replace(/^\/api/, "");
      let cuerpo = null;
      try { cuerpo = req.postData() ? JSON.parse(req.postData()) : null; } catch { cuerpo = null; }
      // «Enviar» va en multipart: el JSON viene en el campo «datos».
      if (!cuerpo && req.postData()) {
        const m = /name="datos"\r\n\r\n([\s\S]*?)\r\n--/.exec(req.postData());
        try { cuerpo = m ? JSON.parse(m[1]) : null; } catch { cuerpo = null; }
      }
      pedidos.push({ ancho, metodo: req.method(), ruta: p, cuerpo });
      if (p === "/users/verify/token") return json({ message: "Token válido", user: admin, modulos: sesion() });
      if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });
      if (p === "/checador/cotizaciones/config") return json(emisor);
      if (p === "/checador/cotizaciones" && req.method() === "GET") return json({ pagina: 1, por_pagina: 50, total: 2, filas: [
        { id: 51, folio: "COT-ENV-0051", cliente_nombre: "Ana", cliente_empresa: "Transportes Sur", cliente_correo: "ana@ejemplo.mx", total: 9000, moneda: "MXN", estado: "enviada", enviado_en: "2026-12-20 10:00:00", creado_en: "2026-12-20 09:00:00" },
        { id: 52, folio: "COT-BOR-0052", cliente_nombre: "Luis", cliente_empresa: "Ferretería Norte", cliente_correo: "luis@ejemplo.mx", total: 4500, moneda: "MXN", estado: "borrador", enviado_en: null, creado_en: "2026-12-21 09:00:00" },
      ] });
      if (/^\/checador\/cotizaciones\/\d+$/.test(p) && req.method() === "DELETE") return json({ ok: true });
      if (p === "/checador/cotizaciones/vista-previa") return json({ ok: true, asunto: "Cotización", html: "<p>Hola</p>", text: "Hola", para: null });
      if (p === "/checador/cotizaciones" && req.method() === "POST") return json({ ok: true, id: cuerpo?.id ?? 41, folio: cuerpo?.id ? "COT-261222-1234" : "COT-261222-5678" });
      if (p === "/checador/cotizaciones/enviar") {
        const n = pedidos.filter((x) => x.ancho === ancho && x.ruta === p).length;
        // INC-COTIZACION-003: 2.º envío → Gmail falla con el borrador ya guardado (id 77); 3.º → salió pero no se marcó.
        if (n === 2) return json({ error: "No se pudo enviar por Gmail: cuota", id: 77, folio: "COT-261222-7777" }, 502);
        if (n === 3) return json({ ok: true, via: "gmail", correo: "ana@ejemplo.mx", registrado: false, id: 77, folio: "COT-261222-7777", aviso: "La cotización se envió, pero no se pudo marcar como enviada: quedó como borrador con folio COT-261222-7777. No la reenvíes; avisa a soporte." });
        return json({ ok: true, via: "gmail", correo: "ana@ejemplo.mx", registrado: true, id: cuerpo?.id ?? 42, folio: "COT-261222-1234" });
      }
      return json({});
    });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(`${ancho}: ${e.message}`));
    await pg.goto(base + "/dashboard/cotizaciones/nueva", { waitUntil: "domcontentloaded" });
    await pg.getByRole("button", { name: "Guardar borrador" }).waitFor({ timeout: 30000 });
    await pg.locator('input[placeholder="Concepto"]').first().fill("Plan anual");
    await pg.locator('div:has(> label:text-is("P. unit.")) > input').first().fill("10000");
    await pg.locator('div:has(> label:text-is("Descuento general ($)")) > input').fill("1000");
    await pg.getByLabel("Cobrar IVA (16%)").uncheck();
    await pg.getByText("$9,000.00").first().waitFor();
    await pg.getByRole("button", { name: "Guardar borrador" }).click();
    await pg.getByText("Borrador guardado (folio COT-261222-5678).").waitFor();
    const post = pedidos.filter((x) => x.ancho === ancho && x.ruta === "/checador/cotizaciones" && x.metodo === "POST");
    assert.equal(post.length, 1, `${ancho}: un solo POST`);
    assert.equal("id" in post[0].cuerpo, false, `${ancho}: el primer guardado crea el borrador`);
    assert.equal(post[0].cuerpo.con_iva, false, `${ancho}: el borrador lleva «sin IVA»`);
    assert.equal(post[0].cuerpo.descuento_general, 1000, `${ancho}: el borrador lleva el descuento general`);
    assert.equal(post[0].cuerpo.conceptos[0].concepto, "Plan anual");
    if (OUT) await pg.screenshot({ path: `${OUT}/cotizacion-borrador-${ancho}.png`, fullPage: true });

    // INC-COTIZACION-002: guardar otra vez actualiza el mismo borrador (manda su id).
    await pg.getByRole("button", { name: "Guardar borrador" }).click();
    await pg.getByText("Borrador guardado (folio COT-261222-1234).").waitFor();
    const posts = () => pedidos.filter((x) => x.ancho === ancho && x.ruta === "/checador/cotizaciones" && x.metodo === "POST");
    assert.equal(posts()[1].cuerpo.id, 41, `${ancho}: el segundo guardado manda el id del borrador`);
    // Enviar ese borrador manda su id; luego guardar ya no (crea otra cotización).
    await pg.locator('div:has(> label:text-is("Correo del cliente")) > input').fill("ana@ejemplo.mx");
    pg.once("dialog", (d) => d.accept());
    await pg.getByRole("button", { name: /Enviar al cliente|Enviar cotización|^Enviar$/ }).first().click();
    await pg.getByText("Cotización enviada a ana@ejemplo.mx (folio COT-261222-1234).").waitFor();
    const envio = pedidos.filter((x) => x.ancho === ancho && x.ruta === "/checador/cotizaciones/enviar");
    assert.equal(envio.length, 1);
    assert.equal(envio[0].cuerpo?.id, 41, `${ancho}: «Enviar» manda el id del borrador`);
    await pg.getByRole("button", { name: "Guardar borrador" }).click();
    await esperar(() => posts().length === 3, `${ancho}: tercer guardado`);
    assert.equal("id" in posts()[2].cuerpo, false, `${ancho}: después de enviar, guardar crea otra cotización`);

    // INC-COTIZACION-003: Gmail falla → error visible y el reintento manda el id del borrador que guardó el servidor.
    const envios = () => pedidos.filter((x) => x.ancho === ancho && x.ruta === "/checador/cotizaciones/enviar");
    pg.once("dialog", (d) => d.accept());
    await pg.getByRole("button", { name: "Enviar al cliente" }).click();
    await pg.getByText("No se pudo enviar por Gmail: cuota").waitFor();
    pg.once("dialog", (d) => d.accept());
    await pg.getByRole("button", { name: "Enviar al cliente" }).click();
    await esperar(() => envios().length === 3, `${ancho}: reintento`);
    assert.equal(envios()[2].cuerpo?.id, 77, `${ancho}: el reintento usa el borrador ya guardado`);
    // Salió pero no quedó marcada: aviso (no «enviada» sin más).
    await pg.getByText(/quedó como borrador con folio COT-261222-7777/).waitFor();
    assert.equal(await pg.getByText(/^Cotización enviada a/).count(), 0, `${ancho}: no dice «enviada» como si todo estuviera bien`);

    // Decisión del dueño («Solo borrar borradores»): en el listado solo el borrador tiene «Borrar».
    await pg.goto(base + "/dashboard/cotizaciones", { waitUntil: "domcontentloaded" });
    await visible(pg.getByText("COT-BOR-0052")).waitFor({ timeout: 30000 });
    const botones = pg.getByRole("button", { name: "Borrar" }).locator("visible=true");
    assert.equal(await botones.count(), 1, `${ancho}: solo un «Borrar» (el del borrador)`);
    pg.once("dialog", (d) => d.accept());
    await botones.first().click();
    await esperar(() => pedidos.some((x) => x.ancho === ancho && x.metodo === "DELETE"), `${ancho}: DELETE`);
    const del = pedidos.filter((x) => x.ancho === ancho && x.metodo === "DELETE");
    assert.deepEqual(del.map((x) => x.ruta), ["/checador/cotizaciones/52"], `${ancho}: se borra el borrador, no la enviada`);
    if (OUT) await pg.screenshot({ path: `${OUT}/cotizaciones-lista-${ancho}.png`, fullPage: true });
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores de página");
  exito = true;
  console.log("✓ INC-016 · el borrador guarda «sin IVA» y el descuento general · INC-COTIZACION-002 · guardar y enviar usan el mismo borrador · INC-COTIZACION-003 · envío sin registro avisa y reintenta sin duplicar · solo los borradores se borran (1440 y 390)");
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
