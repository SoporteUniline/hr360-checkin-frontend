// Verificación en navegador de «Propuesta ADAMIA» (docs/propuesta-adamia.md) con el backend SIMULADO, a 1440 y 390:
//  1) Solo el Super Admin entra (RH sale de /dashboard). Selector «Cotización libre | Propuesta ADAMIA» que lleva de una
//     pantalla a la otra; la cotización libre ya pinta «Así le llega» del servidor (sin selector de estilo).
//  2) Para quién: buscar en el CRM por el nombre, un prospecto «No contactar» no se puede elegir, elegir uno llena los
//     tres campos y el asunto sigue a la empresa. Sin datos, «Enviar» marca lo que falta y no manda nada.
//  3) Sus empleados: −/+ y escribir; el desglose y el total se recalculan al momento con la lista de precios que da el
//     servidor (aquí $62/$16, NO $60/$15), módulo con costo y cupón de la web como renglones aparte, IVA sí/no.
//  4) Un documento extra; vista previa del servidor = lo que se manda en la prueba y el envío (mismos datos + total_visto).
//  5) «Ver presentación» abre el PDF. «Enviarme una prueba» manda los tres automáticos: la presentación en PDF tiene 11
//     páginas apaisadas (960×540 pt) con los datos de la empresa y el total; el .pptx, 11 láminas con texto editable; la
//     cotización, los renglones y el total.
//  6) Enviar con confirmación; si los precios cambiaron (409) avisa y recarga la lista; al reintentar se manda y regresa
//     a Cotizaciones.
// Revisa el estándar (13 px, campos y botones de 36 px, sin grises claros ni degradados) y que no haya desborde.
//  7) (15/12/2026, maqueta «PropuestaCelular») En celular (390 y 360) la pantalla es otra: conmutador «Datos | Así le
//     llega», Sus empleados primero con − / + de 48 px que cambian el total de la barra FIJA (visible sin hacer scroll),
//     Asunto y Mensaje con «Editar», adjuntos en renglones, «⋯» abre la hoja con sus 5 opciones (Ver presentación,
//     Descargar PowerPoint = el .pptx de 11 láminas, Enviarme una prueba, Cambiar a cotización libre, Cancelar), letra
//     de 13 px o más, toques de 44 px o más y sin desborde. El escritorio (1440) sigue con las aserciones de siempre.
// CAPTURAS=<carpeta> guarda capturas y los archivos generados. PROPUESTA_BACKEND=<ruta del backend> (opcional, solo para
// capturas locales) arma la vista previa con la función REAL (modules/cotizaciones/services/propuesta.js).
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-propuesta-adamia.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import path from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import JSZip from "jszip";
import { revisarDiseno } from "./lib/reglasDiseno.mjs";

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
const real = process.env.PROPUESTA_BACKEND ? require(path.resolve(process.env.PROPUESTA_BACKEND, "modules/cotizaciones/services/propuesta.js")) : null;
// Precios que NO son los de siempre: la pantalla debe usar los de la lista, no números fijos.
const PRECIOS = {
  precio_activo: 62, precio_archivado: 16, vigente_desde: "2026-12-01",
  modulos: [{ clave: "nomina", nombre: "Nómina", cobro: "por_empleado", precio: 20 }, { clave: "permisos", nombre: "Permisos", cobro: "incluido", precio: 0 }],
  cupon: { codigo: "WEB10", tipo: "porcentaje", valor: 10, aplica_a: "plan", duracion: "siempre" },
};
const PROSPECTOS = [
  { id: 4, nombre: "Persona Uno Demo", empresa: "Empresa Uno Demo", correo: "uno@empresa-demo.mx", no_contactar: false },
  { id: 6, nombre: "Persona Tres Demo", empresa: "Empresa Tres Demo", correo: "tres@empresa-demo.mx", no_contactar: true },
];
const NOMBRES = (empresa) => ({ cotizacion: `Cotización ADAMIA — ${empresa}.pdf`, presentacion: `Presentación ADAMIA — ${empresa}.pdf`, presentacion_pptx: `Presentación ADAMIA — ${empresa}.pptx` });
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function previaSimulada(c) {
  const empresa = c.para?.empresa || "tu empresa";
  const extras = (c.adjuntos ?? []).map((a) => a.nombre);
  const adjuntos = [...Object.values(NOMBRES(empresa)), ...extras];
  const para = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.para?.correo ?? "") ? { correo: c.para.correo, nombre: c.para.nombre || null } : null;
  if (real) {
    const { datos } = real.validarPropuesta(c, { borrador: true });
    const calculo = real.calcularPropuesta(datos, PRECIOS);
    const r = real.armarCorreoPropuesta({ datos, calculo, remitente: { nombre: "Diego Demo", correo: "sistema@adamia.com.mx" }, adjuntos: [...Object.values(real.nombresAdjuntos(datos.para.empresa)), ...extras], urlContratar: "https://adamia.com.mx/contratar-plan?cupon=WEB10" });
    return { asunto: r.asunto, html: r.html, para };
  }
  const nombre = String(c.para?.nombre ?? "").split(" ")[0];
  const asunto = String(c.asunto ?? "");
  return { asunto, para,
    html: `<!doctype html><html><body style="font-family:sans-serif;margin:0;padding:24px"><p><b>ADAMIA</b></p><p style="white-space:pre-line">${esc(String(c.mensaje ?? "").replace(/\{nombre\}/g, nombre))}</p><p>Nuestra propuesta de valor</p><p><a href="https://adamia.com.mx/contratar-plan">Quiero empezar con ADAMIA</a></p><ul>${adjuntos.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></body></html>` };
}
/** multipart/form-data → { datos, partes: { campo: [{ nombre, tipo, contenido }] } } */
function leerMultipart(req) {
  const tipo = req.headers()["content-type"] ?? "";
  const limite = /boundary=(?:"([^"]+)"|([^;]+))/.exec(tipo);
  assert.ok(limite, `multipart (${tipo})`);
  const sep = Buffer.from(`--${limite[1] ?? limite[2]}`);
  const cuerpo = req.postDataBuffer();
  const salida = { datos: null, partes: {} };
  let i = cuerpo.indexOf(sep);
  while (i >= 0) {
    const sig = cuerpo.indexOf(sep, i + sep.length);
    if (sig < 0) break;
    const parte = cuerpo.subarray(i + sep.length + 2, sig - 2);
    const fin = parte.indexOf("\r\n\r\n");
    const cab = parte.subarray(0, fin).toString("utf8");
    const contenido = parte.subarray(fin + 4);
    const campo = /name="([^"]+)"/.exec(cab)?.[1];
    if (campo === "datos") salida.datos = JSON.parse(contenido.toString("utf8"));
    else (salida.partes[campo] ??= []).push({ nombre: /filename="([^"]*)"/.exec(cab)?.[1], tipo: /content-type:\s*([^\r\n]+)/i.exec(cab)?.[1], contenido: Buffer.from(contenido) });
    i = sig;
  }
  return salida;
}

const estado = { config: 0, previas: [], previasLibre: [], pruebas: [], envios: [], rechazar: 0 };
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
    if (p === "/api/checador/cotizaciones/config") return responde({ json: { nombre: "ADAMIA", correo: "sistema@adamia.com.mx", razon_social: "Empresa Emisora Demo", banco: { moneda: "MXN" } } });
    if (p === "/api/checador/cotizaciones/propuesta/config") {
      estado.config += 1;
      return responde({ json: { ok: true, remitente: "sistema@adamia.com.mx", gmail_listo: true, historial_listo: true, aviso_migracion: null, mi_correo: "admin@empresa-demo.mx", mi_nombre: "Diego Demo", precios: PRECIOS, url_contratar: "https://adamia.com.mx/contratar-plan?cupon=WEB10" } });
    }
    if (p === "/api/checador/correos-reuniones/prospectos") {
      const t = (url.searchParams.get("buscar") ?? "").toLowerCase();
      return responde({ json: { ok: true, prospectos: PROSPECTOS.filter((x) => `${x.nombre} ${x.empresa} ${x.correo}`.toLowerCase().includes(t)) } });
    }
    if (p === "/api/checador/cotizaciones/propuesta/vista-previa") {
      const c = req.postDataJSON();
      estado.previas.push(c);
      return responde({ json: { ok: true, ...previaSimulada(c), remitente: "sistema@adamia.com.mx" } });
    }
    if (p === "/api/checador/cotizaciones/vista-previa") {
      const c = req.postDataJSON();
      estado.previasLibre.push(c);
      const asunto = c.asunto || `Cotización ADAMIA para ${c.cliente?.empresa || "tu empresa"}`;
      return responde({ json: { ok: true, asunto, html: `<!doctype html><html><body><p>ADAMIA · Cotización</p><h1>${esc(asunto)}</h1></body></html>`, para: null } });
    }
    if (p === "/api/checador/cotizaciones/propuesta/prueba") { estado.pruebas.push(leerMultipart(req)); return responde({ json: { ok: true, correo: "admin@empresa-demo.mx", remitente: "sistema@adamia.com.mx" } }); }
    if (p === "/api/checador/cotizaciones/propuesta/enviar") {
      const m = leerMultipart(req);
      if (estado.rechazar > 0) {
        estado.rechazar -= 1;
        return responde({ status: 409, json: { ok: false, codigo: "PRECIOS_CAMBIARON", error: "La lista de precios cambió mientras armabas la propuesta. Revisa el total nuevo y vuelve a enviar." } });
      }
      estado.envios.push(m);
      return responde({ json: { ok: true, correo: m.datos.para.correo, folio: "PRO-261215-0001", en_crm: Boolean(m.datos.para.prospecto_id), guardada: true } });
    }
    if (p === "/api/checador/cotizaciones") return responde({ json: { ok: true, cotizaciones: [], total: 0 } });
    return responde({ json: [] });
  });
  return ctx;
}
const sinDesborde = async (pagina, ancho, nombre) => {
  const w = await pagina.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(w <= ancho, `${nombre}: sin desborde horizontal (${w} > ${ancho})`);
};
const sinAdjuntos = (c) => { const { adjuntos, ...resto } = c; return resto; };
const pdf = (n, bytes) => ({ name: n, mimeType: "application/pdf", buffer: Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(Math.max(0, bytes - 9), 32)]) });
const total = async (pg) => (await pg.locator("[data-total]").innerText()).trim();

async function textoPdf(bytes) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, disableFontFace: true }).promise;
  const paginas = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const pagina = await doc.getPage(i);
    const v = pagina.getViewport({ scale: 1 });
    const t = await pagina.getTextContent();
    paginas.push({ ancho: v.width, alto: v.height, texto: t.items.map((x) => x.str).join(" ").replace(/\s+/g, " ") });
  }
  return paginas;
}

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
  await pr.goto(base + "/dashboard/cotizaciones/propuesta", { waitUntil: "domcontentloaded" });
  assert.doesNotMatch(new URL(pr.url()).pathname, /^\/dashboard/);
  await ctxR.close();

  for (const [ancho, alto, nombre] of [[1440, 900, "1440"]]) {
    const movil = ancho < 500;
    Object.assign(estado, { config: 0, previas: [], previasLibre: [], pruebas: [], envios: [], rechazar: movil ? 0 : 1 });
    const ctx = await contexto(browser, { viewport: { width: ancho, height: alto }, ...(movil ? { isMobile: true, hasTouch: true } : {}) });
    await ctx.addCookies([{ name: "token", value: jwt("Admin"), url: base }]);
    const pg = await ctx.newPage();
    vigilar(pg);

    // Selector: de la cotización libre a la propuesta.
    await pg.goto(base + "/dashboard/cotizaciones/nueva", { waitUntil: "domcontentloaded" });
    const selector = pg.getByRole("tablist", { name: "Tipo de cotización" });
    await selector.waitFor({ timeout: 20000 });
    assert.equal(await selector.getByRole("tab", { name: "Cotización libre" }).getAttribute("aria-selected"), "true");
    // La cotización libre: «Así le llega» del servidor y sin selector de estilo.
    await esperar(async () => estado.previasLibre.length > 0, 8000, "vista previa de la cotización libre");
    assert.ok(!("estilo_correo" in estado.previasLibre.at(-1)), "la vista previa no manda estilo");
    await pg.locator("[data-vista-previa] [data-asunto]").getByText("Cotización ADAMIA para tu empresa").waitFor({ timeout: 8000 });
    assert.equal(await pg.getByText("Estilo", { exact: true }).count(), 0, "sin selector de estilo");
    await sinDesborde(pg, ancho, `cotización libre ${nombre}`);
    await capturar(pg, `cotizacion-libre-${nombre}`);
    await selector.getByRole("tab", { name: "Propuesta ADAMIA" }).click();
    await pg.waitForURL(/\/dashboard\/cotizaciones\/propuesta$/, { timeout: 10000 });
    await pg.getByRole("heading", { name: "Propuesta ADAMIA", exact: true }).waitFor({ timeout: 20000 });
    const raiz = pg.locator("[data-pagina=propuesta-adamia]");
    for (const t of await pg.getByRole("tablist", { name: "Tipo de cotización" }).getByRole("tab").all()) {
      const b = await t.boundingBox();
      assert.ok(b.x >= 0 && b.x + b.width <= ancho, `«${await t.innerText()}» se sale de la pantalla (${b.x}+${b.width})`);
    }
    assert.equal(await pg.getByRole("tab", { name: "Propuesta ADAMIA" }).getAttribute("aria-selected"), "true");
    assert.match(await raiz.innerText(), /Sale de sistema@adamia\.com\.mx/);
    await esperar(async () => /Saludos,\nDiego$/.test(await pg.locator("#pa-mensaje").inputValue()), 6000, "firma en el mensaje");
    assert.equal(await pg.locator("#pa-asunto").inputValue(), "Gracias por la reunión: la propuesta de ADAMIA para tu empresa");
    assert.equal(await raiz.locator("[data-adjunto-automatico]").count(), 3);

    // 2) Sin datos: marca lo que falta y no manda nada.
    await esperar(async () => (await pg.locator("[data-total]").count()) === 1, 8000, "precios cargados");
    await pg.locator("[data-accion=enviar]").click();
    await pg.getByText("Escribe el nombre de la persona.").waitFor({ timeout: 4000 });
    await pg.getByText("Escribe el correo de la persona.").waitFor({ timeout: 4000 });
    assert.equal(await pg.evaluate(() => document.activeElement?.id), "pa-nombre");
    assert.equal(estado.envios.length + estado.pruebas.length, 0);

    // Buscar en el CRM: «No contactar» no entra; elegir uno llena los tres.
    await pg.locator("#pa-nombre").fill("demo");
    const tres = pg.getByRole("option", { name: /Empresa Tres Demo/ });
    await tres.waitFor({ timeout: 4000 });
    assert.equal(await tres.getAttribute("aria-disabled"), "true");
    assert.match(await tres.innerText(), /No contactar/);
    await tres.click({ force: true });
    assert.equal(await pg.locator("#pa-correo").inputValue(), "");
    await pg.getByRole("option", { name: /Empresa Uno Demo/ }).click();
    assert.equal(await pg.locator("#pa-nombre").inputValue(), "Persona Uno Demo");
    assert.equal(await pg.locator("#pa-empresa").inputValue(), "Empresa Uno Demo");
    assert.equal(await pg.locator("#pa-correo").inputValue(), "uno@empresa-demo.mx");
    assert.equal(await raiz.locator("[data-prospecto-elegido]").getAttribute("data-prospecto-elegido"), "4");
    assert.equal(await pg.locator("#pa-asunto").inputValue(), "Gracias por la reunión: la propuesta de ADAMIA para Empresa Uno Demo");

    // 3) Empleados y total en vivo con la lista del servidor ($62/$16, Nómina $20 por activo, cupón 10 %).
    assert.equal(await total(pg), "$95.12"); // al abrir: 1 activo × 62 + Nómina 1 × 20 = 82 + IVA 13.12
    await pg.locator("#pa-activos").fill("23");
    await pg.locator("[data-contador=pa-activos] [data-paso=mas]").click();
    assert.equal(await pg.locator("#pa-activos").inputValue(), "24");
    await pg.locator("#pa-archivados").fill("6");
    // 24 × 62 = 1,488 + 6 × 16 = 96 + Nómina 24 × 20 = 480 → 2,064 + IVA 330.24 = 2,394.24
    await esperar(async () => (await total(pg)) === "$2,394.24", 4000, "total con módulo e IVA");
    const renglones = await raiz.locator("[data-desglose] [data-renglon]").evaluateAll((xs) => xs.map((x) => [x.dataset.renglon, x.innerText.replace(/\s+/g, " ").trim()]));
    assert.deepEqual(renglones.map((r) => r[0]), ["activos", "archivados", "modulo:nomina", "iva", "total", "cupon"]);
    assert.match(renglones[0][1], /24 activos × \$62 \$1,488\.00/);
    assert.match(renglones[1][1], /6 archivados × \$16 \$96\.00/);
    assert.match(renglones[2][1], /Módulo Nómina \(24 × \$20\) \$480\.00/);
    assert.match(renglones[5][1], /Cupón de la web WEB10/);
    assert.equal(await raiz.locator("[data-modulo=permisos]").count(), 0, "los módulos incluidos no aparecen");
    await pg.locator("[data-modulo=nomina]").uncheck();
    await esperar(async () => (await total(pg)) === "$1,837.44", 4000, "total sin módulo"); // 1,584 + 253.44
    await pg.locator("#pa-iva").uncheck();
    await esperar(async () => (await total(pg)) === "$1,584.00", 4000, "total sin IVA");
    assert.match(await raiz.locator("[data-renglon=total]").innerText(), /más IVA/);
    await pg.locator("#pa-iva").check();
    await esperar(async () => (await total(pg)) === "$1,837.44", 4000, "total con IVA otra vez");

    // 4) Un documento extra y la vista previa del servidor.
    await pg.locator("input[type=file]").setInputFiles([pdf("Contrato demo.pdf", 4096)]);
    await raiz.locator("[data-adjunto='Contrato demo.pdf']").waitFor({ timeout: 4000 });
    const previa = pg.locator("[data-vista-previa]");
    await esperar(async () => {
      const c = estado.previas.at(-1);
      return c?.para?.correo === "uno@empresa-demo.mx" && c.activos === 24 && c.archivados === 6 && c.con_iva === true && c.adjuntos?.length === 1 && Array.isArray(c.modulos) && c.modulos.length === 0;
    }, 8000, "vista previa al día");
    await esperar(async () => (await previa.locator("[data-asunto]").innerText()) === "Gracias por la reunión: la propuesta de ADAMIA para Empresa Uno Demo", 8000, "asunto en la vista previa");
    assert.equal(await previa.locator("[data-para]").innerText(), "Persona Uno Demo · uno@empresa-demo.mx");
    const marco = pg.frameLocator("[data-html-previa]");
    await marco.getByText("Quiero empezar con ADAMIA").first().waitFor({ timeout: 8000 });
    await marco.getByText("Contrato demo.pdf").first().waitFor({ timeout: 4000 });
    assert.match(await raiz.locator("[data-resumen-envio]").innerText(), /1 destinatario · 3 adjuntos automáticos \+ 1 documento · total \$1,837\.44 al mes/);
    await revisarDiseno(pg, movil, `propuesta ${nombre}`, "[data-pagina=propuesta-adamia]", { estandar: true });
    await sinDesborde(pg, ancho, `propuesta ${nombre}`);
    await pg.evaluate(() => window.scrollTo(0, 0));
    await capturar(pg, `propuesta-${nombre}`);
    await capturar(pg, `propuesta-vista-previa-${nombre}`, previa);
    if (CAPTURAS && nombre === "1440") writeFileSync(`${CAPTURAS}/correo-propuesta.html`, previaSimulada(estado.previas.at(-1)).html);

    // 5) «Ver presentación» abre el PDF en otra pestaña (Chromium sin visor de PDF, como el de las pruebas, lo descarga
    //    desde esa pestaña: también vale, y así se revisa que sea la presentación de 11 páginas).
    const [ventana] = await Promise.all([ctx.waitForEvent("page", { timeout: 60000 }), pg.locator("[data-accion=ver-presentacion]").click()]);
    const descarga = ventana.waitForEvent("download", { timeout: 90000 }).catch(() => null);
    await esperar(async () => ventana.isClosed() || ventana.url().startsWith("blob:") || (await Promise.race([descarga, dormir(50).then(() => undefined)])) !== undefined, 90000, "la presentación se abre");
    const bajada = await Promise.race([descarga, dormir(200).then(() => null)]);
    assert.ok(bajada || (!ventana.isClosed() && ventana.url().startsWith("blob:")), "la pestaña muestra o descarga el PDF");
    if (bajada) assert.equal((await textoPdf(readFileSync(await bajada.path()))).length, 11, "«Ver presentación» = la presentación de 11 páginas");
    if (!ventana.isClosed()) await ventana.close();

    // «Enviarme una prueba»: los mismos datos que la vista previa + el total visto, y los tres automáticos.
    await pg.locator("[data-accion=prueba]").click();
    await pg.getByText("Prueba enviada a admin@empresa-demo.mx. Revisa tu bandeja.").waitFor({ timeout: 60000 });
    const ultimaPrevia = estado.previas.at(-1);
    const prueba = estado.pruebas.at(-1);
    assert.deepEqual(prueba.datos, { ...sinAdjuntos(ultimaPrevia), total_visto: 1837.44 }, "la prueba lleva los mismos datos que la vista previa");
    assert.deepEqual((prueba.partes.archivos ?? []).map((a) => [a.nombre, a.contenido.length]), ultimaPrevia.adjuntos.map((a) => [a.nombre, a.tamano]));
    const [cot] = prueba.partes.cotizacion;
    const [pres] = prueba.partes.presentacion;
    const [ppt] = prueba.partes.presentacion_pptx;
    assert.equal(cot.contenido.subarray(0, 5).toString(), "%PDF-");
    assert.equal(pres.contenido.subarray(0, 5).toString(), "%PDF-");
    assert.equal(ppt.contenido.subarray(0, 2).toString(), "PK");
    // La presentación en PDF: 11 páginas apaisadas con la empresa y el total.
    const paginas = await textoPdf(pres.contenido);
    assert.equal(paginas.length, 11, "11 diapositivas");
    for (const p of paginas) assert.ok(Math.round(p.ancho) === 960 && Math.round(p.alto) === 540, `página apaisada 960×540 (${p.ancho}×${p.alto})`);
    // La portada lleva el nombre con espaciado entre letras: se compara sin espacios.
    assert.match(paginas[0].texto.replace(/\s/g, ""), /PARAEMPRESAUNODEMO/);
    assert.ok(paginas.some((p) => p.texto.includes("$1,837.44")), "el total en la presentación");
    assert.ok(paginas.some((p) => /IVA incluido/.test(p.texto)), "«IVA incluido» en la presentación");
    assert.ok(paginas.some((p) => p.texto.includes("Diego")), "quien vende, en el contacto");
    // El PowerPoint: 11 láminas con texto editable.
    const zip = await JSZip.loadAsync(ppt.contenido);
    const laminas = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
    assert.equal(laminas.length, 11, "11 láminas en el .pptx");
    let textos = "";
    for (const f of laminas) textos += ` ${(await zip.file(f).async("string")).match(/<a:t>[^<]*<\/a:t>/g)?.join(" ") ?? ""}`;
    assert.match(textos, /\$1,837\.44/);
    assert.match(textos, /Empresa Uno Demo|EMPRESA UNO DEMO/);
    // La cotización: renglones de la lista y el total.
    const cotTexto = (await textoPdf(cot.contenido)).map((p) => p.texto).join(" ");
    assert.match(cotTexto, /Empleados activos/);
    assert.match(cotTexto, /1,837\.44/);
    if (CAPTURAS && nombre === "1440") {
      writeFileSync(`${CAPTURAS}/presentacion.pdf`, pres.contenido);
      writeFileSync(`${CAPTURAS}/presentacion.pptx`, ppt.contenido);
      writeFileSync(`${CAPTURAS}/cotizacion.pdf`, cot.contenido);
    }

    // 6) Enviar: confirma; a 1440 el servidor responde primero que los precios cambiaron (409).
    const confirmarEnvio = async () => {
      await pg.locator("[data-accion=enviar]").click();
      const confirma = pg.getByRole("alertdialog");
      await confirma.getByText("¿Enviar la propuesta?").waitFor({ timeout: 4000 });
      assert.match(await confirma.innerText(), /Persona Uno Demo \(uno@empresa-demo\.mx\)[\s\S]*1 documento más[\s\S]*\$1,837\.44 al mes/);
      if (movil) await capturar(pg, `propuesta-confirmar-${nombre}`);
      await confirma.getByRole("button", { name: "Sí, enviar propuesta" }).click();
      await confirma.waitFor({ state: "detached", timeout: 4000 });
    };
    if (!movil) {
      const antes = estado.config;
      await confirmarEnvio();
      await pg.getByText(/La lista de precios cambió/).first().waitFor({ timeout: 60000 });
      await esperar(async () => estado.config > antes, 6000, "recarga la lista de precios");
      assert.equal(estado.envios.length, 0);
    }
    await confirmarEnvio();
    await esperar(async () => estado.envios.length === 1, 60000, "envío");
    assert.deepEqual(estado.envios[0].datos, prueba.datos, "lo enviado = lo que se vio");
    assert.deepEqual(Object.keys(estado.envios[0].partes).sort(), ["archivos", "cotizacion", "presentacion", "presentacion_pptx"]);
    await pg.getByText("Propuesta enviada a uno@empresa-demo.mx (folio PRO-261215-0001). Quedó anotada en su ficha.").waitFor({ timeout: 6000 });
    await pg.waitForURL(/\/dashboard\/cotizaciones$/, { timeout: 10000 });
    await ctx.close();
  }
  // 7) Celular: otro acomodo, las mismas acciones.
  {
    const [ancho, alto, nombre] = [390, 844, "390"];
    Object.assign(estado, { config: 0, previas: [], previasLibre: [], pruebas: [], envios: [], rechazar: 0 });
    const ctx = await contexto(browser, { viewport: { width: ancho, height: alto }, isMobile: true, hasTouch: true, acceptDownloads: true });
    await ctx.addCookies([{ name: "token", value: jwt("Admin"), url: base }]);
    // El nombre que la página pone a la descarga (Chromium sin locale UTF-8 lo cambia por «download» al guardarla).
    await ctx.addInitScript(() => {
      const clic = HTMLAnchorElement.prototype.click;
      window.__descargas = [];
      HTMLAnchorElement.prototype.click = function () { if (this.download) window.__descargas.push(this.download); return clic.call(this); };
    });
    const pg = await ctx.newPage();
    vigilar(pg);
    // La cotización libre en celular y su selector, como antes.
    await pg.goto(base + "/dashboard/cotizaciones/nueva", { waitUntil: "domcontentloaded" });
    const selector = pg.getByRole("tablist", { name: "Tipo de cotización" });
    await selector.waitFor({ timeout: 20000 });
    for (const t of await selector.getByRole("tab").all()) {
      const b = await t.boundingBox();
      assert.ok(b.x >= 0 && b.x + b.width <= ancho, `«${await t.innerText()}» se sale de la pantalla (${b.x}+${b.width})`);
    }
    await esperar(async () => estado.previasLibre.length > 0, 8000, "vista previa de la cotización libre");
    await sinDesborde(pg, ancho, `cotización libre ${nombre}`);
    await capturar(pg, `cotizacion-libre-${nombre}`);
    await selector.getByRole("tab", { name: "Propuesta ADAMIA" }).click();
    await pg.waitForURL(/\/dashboard\/cotizaciones\/propuesta$/, { timeout: 10000 });
    await pg.getByRole("heading", { name: "Propuesta ADAMIA", exact: true }).waitFor({ timeout: 20000 });
    const raiz = pg.locator("[data-pagina=propuesta-adamia]");
    await raiz.locator("[data-celular]").waitFor({ timeout: 4000 });
    assert.equal(await pg.getByRole("tablist", { name: "Tipo de cotización" }).count(), 0, "en celular el selector va en «⋯»");

    // Conmutador «Datos | Así le llega» y orden de las secciones.
    const conmutador = pg.getByRole("tablist", { name: "Qué ver" });
    const tabDatos = conmutador.getByRole("tab", { name: "Datos" });
    const tabAsi = conmutador.getByRole("tab", { name: "Así le llega" });
    assert.equal(await tabDatos.getAttribute("aria-selected"), "true");
    assert.deepEqual(await raiz.locator("[data-panel=datos] [data-seccion]").evaluateAll((xs) => xs.map((x) => x.dataset.seccion)), ["empleados", "para", "correo", "adjuntos"]);
    assert.equal(await raiz.locator("[data-vista-previa]").count(), 0, "la vista previa no va en Datos");

    // La barra fija: visible sin hacer scroll, con el total y «Enviar propuesta».
    const barra = pg.locator("[data-barra-celular]");
    const enVentana = async (que) => {
      const b = await barra.boundingBox();
      assert.ok(b && b.y >= 0 && b.y + b.height <= alto + 0.5, `${que}: la barra fija está en la pantalla (${b?.y}+${b?.height})`);
    };
    await pg.evaluate(() => window.scrollTo(0, 0));
    await enVentana("al abrir");
    assert.equal(await barra.evaluate((x) => getComputedStyle(x).position), "fixed");
    await esperar(async () => (await total(pg)) === "$95.12", 8000, "precios cargados en la barra");
    assert.match(await barra.innerText(), /Total al mes · IVA incluido/);

    // Asunto y mensaje: renglones con «Editar» que despliegan el campo.
    assert.equal(await pg.locator("#pa-asunto").count(), 0, "el asunto está plegado");
    await pg.locator("[data-accion=editar-mensaje]").click();
    await esperar(async () => /Saludos,\nDiego$/.test(await pg.locator("#pa-mensaje").inputValue()), 6000, "firma en el mensaje");
    await esperar(async () => (await pg.evaluate(() => document.activeElement?.id)) === "pa-mensaje", 2000, "al editar, el foco va al mensaje");
    await pg.locator("[data-accion=editar-mensaje]").click();
    assert.equal(await pg.locator("#pa-mensaje").count(), 0);
    await pg.locator("[data-accion=editar-asunto]").click();
    assert.equal(await pg.locator("#pa-asunto").inputValue(), "Gracias por la reunión: la propuesta de ADAMIA para tu empresa");
    await pg.locator("[data-accion=editar-asunto]").click();

    // Sin datos: marca lo que falta (de arriba abajo: la empresa primero) y no manda nada.
    await pg.locator("[data-accion=enviar]").click();
    await pg.getByText("Escribe el nombre de la empresa.").waitFor({ timeout: 4000 });
    await pg.getByText("Escribe el correo de la persona.").waitFor({ timeout: 4000 });
    await esperar(async () => (await pg.evaluate(() => document.activeElement?.id)) === "pa-empresa", 2000, "foco en la empresa");
    assert.match(await barra.innerText(), /Faltan o hay que corregir 3 datos/);
    assert.equal(estado.envios.length + estado.pruebas.length, 0);

    // CRM desde la empresa: «No contactar» no entra; elegir uno llena los tres.
    await pg.locator("#pa-empresa").fill("demo");
    const tres = pg.getByRole("option", { name: /Empresa Tres Demo/ });
    await tres.waitFor({ timeout: 4000 });
    assert.equal(await tres.getAttribute("aria-disabled"), "true");
    await pg.getByRole("option", { name: /Empresa Uno Demo/ }).click();
    assert.equal(await pg.locator("#pa-nombre").inputValue(), "Persona Uno Demo");
    assert.equal(await pg.locator("#pa-empresa").inputValue(), "Empresa Uno Demo");
    assert.equal(await pg.locator("#pa-correo").inputValue(), "uno@empresa-demo.mx");
    assert.equal(await raiz.locator("[data-prospecto-elegido]").getAttribute("data-prospecto-elegido"), "4");

    // − / + de 48 px cambian el total de la barra al momento.
    const pasos = raiz.locator("[data-contador] [data-paso]");
    for (const b of await pasos.all()) {
      const r = await b.boundingBox();
      assert.ok(r.width >= 47.5 && r.height >= 47.5, `botón − / + de 48 px (${r.width}×${r.height})`);
    }
    await pg.locator("[data-contador=pa-activos] [data-paso=mas]").click();
    assert.equal(await pg.locator("#pa-activos").inputValue(), "2");
    await esperar(async () => (await total(pg)) === "$190.24", 4000, "+ suma en la barra"); // (2×62 + 2×20) × 1.16
    await pg.locator("[data-contador=pa-activos] [data-paso=menos]").click();
    await esperar(async () => (await total(pg)) === "$95.12", 4000, "− resta en la barra");
    await pg.locator("#pa-activos").fill("23");
    await pg.locator("[data-contador=pa-activos] [data-paso=mas]").click();
    await pg.locator("#pa-archivados").fill("7");
    await pg.locator("[data-contador=pa-archivados] [data-paso=menos]").click();
    assert.equal(await pg.locator("#pa-archivados").inputValue(), "6");
    await esperar(async () => (await total(pg)) === "$2,394.24", 4000, "total con módulo e IVA");
    await pg.locator("[data-modulo=nomina]").uncheck();
    await esperar(async () => (await total(pg)) === "$1,837.44", 4000, "total sin módulo");
    await pg.locator("#pa-iva").uncheck();
    await esperar(async () => (await total(pg)) === "$1,584.00", 4000, "total sin IVA");
    assert.match(await barra.innerText(), /Total al mes · más IVA/);
    await pg.locator("#pa-iva").check();
    await esperar(async () => (await total(pg)) === "$1,837.44", 4000, "total con IVA otra vez");
    assert.match(await raiz.locator("[data-renglon=cupon]").innerText(), /Cupón de la web WEB10/);

    // Lo que se adjunta en renglones; un documento extra.
    assert.equal(await raiz.locator("[data-adjunto-automatico]").count(), 2, "Cotización · PDF y Presentación · PDF y PowerPoint");
    await pg.locator("input[type=file]").setInputFiles([pdf("Contrato demo.pdf", 4096)]);
    await raiz.locator("[data-adjunto='Contrato demo.pdf']").waitFor({ timeout: 4000 });
    await pg.getByText(/^Siempre van: tu costo mensual/).waitFor({ timeout: 2000 });
    await pg.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await enVentana("hasta abajo");
    // Lo último de la página no queda tapado por la barra.
    const ultimo = await pg.getByText(/^Siempre van: tu costo mensual/).boundingBox();
    assert.ok(ultimo.y + ultimo.height <= (await barra.boundingBox()).y, "la barra no tapa lo último");

    // Letra y toques para personas mayores: 13 px o más, toques de 44 px o más; y el estándar.
    const revisarCelular = async (donde) => {
      const r = await pg.evaluate(() => {
        const raiz = document.querySelector("[data-pagina=propuesta-adamia]");
        const visible = (el) => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
        const chicos = []; const toques = []; const pesos = [];
        for (const el of raiz.querySelectorAll("*")) {
          if (!visible(el) || el.closest(".sr-only, iframe")) continue;
          const s = getComputedStyle(el);
          const texto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (texto && parseFloat(s.fontSize) < 13) chicos.push(`${el.tagName} ${s.fontSize} «${el.textContent.trim().slice(0, 30)}»`);
          if (Number(s.fontWeight) >= 800) pesos.push(`${el.tagName} ${s.fontWeight}`);
          if (el.matches("button, a[href], [role=tab], [role=option], input:not([type=checkbox]):not([type=file]), textarea")) {
            const b = el.getBoundingClientRect();
            if (b.height < 43.5) toques.push(`${el.tagName} «${(el.textContent || el.getAttribute("aria-label") || el.id).trim().slice(0, 30)}» ${Math.round(b.width)}×${Math.round(b.height)}`);
          }
          if (el.matches("input[type=checkbox]")) {
            const fila = el.closest("label").getBoundingClientRect();
            if (fila.height < 43.5) toques.push(`casilla #${el.id} renglón de ${Math.round(fila.height)} px`);
          }
        }
        return { chicos, toques, pesos };
      });
      assert.deepEqual(r.chicos, [], `${donde}: letra de menos de 13 px`);
      assert.deepEqual(r.toques, [], `${donde}: toques de menos de 44 px`);
      assert.deepEqual(r.pesos, [], `${donde}: peso 800`);
    };
    await revisarCelular(`propuesta datos ${nombre}`);
    await revisarDiseno(pg, true, `propuesta datos ${nombre}`, "[data-pagina=propuesta-adamia]", { estandar: true });
    await sinDesborde(pg, ancho, `propuesta datos ${nombre}`);
    await pg.evaluate(() => window.scrollTo(0, 0));
    if (CAPTURAS) {
      await pg.addStyleTag({ content: SIN_FLOTANTES }).catch(() => {});
      await pg.screenshot({ path: `${CAPTURAS}/propuesta-${nombre}-pantalla.png` }); // lo que se ve al abrir, con la barra
    }
    await capturar(pg, `propuesta-${nombre}`);

    // «Así le llega»: la vista previa del servidor a lo ancho, al día con lo capturado.
    await tabAsi.click();
    assert.equal(await tabAsi.getAttribute("aria-selected"), "true");
    const previa = pg.locator("[data-vista-previa]");
    await previa.waitFor({ timeout: 4000 });
    assert.equal(await raiz.locator("[data-panel=datos]").count(), 0, "Datos se oculta");
    await esperar(async () => {
      const c = estado.previas.at(-1);
      return c?.para?.correo === "uno@empresa-demo.mx" && c.activos === 24 && c.archivados === 6 && c.con_iva === true && c.adjuntos?.length === 1 && c.modulos?.length === 0;
    }, 8000, "vista previa al día");
    await esperar(async () => (await previa.locator("[data-asunto]").innerText()) === "Gracias por la reunión: la propuesta de ADAMIA para Empresa Uno Demo", 8000, "asunto en la vista previa");
    assert.equal(await previa.locator("[data-para]").innerText(), "Persona Uno Demo · uno@empresa-demo.mx");
    await pg.frameLocator("[data-html-previa]").getByText("Quiero empezar con ADAMIA").first().waitFor({ timeout: 8000 });
    const ancho_previa = (await previa.boundingBox()).width;
    assert.ok(ancho_previa >= ancho - 34, `la vista previa va a lo ancho (${ancho_previa})`);
    await enVentana("en «Así le llega»");
    await revisarCelular(`propuesta así le llega ${nombre}`);
    await sinDesborde(pg, ancho, `propuesta así le llega ${nombre}`);
    if (CAPTURAS) {
      await pg.addStyleTag({ content: SIN_FLOTANTES }).catch(() => {});
      await pg.screenshot({ path: `${CAPTURAS}/propuesta-asi-le-llega-${nombre}.png` });
    }
    await tabDatos.click();
    await raiz.locator("[data-panel=datos]").waitFor({ timeout: 4000 });
    assert.equal(await pg.locator("#pa-activos").inputValue(), "24", "al volver a Datos sigue lo capturado");

    // «⋯» abre la hoja con sus 5 opciones (≥ 48 px).
    const hoja = pg.locator("[data-hoja-acciones]");
    const abrirHoja = async () => {
      await pg.locator("[data-accion=mas]").click();
      await hoja.waitFor({ timeout: 4000 });
    };
    await abrirHoja();
    const opciones = await hoja.locator("button:visible").evaluateAll((xs) => xs.map((x) => [x.textContent.trim(), x.getBoundingClientRect().height, x.getBoundingClientRect().right]));
    assert.deepEqual(opciones.map((o) => o[0]), ["Ver presentación (PDF)", "Descargar PowerPoint", "Enviarme una prueba", "Cambiar a cotización libre", "Cancelar"]);
    for (const [t, h, der] of opciones) assert.ok(h >= 48 && der <= ancho, `«${t}» de ${h} px dentro de la pantalla`);
    await sinDesborde(pg, ancho, `hoja de acciones ${nombre}`);
    if (CAPTURAS) { await dormir(700); await pg.screenshot({ path: `${CAPTURAS}/propuesta-hoja-${nombre}.png` }); } // ya sin la animación
    await hoja.getByRole("button", { name: "Cancelar" }).click();
    await hoja.waitFor({ state: "detached", timeout: 4000 });

    // Ver presentación (PDF) desde la hoja: la misma acción del escritorio.
    await abrirHoja();
    const [ventana] = await Promise.all([ctx.waitForEvent("page", { timeout: 60000 }), hoja.getByRole("button", { name: "Ver presentación (PDF)" }).click()]);
    await hoja.waitFor({ state: "detached", timeout: 4000 });
    const descargaVentana = ventana.waitForEvent("download", { timeout: 90000 }).catch(() => null);
    await esperar(async () => ventana.isClosed() || ventana.url().startsWith("blob:") || (await Promise.race([descargaVentana, dormir(50).then(() => undefined)])) !== undefined, 90000, "la presentación se abre");
    if (!ventana.isClosed()) await ventana.close();
    await esperar(async () => (await pg.locator("[data-accion=enviar]").isEnabled()), 60000, "termina de preparar");

    // Descargar PowerPoint: el mismo .pptx de 11 láminas que se adjunta.
    await abrirHoja();
    const [bajada] = await Promise.all([pg.waitForEvent("download", { timeout: 90000 }), hoja.getByRole("button", { name: "Descargar PowerPoint" }).click()]);
    assert.deepEqual(await pg.evaluate(() => window.__descargas), ["Presentación ADAMIA — Empresa Uno Demo.pptx"]);
    assert.ok(["Presentación ADAMIA — Empresa Uno Demo.pptx", "download"].includes(bajada.suggestedFilename()), bajada.suggestedFilename());
    const pptx = await JSZip.loadAsync(readFileSync(await bajada.path()));
    assert.equal(Object.keys(pptx.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length, 11, "el .pptx descargado tiene 11 láminas");

    // Enviarme una prueba desde la hoja.
    await esperar(async () => (await pg.locator("[data-accion=enviar]").isEnabled()), 60000, "termina de preparar");
    await abrirHoja();
    await hoja.getByRole("button", { name: "Enviarme una prueba" }).click();
    await pg.getByText("Prueba enviada a admin@empresa-demo.mx. Revisa tu bandeja.").waitFor({ timeout: 60000 });
    const prueba = estado.pruebas.at(-1);
    assert.deepEqual(prueba.datos, { ...sinAdjuntos(estado.previas.at(-1)), total_visto: 1837.44 }, "la prueba lleva los mismos datos que la vista previa");
    assert.deepEqual(Object.keys(prueba.partes).sort(), ["archivos", "cotizacion", "presentacion", "presentacion_pptx"]);

    // Enviar con confirmación y regresa a Cotizaciones.
    await pg.locator("[data-accion=enviar]").click();
    const confirma = pg.getByRole("alertdialog");
    await confirma.getByText("¿Enviar la propuesta?").waitFor({ timeout: 4000 });
    assert.match(await confirma.innerText(), /Persona Uno Demo \(uno@empresa-demo\.mx\)[\s\S]*1 documento más[\s\S]*\$1,837\.44 al mes/);
    await capturar(pg, `propuesta-confirmar-${nombre}`);
    await confirma.getByRole("button", { name: "Sí, enviar propuesta" }).click();
    await esperar(async () => estado.envios.length === 1, 60000, "envío");
    assert.deepEqual(estado.envios[0].datos, prueba.datos, "lo enviado = lo que se vio");
    await pg.waitForURL(/\/dashboard\/cotizaciones$/, { timeout: 10000 });

    // «Cambiar a cotización libre» desde la hoja.
    await pg.goto(base + "/dashboard/cotizaciones/propuesta", { waitUntil: "domcontentloaded" });
    await raiz.locator("[data-celular]").waitFor({ timeout: 20000 });
    await abrirHoja();
    await hoja.getByRole("button", { name: "Cambiar a cotización libre" }).click();
    await pg.waitForURL(/\/dashboard\/cotizaciones\/nueva$/, { timeout: 10000 });
    await ctx.close();

    // 360 px: nada se sale en Datos, en «Así le llega» ni en la hoja.
    const ctx3 = await contexto(browser, { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
    await ctx3.addCookies([{ name: "token", value: jwt("Admin"), url: base }]);
    const p3 = await ctx3.newPage();
    vigilar(p3);
    await p3.goto(base + "/dashboard/cotizaciones/propuesta", { waitUntil: "domcontentloaded" });
    await p3.locator("[data-celular]").waitFor({ timeout: 20000 });
    await esperar(async () => (await p3.locator("[data-total]").innerText()) === "$95.12", 8000, "precios a 360");
    await p3.locator("#pa-activos").fill("125000");
    await p3.locator("[data-accion=editar-mensaje]").click();
    await sinDesborde(p3, 360, "propuesta datos 360");
    if (CAPTURAS) await p3.screenshot({ path: `${CAPTURAS}/propuesta-360-pantalla.png` });
    await p3.getByRole("tab", { name: "Así le llega" }).click();
    await p3.locator("[data-html-previa]").waitFor({ timeout: 8000 });
    await sinDesborde(p3, 360, "propuesta así le llega 360");
    await p3.locator("[data-accion=mas]").click();
    await p3.locator("[data-hoja-acciones]").waitFor({ timeout: 4000 });
    await sinDesborde(p3, 360, "hoja 360");
    await ctx3.close();
  }

  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK propuesta ADAMIA: solo Super Admin, selector libre/propuesta (la libre con vista previa del servidor y sin estilos), faltantes marcados, CRM con «No contactar», asunto con la empresa, total en vivo con la lista del servidor (módulo, cupón, IVA sí/no), vista previa = prueba = envío, presentación PDF 11 páginas 960×540 y .pptx 11 láminas con texto, cotización PDF, 409 recarga precios, envío con confirmación; estándar 13 px/36 px; celular: Datos | Así le llega, − / + de 48 px con el total en la barra fija, «⋯» con 5 opciones (PDF, .pptx de 11 láminas, prueba, cotización libre), letra ≥ 13 px y toques ≥ 44 px; 1440, 390 y 360 sin desborde");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
