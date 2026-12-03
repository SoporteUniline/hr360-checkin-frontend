// Verificación en navegador de «Categorías de documentos» (03/12/2026): Configuración › Catálogos › Categorías de
// documentos (src/app/panel/catalogos/categorias-documentos). Backend simulado (nada sale a internet):
//   1. Lista con cuántos documentos tiene cada categoría; menú (Configuración › Catálogos) y paleta con el módulo.
//   2. Nueva categoría (ventana chica): POST con la empresa elegida; aparece en la lista.
//   3. Editar: PUT con el nombre nuevo.
//   4. Eliminar con documentos: se explica y NO se manda DELETE. Sin documentos: DELETE y desaparece. Si el servidor
//      responde 409 (subieron uno mientras tanto), la ventana pasa a «No se puede eliminar».
//   5. Varias empresas: el selector cambia la empresa consultada.
//   6. Biblioteca: «Ver categorías» lleva aquí. Sin el módulo Gestión documental: no está en el menú ni en el índice.
//   7. 1440 y 390 px: capturas, sin desborde horizontal; medidas del estándar.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta/capturas PLAYWRIGHT_MODULE_PATH=… node scripts/verify-categorias-documentos.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { OPCIONALES } from "../src/lib/modulos/catalogo.mjs";
import { revisarDiseno } from "./lib/reglasDiseno.mjs";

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
const captura = (pg, nombre) => (OUT ? pg.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: true }) : null);
const firmar = (tipo) => {
  const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
  const payload = Buffer.from(JSON.stringify({ tipo_usuario: tipo, id_usuario: -1, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;
};

const empresas = [
  { id_empresa: 10, nombre: "Uniline", estado: "Activo", zona_horaria: "America/Mexico_City" },
  { id_empresa: 11, nombre: "Uniline Norte", estado: "Activo", zona_horaria: "America/Mexico_City" },
];
const rh = { id_usuario: 7, tipo_usuario: "Recruiter", nombre: "Laura RH", id_empresa: 10, empresas: [10, 11], empresas_detalle: empresas, zona_horaria: "America/Mexico_City" };

let S;
const reiniciar = (conDocumentos = true) => {
  S = {
    modulos: conDocumentos ? [...OPCIONALES] : OPCIONALES.filter((c) => c !== "documentos"),
    siguiente: 20,
    categorias: [
      { id_categoria: 1, id_empresa: 10, nombre: "Políticas internas", color: "#3b82f6", documentos: 3 },
      { id_categoria: 2, id_empresa: 10, nombre: "Reglamentos", color: "#22c55e", documentos: 0 },
      { id_categoria: 3, id_empresa: 10, nombre: "Manuales", color: "#f97316", documentos: 0 },
      { id_categoria: 4, id_empresa: 11, nombre: "Seguridad e higiene", color: "#8b5cf6", documentos: 7 },
    ],
    // Categoría 3: la lista dice 0 documentos pero el servidor ya tiene uno (alguien lo subió mientras tanto).
    reales: { 3: 1 },
    pedidos: [],
  };
};
const sesion = () => ({ todos: false, modulos: { 10: S.modulos, 11: S.modulos } });

async function mocks(ctx) {
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base && !url.pathname.startsWith("/api/")) return route.continue();
    const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" };
    const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", headers: cors, body: JSON.stringify(data) });
    if (url.origin === base) return json({});
    if (url.origin !== API) return route.abort();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace(/^\/api/, "");
    const cuerpo = (() => { try { return req.postData() ? JSON.parse(req.postData()) : null; } catch { return null; } })();
    S.pedidos.push({ metodo: req.method(), p, q: url.search, cuerpo });
    let m;
    if (p === "/users/verify/token") return json({ message: "Token válido", user: rh, modulos: sesion() });
    if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });
    if (p === "/checador/gestion-documental/categorias" && req.method() === "GET") {
      const id = Number(url.searchParams.get("id_empresa"));
      return json({ ok: true, data: S.categorias.filter((c) => c.id_empresa === id) });
    }
    if (p === "/checador/gestion-documental/categorias" && req.method() === "POST") {
      const id_categoria = S.siguiente++;
      S.categorias.push({ id_categoria, id_empresa: cuerpo.id_empresa, nombre: cuerpo.nombre, color: cuerpo.color, documentos: 0 });
      return json({ ok: true, id_categoria }, 201);
    }
    if ((m = p.match(/^\/checador\/gestion-documental\/categorias\/(\d+)$/))) {
      const c = S.categorias.find((x) => x.id_categoria === Number(m[1]));
      if (!c) return json({ ok: false, error: "Categoría no encontrada" }, 404);
      if (req.method() === "PUT") { c.nombre = cuerpo.nombre; return json({ ok: true }); }
      if (req.method() === "DELETE") {
        const n = S.reales[c.id_categoria] ?? c.documentos;
        if (n > 0) {
          c.documentos = n;
          return json({ ok: false, documentos: n, error: `No se puede eliminar: la categoría tiene ${n} documentos.` }, 409);
        }
        S.categorias = S.categorias.filter((x) => x !== c);
        return json({ ok: true });
      }
    }
    if (p === "/checador/gestion-documental") return json({ ok: true, data: [] });
    return json({});
  });
}

const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const fila = (pg, nombre) => pg.locator("tr[data-fila-catalogo]", { hasText: nombre });
const deletes = () => S.pedidos.filter((x) => x.metodo === "DELETE");

let exito = false;
const errores = [];
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }

  // ——— 1. Lista, menú y paleta ———
  reiniciar();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await ctx.addCookies([{ name: "token", value: firmar("Recruiter"), url: base }]);
  await mocks(ctx);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errores.push(e.message));
  await page.goto(base + "/panel/catalogos/categorias-documentos", { waitUntil: "domcontentloaded" });
  await fila(page, "Políticas internas").waitFor({ timeout: 30000 });
  assert.equal(await page.locator("tr[data-fila-catalogo]").count(), 3, "las 3 categorías de la empresa 10");
  assert.equal(await fila(page, "Políticas internas").locator("[data-documentos]").innerText(), "3");
  assert.equal(await fila(page, "Reglamentos").locator("[data-documentos]").innerText(), "0");
  assert.ok(S.pedidos.some((x) => x.metodo === "GET" && x.p === "/checador/gestion-documental/categorias" && x.q === "?id_empresa=10"));
  await captura(page, "categorias-1440");
  // Menú lateral: Configuración › Catálogos › Categorías de documentos (abierto: es el grupo de la pantalla).
  await page.locator('[data-sidebar="sidebar"]').getByText("Categorías de documentos", { exact: true }).first().waitFor({ timeout: 10000 });
  // Medidas del estándar en la fila de filtros y en la ventana (BarraTabla es la pieza compartida de todas las listas).
  await revisarDiseno(page, false, "categorías 1440 filtros", "[role=search]", { estandar: true });

  // ——— 2. Nueva categoría ———
  await page.locator('[data-accion="nuevo"]').click();
  const ventana = page.getByRole("dialog");
  await ventana.getByText("Nueva categoría").first().waitFor();
  await ventana.locator("#categoria-nombre").fill("reglamentos");
  await ventana.locator('[data-accion="guardar"]').click();
  await ventana.getByText("Ya existe una categoría con ese nombre.").waitFor();
  assert.equal(S.pedidos.filter((x) => x.metodo === "POST").length, 0, "repetida: no se manda");
  await ventana.locator("#categoria-nombre").fill("Formatos de RH");
  await dormir(400); // termina la animación de la ventana
  await captura(page, "categorias-nueva-1440");
  await revisarDiseno(page, false, "categorías 1440 ventana", "[role=dialog]", { estandar: true });
  await ventana.locator('[data-accion="guardar"]').click();
  await fila(page, "Formatos de RH").waitFor();
  const post = S.pedidos.find((x) => x.metodo === "POST");
  assert.equal(post.cuerpo.id_empresa, 10);
  assert.equal(post.cuerpo.nombre, "Formatos de RH");

  // ——— 3. Editar ———
  await fila(page, "Reglamentos").getByRole("button", { name: "Editar" }).click();
  await page.getByRole("dialog").getByText("Editar categoría").waitFor();
  assert.equal(await page.locator("#categoria-nombre").inputValue(), "Reglamentos");
  await page.locator("#categoria-nombre").fill("Reglamento interior");
  await page.getByRole("dialog").locator('[data-accion="guardar"]').click();
  await fila(page, "Reglamento interior").waitFor();
  const put = S.pedidos.find((x) => x.metodo === "PUT");
  assert.equal(put.p, "/checador/gestion-documental/categorias/2");
  assert.deepEqual(put.cuerpo, { nombre: "Reglamento interior" });

  // ——— 4. Eliminar ———
  // Con documentos: se explica y no se manda nada.
  await fila(page, "Políticas internas").getByRole("button", { name: /Eliminar/ }).click();
  const bloqueo = page.locator("[data-eliminar-bloqueado]");
  await bloqueo.waitFor();
  assert.match(await bloqueo.innerText(), /3 documentos/);
  await dormir(400); // termina la animación de la ventana
  await captura(page, "categorias-eliminar-bloqueado-1440");
  await page.getByRole("dialog").locator('[data-accion="guardar"]').click();
  await bloqueo.waitFor({ state: "detached" });
  assert.equal(deletes().length, 0, "con documentos no se manda DELETE");
  // Sin documentos: se elimina.
  await fila(page, "Reglamento interior").getByRole("button", { name: "Eliminar" }).click();
  await page.locator("[data-eliminar-confirmar]").waitFor();
  await page.getByRole("dialog").locator('[data-accion="guardar"]').click();
  await fila(page, "Reglamento interior").waitFor({ state: "detached" });
  assert.equal(deletes().length, 1);
  assert.equal(deletes()[0].p, "/checador/gestion-documental/categorias/2");
  // Carrera: la lista dice 0, el servidor responde 409 con 1.
  await fila(page, "Manuales").getByRole("button", { name: "Eliminar" }).click();
  await page.locator("[data-eliminar-confirmar]").waitFor();
  await page.getByRole("dialog").locator('[data-accion="guardar"]').click();
  await page.locator("[data-eliminar-bloqueado]").waitFor();
  assert.match(await page.locator("[data-eliminar-bloqueado]").innerText(), /1 documento\b/);
  await page.getByRole("dialog").locator('[data-accion="guardar"]').click();
  assert.equal(await fila(page, "Manuales").count(), 1, "sigue en la lista");

  // ——— 5. Otra empresa ———
  await page.locator("[data-filtro-empresa] button").first().click();
  await page.getByRole("option", { name: "Uniline Norte" }).click();
  await fila(page, "Seguridad e higiene").waitFor();
  assert.equal(await page.locator("tr[data-fila-catalogo]").count(), 1);
  assert.ok(S.pedidos.some((x) => x.q === "?id_empresa=11"));
  await page.locator('[data-accion="nuevo"]').click();
  await page.locator("#categoria-nombre").fill("Protección civil");
  await page.getByRole("dialog").locator('[data-accion="guardar"]').click();
  await fila(page, "Protección civil").waitFor();
  assert.equal(S.pedidos.filter((x) => x.metodo === "POST").at(-1).cuerpo.id_empresa, 11, "se crea en la empresa elegida");

  // ——— 6. Biblioteca e índice ———
  await page.goto(base + "/panel/gestion-documental/biblioteca", { waitUntil: "domcontentloaded" });
  const ver = page.locator('[data-accion="ver-categorias"]');
  await ver.waitFor({ timeout: 30000 });
  assert.equal(await ver.getAttribute("href"), "/panel/catalogos/categorias-documentos");
  await captura(page, "biblioteca-ver-categorias-1440");
  await ver.click();
  await page.waitForURL(/\/panel\/catalogos\/categorias-documentos$/);
  await fila(page, "Políticas internas").waitFor();
  await page.goto(base + "/panel/catalogos", { waitUntil: "domcontentloaded" });
  await page.locator('a[href="/panel/catalogos/categorias-documentos"]', { hasText: "Categorías de documentos" }).first().waitFor({ timeout: 30000 });
  assert.deepEqual(errores, [], "sin errores en la página");
  await ctx.close();

  // ——— 6b. Sin el módulo Gestión documental ———
  reiniciar(false);
  const ctxSin = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await ctxSin.addCookies([{ name: "token", value: firmar("Recruiter"), url: base }]);
  await mocks(ctxSin);
  const sin = await ctxSin.newPage();
  await sin.goto(base + "/panel/catalogos", { waitUntil: "domcontentloaded" });
  await sin.locator('a[href="/panel/catalogos/departamentos"]').first().waitFor({ timeout: 30000 });
  await dormir(500);
  assert.equal(await sin.getByText("Categorías de documentos", { exact: true }).count(), 0, "ni en el menú ni en el índice");
  await sin.goto(base + "/panel/catalogos/categorias-documentos", { waitUntil: "domcontentloaded" });
  await sin.getByText(/no está activo/i).first().waitFor({ timeout: 30000 });
  assert.equal(S.pedidos.filter((x) => x.p.startsWith("/checador/gestion-documental")).length, 0, "sin el módulo no pide datos");
  await ctxSin.close();

  // ——— 7. 390 px ———
  reiniciar();
  const ctxTel = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "es-MX", timezoneId: "America/Mexico_City", isMobile: true, hasTouch: true });
  await ctxTel.addCookies([{ name: "token", value: firmar("Recruiter"), url: base }]);
  await mocks(ctxTel);
  const tel = await ctxTel.newPage();
  tel.on("pageerror", (e) => errores.push(e.message));
  await tel.goto(base + "/panel/catalogos/categorias-documentos", { waitUntil: "domcontentloaded" });
  await fila(tel, "Políticas internas").waitFor({ timeout: 30000 });
  assert.ok(await sinDesborde(tel), "390: sin desborde horizontal");
  await captura(tel, "categorias-390");
  await revisarDiseno(tel, true, "categorías 390 filtros", "[role=search]", { estandar: true });
  await tel.locator('[data-accion="nuevo"]').click();
  await tel.locator("#categoria-nombre").waitFor();
  assert.ok(await sinDesborde(tel), "390: ventana sin desborde");
  // (La ventana chica a 390 px tiene Cancelar/Guardar de 34 px: es de VentanaChica, compartida con Puestos; no se revisa aquí.)
  await dormir(400); // termina la animación de la ventana
  await captura(tel, "categorias-nueva-390");
  await tel.keyboard.press("Escape");
  await fila(tel, "Políticas internas").getByRole("button", { name: /Eliminar/ }).click();
  await tel.locator("[data-eliminar-bloqueado]").waitFor();
  await dormir(400); // termina la animación de la ventana
  await captura(tel, "categorias-eliminar-bloqueado-390");
  assert.deepEqual(errores, [], "sin errores en la página (390)");
  await ctxTel.close();

  console.log("OK: Categorías de documentos — lista con documentos por categoría, crear, editar, eliminar (bloqueado con documentos y con 409), varias empresas, «Ver categorías» en la biblioteca, sin el módulo no aparece, 1440 y 390 px.");
  exito = true;
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
