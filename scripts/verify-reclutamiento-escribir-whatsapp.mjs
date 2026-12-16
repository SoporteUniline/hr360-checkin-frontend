// Verificación en navegador (16/12/2026): en la ficha de un candidato que llegó por la PÁGINA de empleo, RH puede
// escribirle desde su propio WhatsApp («Escribir por WhatsApp», wa.me con mensaje ya escrito, en otra pestaña). El
// candidato de WhatsApp conserva «Abrir chat» (conversación del agente) y no ve el botón nuevo. 1440 y 390 px.
// Backend simulado (nada sale a internet).
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=… node scripts/verify-reclutamiento-escribir-whatsapp.mjs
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
const captura = (pg, nombre) => (OUT ? pg.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: true }) : null);
const firmar = (tipo) => {
  const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
  const payload = Buffer.from(JSON.stringify({ tipo_usuario: tipo, id_usuario: -1, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;
};

const empresas = [{ id_empresa: 10, nombre: "Uniline", estado: "Activo", zona_horaria: "America/Mexico_City" }];
const rh = { id_usuario: 7, tipo_usuario: "Recruiter", nombre: "Laura RH", id_empresa: 10, empresas: [10], empresas_detalle: empresas, zona_horaria: "America/Mexico_City" };
const sesion = () => ({ todos: false, modulos: { 10: [...OPCIONALES] } });
const vacante = { id: 5, titulo: "Frontend Javascript developer", slug: "frontend-5", estado: "open", id_sucursal: 10, id_modalidad: 1, puestos: 2,
  descripcion: [{ type: "p", children: [{ text: "Hola" }] }], preguntas: [{ id: "name", base: true }], version_formulario: 1,
  avisos: { email: "", toTeam: true, toCandidate: true }, creada_en: "2026-12-01T10:00:00-06:00" };
const web = { id: 41, id_vacante: 5, nombre: "Ana María García", correo: "", telefono: "3171035768", recibida_en: "2026-12-16T09:00:00-06:00", etapa: "nuevo", tiene_cv: false, contratacion: {} };
const porWa = { id: 42, id_vacante: 5, nombre: "Mario Soto", correo: "", telefono: "525511112222", recibida_en: "2026-12-16T10:00:00-06:00", etapa: "nuevo", tiene_cv: false, contratacion: {},
  origen: "whatsapp", whatsapp: { id_conversacion: 21, id_entrevista: 3, ligada_a_pagina: false } };
const resumen = () => ({
  empresa: { id: 10, nombre: "Uniline", publica_bolsa: true },
  sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }],
  modalidades: [{ id: 1, nombre: "Presencial", requiere_sucursal: true, propia: false }],
  vacantes: [vacante], candidatos: [web, porWa], whatsapp: [], citas: [], eventos: [],
});
const detalle = (c) => ({ postulacion: { ...c, respuestas: [], notas: [], eventos: [{ id: 1, texto: "Postulación recibida", en: c.recibida_en }],
  vacante: { id: 5, titulo: vacante.titulo, puestos: 2, contratados: 0 }, sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }],
  ...(c.whatsapp ? { whatsapp: { ...c.whatsapp, calificacion: "incompleto", respuestas: [], ventana_abierta: true } } : {}) } });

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
    if (p === "/users/verify/token") return json({ message: "Token válido", user: rh, modulos: sesion() });
    if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });
    if (p === "/reclutamiento/panel/resumen") return json(resumen());
    if (p === "/reclutamiento/panel/postulaciones/41") return json(detalle(web));
    if (p === "/reclutamiento/panel/postulaciones/42") return json(detalle(porWa));
    return json({});
  });
}
const nuevoContexto = async (browser, viewport) => {
  const ctx = await browser.newContext({ viewport, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await ctx.addCookies([{ name: "token", value: firmar("Recruiter"), url: base }]);
  await mocks(ctx);
  return ctx;
};
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

let exito = false;
const errores = [];
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  for (const [ancho, alto] of [[1440, 900], [390, 844]]) {
    const ctx = await nuevoContexto(browser, { width: ancho, height: alto });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(`${ancho}: ${e.message}`));
    // Candidato de la página: botón «Escribir por WhatsApp» → wa.me con su número (52 + 10 dígitos) y mensaje escrito.
    await pg.goto(base + "/panel/reclutamiento/candidatos/41", { waitUntil: "domcontentloaded" });
    const exp = pg.getByRole("region", { name: "Expediente del candidato" });
    const boton = exp.locator("[data-escribir-whatsapp]");
    await boton.waitFor({ timeout: 30000 });
    assert.equal((await boton.innerText()).trim(), "Escribir por WhatsApp");
    const href = new URL(await boton.getAttribute("href"));
    assert.equal(href.origin + href.pathname, "https://wa.me/523171035768");
    assert.equal(href.searchParams.get("text"), "Hola Ana, te escribo por tu postulación a la vacante «Frontend Javascript developer».");
    assert.equal(await boton.getAttribute("target"), "_blank");
    assert.equal(await exp.locator("[data-abrir-chat]").count(), 0, "sin conversación del agente: no hay «Abrir chat»");
    assert.equal(await exp.locator("[data-entrevista-agente]").count(), 0, "sin caja de entrevista del agente");
    if (ancho === 390) {
      const caja = await boton.boundingBox();
      assert.ok(caja.height >= 44 - 0.5, `botón táctil ≥ 44 px (mide ${caja.height})`);
    }
    assert.ok(await sinDesborde(pg), `${ancho}: sin desborde horizontal`);
    await dormir(300);
    await captura(pg, `candidato-pagina-${ancho}`);
    // Candidato de WhatsApp: conserva «Abrir chat», sin el botón nuevo.
    await pg.goto(base + "/panel/reclutamiento/candidatos/42", { waitUntil: "domcontentloaded" });
    await exp.locator("[data-abrir-chat]").waitFor({ timeout: 30000 });
    assert.equal(await exp.locator("[data-escribir-whatsapp]").count(), 0);
    await captura(pg, `candidato-whatsapp-${ancho}`);
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores en la página");
  console.log("OK: «Escribir por WhatsApp» en candidatos de la página (wa.me, mensaje, otra pestaña, 44 px en celular); «Abrir chat» solo en los de WhatsApp; 1440 y 390 px.");
  exito = true;
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
