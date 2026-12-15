// Verificación en navegador de «Correos y reuniones» (docs/correos-reuniones.md) con el backend SIMULADO, a 1440 y 390:
//  1) Solo el Super Admin entra (RH sale de /dashboard). Menú: «Correos y reuniones» en el grupo Ventas, tras Cotizaciones.
//  2) Para quién: buscar un prospecto del CRM y elegirlo, escribir un correo libre (Enter), correo inválido con aviso y un
//     prospecto «No contactar» que no entra.
//  3) Tipo de reunión: sin editar reescribe asunto y mensaje; con el texto editado PREGUNTA («Conservar mi texto» /
//     «Usar la plantilla»).
//  4) Adjuntos: agregar y quitar; uno que pasaría de 20 MB se rechaza con aviso.
//  5) Vista previa «Así le llega»: el iframe pinta lo que regresa el servidor y el cuerpo que se pidió es el MISMO que se
//     envía (datos idénticos; los adjuntos por nombre y tamaño = los archivos que viajan).
//  6) «Enviarme una prueba» y «Enviar invitación» (con confirmación) → «Enviados» con el detalle por destinatario.
//  7) «Solo correo con documentos»: sin la sección de la reunión. 8) Ficha del prospecto → «Invitar a reunión» lo trae elegido.
// Revisa el estándar (13 px, campos y botones de 36 px, sin grises claros ni degradados) y que no haya desborde.
// CAPTURAS=<carpeta> guarda capturas. CORREOS_BACKEND=<ruta del backend> (opcional, solo para capturas locales) arma la
// vista previa con la función REAL del backend (modules/ventas/services/correosReuniones.js); sin ella, un HTML sencillo.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-correos-reuniones.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import path from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { revisarDiseno, revisarListaEstandar } from "./lib/reglasDiseno.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const NAVEGADOR = "https://api.prueba.invalid";
const libre = async () => { const s = createServer(); await new Promise((r) => s.listen(0, "127.0.0.1", r)); const p = s.address().port; await new Promise((r) => s.close(r)); return p; };
const port = await libre();
const base = `http://127.0.0.1:${port}`;
const secreto = crypto.randomBytes(24).toString("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (tipo) => {
  const cuerpo = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: tipo, exp: Math.floor(Date.now() / 1000) + 3600 })}`;
  return `${cuerpo}.${crypto.createHmac("sha256", secreto).update(cuerpo).digest("base64url")}`;
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 6000, que = "condición") => { for (let i = 0; i < ms / 100; i++) { if (await fn()) return; await dormir(100); } assert.fail(`no se cumplió: ${que}`); };
const CAPTURAS = process.env.CAPTURAS || "";
if (CAPTURAS) mkdirSync(CAPTURAS, { recursive: true });
const SIN_FLOTANTES = '[aria-label="Aviso de cookies"], [data-popup-venta], .fixed.bottom-5.right-5 { display: none !important; }';
const capturar = async (pagina, nombre, el = null) => {
  if (!CAPTURAS) return;
  await pagina.addStyleTag({ content: SIN_FLOTANTES }).catch(() => {});
  if (el) await el.screenshot({ path: `${CAPTURAS}/${nombre}.png` });
  else await pagina.screenshot({ path: `${CAPTURAS}/${nombre}.png`, fullPage: true });
};

// ── Backend simulado ────────────────────────────────────────────────────────────────────────────────────────────
const real = process.env.CORREOS_BACKEND ? require(path.resolve(process.env.CORREOS_BACKEND, "modules/ventas/services/correosReuniones.js")) : null;
const PROSPECTOS = [
  { id: 4, nombre: "Persona Uno Demo", empresa: "Empresa Uno Demo", correo: "uno@empresa-demo.mx", no_contactar: false },
  { id: 5, nombre: "Persona Dos Demo", empresa: "Empresa Dos Demo", correo: "dos@empresa-demo.mx", no_contactar: false },
  { id: 6, nombre: "Persona Tres Demo", empresa: "Empresa Tres Demo", correo: "tres@empresa-demo.mx", no_contactar: true },
];
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function previaSimulada(c) {
  const d = (c.destinatarios ?? [])[0];
  const p = d ? PROSPECTOS.find((x) => x.id === d.prospecto_id || x.correo === d.correo) : null;
  const nombre = (p?.nombre ?? d?.nombre ?? "").split(" ")[0];
  const pon = (t) => String(t ?? "").replace(/([ \t]?)\{nombre\}/g, (_, e) => (nombre ? `${e}${nombre}` : ""));
  if (real) {
    const { datos, error } = real.validarDatos(c, { borrador: true });
    if (error) return { error };
    const r = real.armarCorreoReunion({ datos, destinatario: { nombre: p?.nombre ?? d?.nombre }, remitente: { nombre: "Diego Demo", correo: "sistema@adamia.com.mx" }, adjuntos: real.adjuntosDeLista(c.adjuntos) });
    return { asunto: r.asunto, html: r.html, para: d ? { correo: d.correo, nombre: p?.nombre ?? d.nombre ?? null } : null };
  }
  if (c.modo === "reunion" && c.reunion?.enlace && !/^https:\/\//.test(c.reunion.enlace)) return { error: "El enlace debe empezar con https:// (cópialo completo de Zoom, Meet o Teams)." };
  const asunto = pon(c.asunto);
  const reunion = c.modo === "reunion" ? `<table data-reunion><tr><td>Cuándo</td><td>${esc(c.reunion?.fecha)} ${esc(c.reunion?.hora)} (hora de CDMX) · ${esc(c.reunion?.minutos)} min</td></tr><tr><td>Dónde</td><td>${esc(c.reunion?.enlace || c.reunion?.lugar)}</td></tr></table><p><a href="${esc(c.reunion?.enlace)}">Entrar a la reunión</a></p>` : "";
  const adj = (c.adjuntos ?? []).map((a) => `<li>${esc(a.nombre)}</li>`).join("");
  return { asunto, para: d ? { correo: d.correo, nombre: p?.nombre ?? d.nombre ?? null } : null,
    html: `<!doctype html><html><body style="font-family:sans-serif;margin:0;padding:24px"><p><b>ADAMIA</b></p><h1>${esc(asunto)}</h1><p style="white-space:pre-line">${esc(pon(c.mensaje))}</p>${reunion}<ul>${adj}</ul></body></html>` };
}
/** multipart/form-data → { datos, archivos: [{ nombre, tamano }] } */
function leerMultipart(req) {
  const tipo = req.headers()["content-type"] ?? "";
  const limite = /boundary=(?:"([^"]+)"|([^;]+))/.exec(tipo);
  assert.ok(limite, `multipart (${tipo})`);
  const sep = Buffer.from(`--${limite[1] ?? limite[2]}`);
  const cuerpo = req.postDataBuffer();
  const salida = { datos: null, archivos: [] };
  let i = cuerpo.indexOf(sep);
  while (i >= 0) {
    const sig = cuerpo.indexOf(sep, i + sep.length);
    if (sig < 0) break;
    const parte = cuerpo.subarray(i + sep.length + 2, sig - 2);
    const fin = parte.indexOf("\r\n\r\n");
    const cab = parte.subarray(0, fin).toString("utf8");
    const contenido = parte.subarray(fin + 4);
    const nombreCampo = /name="([^"]+)"/.exec(cab)?.[1];
    const archivo = /filename="([^"]*)"/.exec(cab)?.[1];
    if (nombreCampo === "datos") salida.datos = JSON.parse(contenido.toString("utf8"));
    else if (nombreCampo === "archivos") salida.archivos.push({ nombre: archivo, tamano: contenido.length });
    i = sig;
  }
  return salida;
}

const estado = { previas: [], pruebas: [], envios: [], enviados: [] };
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto } });
const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };
async function contexto(browser, opciones = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "es-MX", timezoneId: "America/Mexico_City", ...opciones });
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.origin !== NAVEGADOR) return route.abort();
    const responde = (o) => route.fulfill({ ...o, headers: { ...cors, ...(o.headers ?? {}) } });
    if (req.method() === "OPTIONS") return responde({ status: 204 });
    const p = url.pathname;
    if (p.endsWith("/users/verify/token")) return responde({ json: { user: { id_usuario: 1, tipo_usuario: "Admin", nombre: "Diego Demo", correo: "admin@empresa-demo.mx", empresas: [], empresas_detalle: [] } } });
    if (p === "/api/checador/correos-reuniones/config") return responde({ json: { ok: true, remitente: "sistema@adamia.com.mx", gmail_listo: true, historial_listo: true, aviso_migracion: null, mi_correo: "admin@empresa-demo.mx", mi_nombre: "Diego Demo" } });
    if (p === "/api/checador/correos-reuniones/prospectos") {
      const id = Number(url.searchParams.get("id"));
      const t = (url.searchParams.get("buscar") ?? "").toLowerCase();
      const lista = id ? PROSPECTOS.filter((x) => x.id === id) : PROSPECTOS.filter((x) => `${x.nombre} ${x.empresa} ${x.correo}`.toLowerCase().includes(t));
      return responde({ json: { ok: true, prospectos: lista } });
    }
    if (p === "/api/checador/correos-reuniones/vista-previa") {
      const c = req.postDataJSON();
      estado.previas.push(c);
      const r = previaSimulada(c);
      if (r.error) return responde({ status: 400, json: { ok: false, error: r.error, campo: "enlace" } });
      return responde({ json: { ok: true, ...r, remitente: "sistema@adamia.com.mx" } });
    }
    if (p === "/api/checador/correos-reuniones/prueba") { estado.pruebas.push(leerMultipart(req)); return responde({ json: { ok: true, correo: "admin@empresa-demo.mx", remitente: "sistema@adamia.com.mx" } }); }
    if (p === "/api/checador/correos-reuniones/enviar") {
      const m = leerMultipart(req);
      estado.envios.push(m);
      const id = estado.enviados.length + 1;
      estado.enviados.unshift({
        id, modo: m.datos.modo, tipo: m.datos.tipo, asunto: previaSimulada(m.datos).asunto, reunion_inicio: m.datos.reunion ? `${m.datos.reunion.fecha} ${m.datos.reunion.hora}` : null,
        reunion_minutos: m.datos.reunion?.minutos ?? null, reunion_enlace: m.datos.reunion?.enlace || null, reunion_lugar: m.datos.reunion?.lugar || null, con_calendario: Boolean(m.datos.reunion?.calendario),
        adjuntos: m.archivos.map((a) => ({ nombre: a.nombre, tamano: a.tamano, tipo: "application/pdf" })), total_destinatarios: m.datos.destinatarios.length, enviados: m.datos.destinatarios.length - 1, fallidos: 1,
        remitente: "sistema@adamia.com.mx", enviado_por: "Diego Demo", creado_en: "2026-12-15 12:30",
        destinatarios: m.datos.destinatarios.map((d, i) => ({ correo: d.correo, nombre: d.nombre ?? PROSPECTOS.find((x) => x.id === d.prospecto_id)?.nombre ?? null, prospecto_id: d.prospecto_id, estado: i === m.datos.destinatarios.length - 1 ? "fallido" : "enviado", error: i === m.datos.destinatarios.length - 1 ? "550 Buzón inexistente" : null, mensaje_id: `<id-${i}@gmail.demo>` })),
      });
      return responde({ json: { ok: true, id, enviados: m.datos.destinatarios.length - 1, fallidos: 1, resultados: [] } });
    }
    if (p === "/api/checador/correos-reuniones/enviados") return responde({ json: { ok: true, total: estado.enviados.length, pagina: 1, por_pagina: 10, envios: estado.enviados } });
    if (/^\/api\/checador\/ventas\/prospectos\/\d+$/.test(p)) {
      const pr = PROSPECTOS.find((x) => x.id === Number(p.split("/").pop()));
      return responde({ json: { ok: true, prospecto: { ...pr, celular: "+523311110004", etapa: "demo", canal: "otro", origen_tipo: "manual", etiquetas: [], revision: 1, creado_en: "2026-12-01 10:00:00", envios: 1 },
        historial: [{ id: 1, tipo: "reunion", texto: "Invitación a reunión (Demo) enviada por correo: Viernes 18 de diciembre de 2026 · 11:00 a.m. (hora de CDMX) · 45 min, Google Meet.", por: "Diego Demo", creado_en: "2026-12-15 12:30:00" }],
        tareas: [], comisiones: [], partners: [], ahora: "2026-12-15 12:00:00", canales: { whatsapp: false, correo: true } } });
    }
    return responde({ json: [] });
  });
  return ctx;
}
const sinDesborde = async (pagina, ancho, nombre) => {
  const w = await pagina.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(w <= ancho, `${nombre}: sin desborde horizontal (${w} > ${ancho})`);
};
const sinAdjuntos = (c) => { const { adjuntos, ...resto } = c; return resto; };
const MB = 1024 * 1024;
const FECHA = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10); // siempre en el futuro
const pdf = (n, bytes) => ({ name: n, mimeType: "application/pdf", buffer: Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(Math.max(0, bytes - 9), 32)]) });

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];
  const vigilar = (p) => p.on("pageerror", (e) => errores.push(e.message));

  // 1) RH (Recruiter) no entra.
  const ctxR = await contexto(browser);
  await ctxR.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
  const pr = await ctxR.newPage();
  await pr.goto(base + "/dashboard/correos-reuniones", { waitUntil: "domcontentloaded" });
  assert.doesNotMatch(new URL(pr.url()).pathname, /^\/dashboard/);
  await ctxR.close();

  for (const [ancho, alto, nombre] of [[1440, 900, "1440"], [390, 844, "390"]]) {
    const movil = ancho < 500;
    Object.assign(estado, { previas: [], pruebas: [], envios: [] });
    const ctx = await contexto(browser, { viewport: { width: ancho, height: alto }, ...(movil ? { isMobile: true, hasTouch: true } : {}) });
    await ctx.addCookies([{ name: "token", value: jwt("Admin"), url: base }]);
    const pg = await ctx.newPage();
    vigilar(pg);
    await pg.goto(base + "/dashboard/correos-reuniones", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Invitar a reunión", exact: true }).waitFor({ timeout: 20000 });
    const raiz = pg.locator("[data-pagina=correos-reuniones]");
    // El selector de modo cabe en la pantalla (la hoja recorta lo que se sale: no basta con revisar el scroll).
    for (const t of await pg.getByRole("tablist", { name: "Qué vas a mandar" }).getByRole("tab").all()) {
      const b = await t.boundingBox();
      assert.ok(b.x >= 0 && b.x + b.width <= ancho, `«${await t.innerText()}» se sale de la pantalla (${b.x}+${b.width})`);
    }
    if (!movil) {
      const grupo = pg.locator("[data-menu-grupo='Ventas']").first();
      assert.ok(await grupo.isVisible());
      // El botón del grupo y sus pantallas son hermanos (nav-main.jsx): se leen desde su contenedor.
      const nombres = (await grupo.locator("xpath=..").locator("a, button").allInnerTexts()).map((t) => t.trim()).filter(Boolean);
      const i = nombres.indexOf("Correos y reuniones");
      assert.ok(i > 0 && nombres[i - 1] === "Cotizaciones", `menú Ventas: ${nombres}`);
    }
    assert.match(await raiz.innerText(), /Sale de sistema@adamia\.com\.mx \(Gmail\)/);
    // La firma de quien envía en la plantilla.
    await esperar(async () => /Saludos,\nDiego$/.test(await pg.locator("#cr-mensaje").inputValue()), 6000, "firma en el mensaje");
    assert.equal(await pg.locator("#cr-asunto").inputValue(), "Te invito a conocer ADAMIA en una demo de 45 minutos");

    // 2) Para quién: prospecto del CRM, correo libre, inválido y «No contactar».
    const campo = pg.locator("#cr-destinatarios");
    await campo.fill("demo");
    await pg.getByRole("option", { name: /Empresa Uno Demo/ }).click();
    await raiz.locator("[data-destinatario='uno@empresa-demo.mx']").waitFor({ timeout: 4000 });
    assert.equal(await raiz.locator("[data-destinatario='uno@empresa-demo.mx']").innerText(), "Persona Uno Demo · uno@empresa-demo.mx");
    await campo.fill("demo");
    // Aparece deshabilitada (aria-disabled); aun así, al tocarla avisa y no entra.
    await pg.getByRole("option", { name: /Empresa Tres Demo/ }).click({ force: true });
    await pg.getByText("Empresa Tres Demo está marcado «No contactar» en Prospectos.").waitFor({ timeout: 4000 });
    assert.equal(await raiz.locator("[data-destinatario='tres@empresa-demo.mx']").count(), 0);
    await campo.fill("no-es-correo");
    await campo.press("Enter");
    await pg.getByText("«no-es-correo» no es un correo válido.").waitFor({ timeout: 4000 });
    await campo.fill("libre@empresa-demo.mx");
    await campo.press("Enter");
    await raiz.locator("[data-destinatario='libre@empresa-demo.mx']").waitFor({ timeout: 4000 });
    assert.equal(await raiz.locator("[data-destinatario]").count(), 2);

    // 3) Tipo: sin editar reescribe; editado pregunta.
    await pg.locator("[data-tipo=seguimiento]").click();
    assert.equal(await pg.locator("#cr-asunto").inputValue(), "Seguimiento: ¿cómo vas con la propuesta de ADAMIA?");
    assert.match(await pg.locator("#cr-mensaje").inputValue(), /resolver tus dudas sobre la propuesta/);
    await pg.locator("#cr-mensaje").fill("Hola {nombre},\n\nComo quedamos, te mando la invitación.\n\nSaludos,\nDiego");
    await pg.locator("[data-tipo=capacitacion]").click();
    const pregunta = pg.getByRole("alertdialog");
    await pregunta.getByText("¿Usar la plantilla de «Capacitación»?").waitFor({ timeout: 4000 });
    if (movil) await capturar(pg, `correos-pregunta-plantilla-${nombre}`);
    await pregunta.getByRole("button", { name: "Conservar mi texto" }).click();
    await pregunta.waitFor({ state: "detached", timeout: 4000 });
    assert.match(await pg.locator("#cr-mensaje").inputValue(), /Como quedamos/, "conserva lo que escribió");
    assert.equal(await pg.locator("[data-tipo=capacitacion]").getAttribute("aria-pressed"), "true");
    await pg.locator("[data-tipo=demo]").click();
    await pregunta.getByRole("button", { name: "Usar la plantilla" }).click();
    await pregunta.waitFor({ state: "detached", timeout: 4000 });
    assert.equal(await pg.locator("#cr-asunto").inputValue(), "Te invito a conocer ADAMIA en una demo de 45 minutos");

    // Reunión: fecha, hora, duración y enlace (sin https: error).
    await pg.locator("#cr-fecha").fill(FECHA);
    await pg.locator("#cr-hora").selectOption("11:00");
    await pg.locator("#cr-minutos").selectOption("45");
    await pg.locator("#cr-enlace").fill("http://meet.google.com/abc-defg-hij");
    await pg.locator("[data-accion=enviar]").click();
    await pg.getByText("El enlace debe empezar con https://").first().waitFor({ timeout: 4000 });
    assert.equal(estado.envios.length, 0);
    await pg.locator("#cr-enlace").fill("https://meet.google.com/abc-defg-hij");

    // 4) Adjuntos: agregar, quitar y el tope de 20 MB.
    const archivo = pg.locator("input[type=file]");
    await archivo.setInputFiles([pdf("Presentación ADAMIA.pdf", 2516582), pdf("Cotización COT-0042.pdf", 317440), pdf("Borrador.pdf", 2048)]);
    await raiz.locator("[data-adjunto='Borrador.pdf']").waitFor({ timeout: 4000 });
    await pg.getByRole("button", { name: "Quitar Borrador.pdf" }).click();
    await raiz.locator("[data-adjunto='Borrador.pdf']").waitFor({ state: "detached", timeout: 4000 });
    await archivo.setInputFiles([pdf("Video pesado.pdf", 18 * MB)]);
    await pg.getByText(/«Video pesado\.pdf»: pasaría de 20 MB en total/).waitFor({ timeout: 4000 });
    assert.equal(await raiz.locator("[data-adjunto]").count(), 2);
    assert.equal(await raiz.locator("[data-resumen-envio]").innerText(), "2 destinatarios · 2 adjuntos (2.7 MB)");

    // 5) Vista previa: el iframe pinta lo que arma el servidor para el primer destinatario.
    const previa = pg.locator("[data-vista-previa]");
    await esperar(async () => (await previa.locator("[data-asunto]").innerText()) === "Te invito a conocer ADAMIA en una demo de 45 minutos", 8000, "asunto en la vista previa");
    await esperar(async () => estado.previas.at(-1)?.adjuntos?.length === 2 && estado.previas.at(-1)?.reunion?.enlace === "https://meet.google.com/abc-defg-hij", 8000, "vista previa al día");
    assert.equal(await previa.locator("[data-para]").innerText(), "Persona Uno Demo · uno@empresa-demo.mx");
    const marco = pg.frameLocator("[data-html-previa]");
    await marco.getByText("Hola Persona,").first().waitFor({ timeout: 8000 });
    await marco.getByText("Entrar a la reunión").first().waitFor({ timeout: 4000 });
    assert.equal(await previa.locator("[data-html-previa]").getAttribute("sandbox"), "allow-same-origin", "sin scripts en la vista previa");
    await revisarDiseno(pg, movil, `correos y reuniones ${nombre}`, "[data-pagina=correos-reuniones]", { estandar: true });
    await sinDesborde(pg, ancho, `formulario ${nombre}`);
    await pg.evaluate(() => window.scrollTo(0, 0));
    await capturar(pg, `correos-reunion-${nombre}`);
    await capturar(pg, `correos-vista-previa-${nombre}`, previa);
    if (CAPTURAS && nombre === "1440") writeFileSync(`${CAPTURAS}/vista-previa-recibida.html`, previaSimulada(estado.previas.at(-1)).html);

    // 6) Enviarme una prueba: el mismo cuerpo que la vista previa, con los archivos.
    await pg.locator("[data-accion=prueba]").click();
    await pg.getByText("Prueba enviada a admin@empresa-demo.mx. Revisa tu bandeja.").waitFor({ timeout: 6000 });
    const ultimaPrevia = estado.previas.at(-1);
    assert.deepEqual(estado.pruebas.at(-1).datos, sinAdjuntos(ultimaPrevia), "la prueba lleva los mismos datos que la vista previa");
    assert.deepEqual(estado.pruebas.at(-1).archivos, ultimaPrevia.adjuntos.map((a) => ({ nombre: a.nombre, tamano: a.tamano })));

    // El aviso sale ARRIBA: no tapa la barra de Enviar (en celular ocupa todo el ancho).
    const aviso = await pg.getByText("Prueba enviada a admin@empresa-demo.mx. Revisa tu bandeja.").boundingBox();
    assert.ok(aviso.y < alto / 2, `el aviso va arriba (y=${aviso.y})`);
    // Enviar: confirma y manda lo mismo que se vio.
    await pg.locator("[data-accion=enviar]").click();
    const confirma = pg.getByRole("alertdialog");
    await confirma.getByText("¿Enviar la invitación?").waitFor({ timeout: 4000 });
    assert.match(await confirma.innerText(), /uno@empresa-demo\.mx, libre@empresa-demo\.mx/);
    await confirma.getByRole("button", { name: "Sí, enviar invitación" }).click();
    await esperar(async () => estado.envios.length === 1, 6000, "envío");
    const envio = estado.envios[0];
    assert.deepEqual(envio.datos, sinAdjuntos(ultimaPrevia), "vista previa = lo enviado (mismos datos)");
    assert.deepEqual(envio.archivos, ultimaPrevia.adjuntos.map((a) => ({ nombre: a.nombre, tamano: a.tamano })), "mismos adjuntos");
    assert.deepEqual(envio.datos.destinatarios, [{ correo: "uno@empresa-demo.mx", nombre: "Persona Uno Demo", prospecto_id: 4 }, { correo: "libre@empresa-demo.mx", nombre: null, prospecto_id: null }]);
    assert.deepEqual(envio.datos.reunion, { tipo: "demo", fecha: FECHA, hora: "11:00", minutos: 45, enlace: "https://meet.google.com/abc-defg-hij", lugar: "", calendario: true });
    await pg.getByText("Se enviaron 1 de 2. Revisa en «Enviados» cuál falló.").waitFor({ timeout: 6000 });

    // Enviados: la lista y el detalle por destinatario.
    await pg.getByRole("heading", { name: "Enviados", exact: true }).waitFor({ timeout: 6000 });
    const lista = pg.locator("[data-enviados]");
    await lista.getByText("1 de 2 enviados · 1 falló").filter({ visible: true }).first().waitFor({ timeout: 6000 });
    await lista.getByRole("button", { name: "Ver detalle" }).filter({ visible: true }).first().click();
    const detalle = lista.locator("[data-detalle-envio]").filter({ visible: true }).first();
    await detalle.waitFor({ timeout: 4000 });
    assert.match(await detalle.innerText(), /Persona Uno Demo · uno@empresa-demo\.mx[\s\S]*anotado en su ficha[\s\S]*550 Buzón inexistente/);
    assert.match(await detalle.innerText(), /Adjuntos: Presentación ADAMIA\.pdf \(2\.4 MB\), Cotización COT-0042\.pdf \(310 KB\)/);
    if (!movil) {
      assert.deepEqual(await lista.locator("table th").allTextContents(), ["Asunto", "Enviado", "Tipo", "Reunión", "Para", "Resultado", "Acciones"]);
      const t = await lista.locator("table").evaluate((x) => [x.parentElement.scrollWidth, x.parentElement.clientWidth]);
      assert.ok(t[0] <= t[1] + 1, `a 1440 la tabla de Enviados cabe sin desplazarse (${t})`);
    }
    await revisarListaEstandar(pg, "[data-enviados]", { nombre: `enviados ${nombre}` });
    await sinDesborde(pg, ancho, `enviados ${nombre}`);
    await capturar(pg, `correos-enviados-${nombre}`);

    // 7) Solo correo con documentos: sin la sección de la reunión.
    await pg.getByRole("tab", { name: "Nuevo envío" }).click();
    await pg.getByRole("heading", { name: "Invitar a reunión", exact: true }).waitFor({ timeout: 6000 });
    await pg.getByRole("tab", { name: "Solo correo con documentos" }).click();
    await pg.getByRole("heading", { name: "Enviar correo con documentos", exact: true }).waitFor({ timeout: 4000 });
    assert.equal(await raiz.locator("[data-seccion=reunion]").count(), 0);
    assert.equal(await pg.locator("#cr-asunto").inputValue(), "Documentos de ADAMIA");
    assert.equal(await pg.locator("[data-accion=enviar]").innerText(), "Enviar correo");
    await pg.locator("#cr-destinatarios").fill("dos@empresa-demo.mx");
    await pg.locator("#cr-destinatarios").press("Enter");
    await archivo.setInputFiles([pdf("Presentación ADAMIA.pdf", 2516582)]);
    await esperar(async () => estado.previas.at(-1)?.modo === "correo" && estado.previas.at(-1)?.adjuntos?.length === 1, 8000, "vista previa de solo correo");
    await esperar(async () => (await previa.locator("[data-asunto]").innerText()) === "Documentos de ADAMIA", 8000, "asunto del correo");
    await revisarDiseno(pg, movil, `solo correo ${nombre}`, "[data-pagina=correos-reuniones]", { estandar: true });
    await sinDesborde(pg, ancho, `solo correo ${nombre}`);
    await capturar(pg, `correos-solo-correo-${nombre}`);

    // 8) Ficha del prospecto → «Invitar a reunión» con el prospecto ya elegido.
    await pg.goto(base + "/dashboard/prospectos/5", { waitUntil: "domcontentloaded" });
    await pg.getByText("Invitación a reunión", { exact: true }).first().waitFor({ timeout: 10000 });
    await pg.getByRole("link", { name: "Invitar a reunión" }).click();
    await pg.waitForURL(/\/dashboard\/correos-reuniones\?prospecto=5$/, { timeout: 10000 });
    await pg.locator("[data-destinatario='dos@empresa-demo.mx']").waitFor({ timeout: 8000 });
    assert.equal(await pg.locator("[data-destinatario='dos@empresa-demo.mx']").innerText(), "Persona Dos Demo · dos@empresa-demo.mx");
    await ctx.close();
  }
  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK correos y reuniones: solo Super Admin, menú en Ventas tras Cotizaciones, prospecto del CRM y correo libre (inválido y «No contactar» con aviso), tipo reescribe sin editar y pregunta si se editó, adjuntar/quitar y tope de 20 MB, vista previa del servidor = cuerpo enviado (datos y adjuntos), «Enviarme una prueba», enviar con confirmación, «Enviados» con detalle, solo correo sin reunión, botón desde la ficha; estándar 13 px/36 px; 1440 y 390 sin desborde");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
