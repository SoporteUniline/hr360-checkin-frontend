// Verificación en navegador de INC-016 (22/12/2026): «Guardar borrador» de una cotización manda «Cobrar IVA» y el
// descuento general que eligió el administrador (antes los perdía y el borrador quedaba con IVA y sin descuento).
// Backend simulado. Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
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
      pedidos.push({ ancho, metodo: req.method(), ruta: p, cuerpo });
      if (p === "/users/verify/token") return json({ message: "Token válido", user: admin, modulos: sesion() });
      if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });
      if (p === "/checador/cotizaciones/config") return json(emisor);
      if (p === "/checador/cotizaciones/vista-previa") return json({ ok: true, asunto: "Cotización", html: "<p>Hola</p>", text: "Hola", para: null });
      if (p === "/checador/cotizaciones" && req.method() === "POST") return json({ ok: true, id: 1, folio: "COT-261222-1234" });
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
    await pg.getByText("Borrador guardado (folio COT-261222-1234).").waitFor();
    const post = pedidos.filter((x) => x.ancho === ancho && x.ruta === "/checador/cotizaciones" && x.metodo === "POST");
    assert.equal(post.length, 1, `${ancho}: un solo POST`);
    assert.equal(post[0].cuerpo.con_iva, false, `${ancho}: el borrador lleva «sin IVA»`);
    assert.equal(post[0].cuerpo.descuento_general, 1000, `${ancho}: el borrador lleva el descuento general`);
    assert.equal(post[0].cuerpo.conceptos[0].concepto, "Plan anual");
    if (OUT) await pg.screenshot({ path: `${OUT}/cotizacion-borrador-${ancho}.png`, fullPage: true });
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores de página");
  exito = true;
  console.log("✓ INC-016 · el borrador de la cotización guarda «sin IVA» y el descuento general (1440 y 390)");
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
