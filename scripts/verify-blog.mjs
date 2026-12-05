// Verificación en navegador del blog automático (docs/blog-automatico.md), con el backend SIMULADO, a 1440 y 390:
//  1) Backend caído → /blog muestra solo los 5 artículos fijos (nada se rompe).
//  2) Backend arriba → /blog con el artículo publicado de la base (portada, primero por ser el más nuevo); su página con
//     portada (width/height), fechas, índice, fuentes marcadas «Oficial», aviso legal, preguntas, relacionados, CTA y
//     compartir; un solo canonical; OG de tipo article con la imagen 1200×630; JSON-LD BlogPosting + FAQPage +
//     BreadcrumbList; RSS y sitemap con el artículo; un slug que no existe da 404.
//  3) /dashboard/blog (Admin): lista con estados, filtro por estado, «Generar ahora», ajustes; un artículo: editar el
//     título (PUT solo con lo que cambió y la revisión), 409 si otro guardó antes, «Publicar ahora» bloqueado sin fuente
//     oficial, despublicar con confirmación en línea, fuentes y descartadas. Un Recruiter no entra.
// Sin desborde horizontal a 1440 ni a 390. CAPTURAS=<carpeta> guarda capturas.
// Las lecturas del servidor de Next van a un backend local (BLOG_API_URL); las del navegador se interceptan.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-blog.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import http from "node:http";
import { createRequire } from "node:module";
import crypto from "node:crypto";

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
const CAPTURAS = process.env.CAPTURAS || "";
if (CAPTURAS) (await import("node:fs")).mkdirSync(CAPTURAS, { recursive: true });
const SIN_FLOTANTES = '.fixed.bottom-5.right-5, [aria-label="Aviso de cookies"], [data-popup-venta], [role=dialog] { display: none !important; }';

// ── Artículo de la base (lo que respondería GET /api/checador/blog/publico/:slug) ───────────────────────────────────
const SLUG = "aguinaldo-2026-cuanto-te-toca-y-como-calcularlo";
const parrafo = "El aguinaldo es una prestación obligatoria para todas las personas trabajadoras con relación laboral, sin importar si son de base, eventuales o de confianza. La ley fija un mínimo y la empresa puede dar más.";
const ARTICULO = {
  slug: SLUG, titulo: "Aguinaldo 2026: cuánto te toca y cómo calcularlo paso a paso", titulo_seo: "Aguinaldo 2026: cuánto te toca y cómo calcularlo",
  descripcion: "Quién tiene derecho al aguinaldo, cuándo se paga y cómo calcularlo con un ejemplo sencillo, con fuentes oficiales.", extracto: "Plazo, monto mínimo y un ejemplo de cálculo.",
  categoria: "Prestaciones", lectura_min: 6, publicado_en: "2026-11-30T09:00:00-06:00", actualizado_en: "2026-12-01T10:30:00-06:00", palabras_clave: ["aguinaldo", "artículo 87"],
  portada: { tipo: "portada", ruta: "/checador/blog/publico/imagen/3/portada?v=1", alt: "Ilustración: Aguinaldo 2026", ancho: 1200, alto: 630 },
  imagenes: [{ tipo: "portada", ruta: "/checador/blog/publico/imagen/3/portada?v=1", alt: "Ilustración: Aguinaldo 2026", ancho: 1200, alto: 630 }],
  contenido: {
    resumen: ["Se paga antes del 20 de diciembre.", "Son al menos 15 días de salario.", "Si no trabajaste todo el año, te toca la parte proporcional."],
    secciones: [
      { id: "s1", h2: "¿Qué dice la ley sobre el aguinaldo?", bloques: [{ tipo: "p", texto: `${parrafo} El **artículo 87** de la Ley Federal del Trabajo lo regula.` }, { tipo: "h3", texto: "¿Quién tiene derecho?" }, { tipo: "lista", items: ["Personas de base y eventuales.", "Personal de confianza.", "Quien dejó la empresa antes de diciembre (parte proporcional)."] }], fuentes: [1] },
      { id: "s2", h2: "Cómo calcular el aguinaldo", bloques: [{ tipo: "pasos", items: ["Toma el salario diario.", "Multiplícalo por 15.", "Si trabajaste menos de un año, multiplica por los días trabajados entre 365."] }, { tipo: "ejemplo", titulo: "Ejemplo con salario de $400 al día", texto: "400 × 15 = $6,000 de aguinaldo si trabajaste todo el año. Con 180 días: 6,000 × 180 ÷ 365 = $2,958.90." }], fuentes: [1, 2] },
      { id: "s3", h2: "¿Cuándo se paga y qué pasa si no se paga?", bloques: [{ tipo: "p", texto: parrafo }, { tipo: "nota", texto: "Si la empresa no paga a tiempo, puedes acudir a la PROFEDET para recibir orientación gratuita." }], fuentes: [2] },
      { id: "s4", h2: "Errores comunes al pagarlo", bloques: [{ tipo: "p", texto: `${parrafo} Revisa también la [calculadora de aguinaldo](/calculadora-aguinaldos).` }], fuentes: [] },
    ],
    adamia: { texto: "ADAMIA calcula el aguinaldo con los días trabajados de cada persona y lo deja listo en la nómina.", enlaces: [{ ruta: "/calculadora-aguinaldos", texto: "Calculadora de aguinaldo" }, { ruta: "/funcionalidades/nomina", texto: "Nómina en ADAMIA" }] },
  },
  faq: [
    { p: "¿Cuándo se paga el aguinaldo?", r: "Antes del **20 de diciembre** de cada año." },
    { p: "¿Cuántos días de aguinaldo me tocan?", r: "Al menos 15 días de salario." },
    { p: "¿Me toca aguinaldo si renuncié?", r: "Sí, la parte proporcional al tiempo trabajado." },
    { p: "¿El aguinaldo paga impuestos?", r: "Hay una parte exenta; revisa la Ley del ISR." },
  ],
  fuentes: [
    { n: 1, url: "https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf", nombre: "Ley Federal del Trabajo (Cámara de Diputados)", fecha: null, oficial: true },
    { n: 2, url: "https://www.gob.mx/profedet/articulos/aguinaldo", nombre: "PROFEDET · Aguinaldo", fecha: "2026-11-20", oficial: true },
    { n: 3, url: "https://www.elcontribuyente.mx/2026/11/aguinaldo-un-enlace-bastante-largo-que-no-debe-desbordar-en-el-celular", nombre: "El Contribuyente", fecha: "2026-11-25", oficial: false },
  ],
  aviso_legal: "Este artículo es informativo y no sustituye la asesoría de un abogado laboral o contador.", palabras: 1040,
};

// ── Backend local para las lecturas del servidor de Next ───────────────────────────────────────────────────────────
const backend = { caido: true, pedidos: [] };
const api = http.createServer((req, res) => {
  backend.pedidos.push(req.url);
  if (backend.caido) { req.socket.destroy(); return; }
  const u = new URL(req.url, "http://x");
  const json = (s, o) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (u.pathname === "/api/checador/blog/publico") {
    const { contenido: _c, faq: _f, fuentes: _fu, imagenes: _i, palabras_clave: _p, aviso_legal: _a, palabras: _w, ...min } = ARTICULO;
    return json(200, { ok: true, articulos: [min], total: 1, pagina: 1, por_pagina: 100 });
  }
  if (u.pathname === `/api/checador/blog/publico/${SLUG}`) return json(200, { ok: true, articulo: ARTICULO });
  return json(404, { ok: false, error: "No existe ese artículo." });
});
const apiPort = await libre();
await new Promise((r) => api.listen(apiPort, "127.0.0.1", r));

const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
  stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto, BLOG_API_URL: `http://127.0.0.1:${apiPort}/api` },
});

// ── Panel: estado del backend simulado del navegador ───────────────────────────────────────────────────────────────
// Imagen de prueba (ilustración plana con la paleta de ADAMIA, sin texto) en lugar de la que generaría Gemini.
const ILUSTRACION = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#eff6ff"/>
<circle cx="980" cy="140" r="90" fill="#bfdbfe"/><rect x="0" y="470" width="1200" height="160" fill="#dbeafe"/>
<rect x="150" y="300" width="380" height="24" rx="12" fill="#1d4ed8"/><rect x="180" y="324" width="16" height="150" fill="#1e3a8a"/><rect x="484" y="324" width="16" height="150" fill="#1e3a8a"/>
<rect x="250" y="190" width="180" height="110" rx="10" fill="#2563eb"/><rect x="264" y="204" width="152" height="82" rx="6" fill="#ffffff"/><rect x="282" y="222" width="70" height="10" rx="5" fill="#93c5fd"/><rect x="282" y="244" width="110" height="10" rx="5" fill="#bfdbfe"/>
<circle cx="640" cy="215" r="42" fill="#1e40af"/><rect x="596" y="262" width="88" height="150" rx="40" fill="#2563eb"/><rect x="600" y="400" width="30" height="80" rx="12" fill="#1e3a8a"/><rect x="650" y="400" width="30" height="80" rx="12" fill="#1e3a8a"/>
<circle cx="820" cy="235" r="38" fill="#60a5fa"/><rect x="780" y="278" width="80" height="140" rx="36" fill="#93c5fd"/><rect x="786" y="406" width="28" height="74" rx="12" fill="#3b82f6"/><rect x="826" y="406" width="28" height="74" rx="12" fill="#3b82f6"/>
<rect x="900" y="250" width="150" height="190" rx="14" fill="#ffffff" stroke="#2563eb" stroke-width="6"/><rect x="900" y="250" width="150" height="44" rx="14" fill="#2563eb"/>
<g fill="#93c5fd"><rect x="920" y="312" width="24" height="24" rx="5"/><rect x="963" y="312" width="24" height="24" rx="5"/><rect x="1006" y="312" width="24" height="24" rx="5"/><rect x="920" y="352" width="24" height="24" rx="5"/><rect x="1006" y="352" width="24" height="24" rx="5"/><rect x="920" y="392" width="24" height="24" rx="5"/><rect x="963" y="392" width="24" height="24" rx="5"/></g>
<rect x="963" y="352" width="24" height="24" rx="5" fill="#1d4ed8"/></svg>`);
const fuentesPanel = ARTICULO.fuentes.map((f) => ({ ...f, verificada: true }));
const completo = (extra = {}) => ({
  id: 3, slug: SLUG, semana: "2026-W49", tema: "aguinaldo", titulo: ARTICULO.titulo, titulo_seo: ARTICULO.titulo_seo, descripcion: ARTICULO.descripcion, extracto: ARTICULO.extracto, categoria: "Prestaciones",
  estado: "publicado", motivo_error: null, motivo_imagen: null, publicar_en: "2026-11-30 09:00:00", publicado_en: "2026-11-30 09:00:00", actualizado_en: "2026-12-01 10:30:00", generado_en: "2026-11-30 07:02:00",
  revision: 2, generado_por: "ia", editado_por_nombre: null, palabras: 1040, lectura_min: 6, portada: ARTICULO.portada, fuentes_verificadas: 3, fuentes_oficiales: 2,
  palabras_clave: ARTICULO.palabras_clave, contenido: ARTICULO.contenido, faq: ARTICULO.faq, fuentes: fuentesPanel,
  descartadas: [{ url: "https://www.ejemplo-caido.com/nota", nombre: "Nota caída", motivo: "La fuente respondió 404." }], imagenes: ARTICULO.imagenes, aviso_legal: ARTICULO.aviso_legal, publicable: [], ...extra,
});
const panel = {};
function reiniciarPanel() {
  Object.assign(panel, {
    articulos: {
      3: completo(),
      4: completo({ id: 4, slug: "ptu-2027-quien-recibe", semana: "2026-W50", titulo: "PTU 2027: quién recibe reparto de utilidades y cuándo", categoria: "Prestaciones", estado: "error", motivo_error: "No hay ninguna fuente oficial verificada (.gob.mx: DOF, Diputados, STPS, IMSS, SAT…).", publicado_en: null, publicar_en: null, generado_en: "2026-12-07 07:01:00", fuentes_oficiales: 0, fuentes_verificadas: 2, portada: null, imagenes: [], motivo_imagen: null, fuentes: [{ n: 1, url: "https://www.elcontribuyente.mx/ptu", nombre: "El Contribuyente", oficial: false, verificada: true }, { n: 2, url: "https://www.eleconomista.com.mx/ptu", nombre: "El Economista", oficial: false, verificada: true }], publicable: ["No hay ninguna fuente oficial verificada (.gob.mx: DOF, Diputados, STPS, IMSS, SAT…)."] }),
      5: completo({ id: 5, slug: "vacaciones-dignas-2027", semana: "2026-W51", titulo: "Vacaciones dignas: cuántos días te tocan por antigüedad", categoria: "Vacaciones", estado: "programado", publicado_en: null, publicar_en: "2026-12-14 09:00:00", motivo_imagen: "portada: La API de imágenes está saturada (429).", portada: null, imagenes: [] }),
    },
    puts: [], posts: [], ajustes: [], conflicto: false,
  });
}
reiniciarPanel();
const resumen = (a) => { const { contenido: _c, faq: _f, fuentes: _fu, descartadas: _d, imagenes: _i, palabras_clave: _p, aviso_legal: _a, publicable: _pu, extracto: _e, ...r } = a; return r; };
const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };

async function contexto(browser, opciones = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "es-MX", ...opciones });
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.origin !== NAVEGADOR) return route.abort();
    const responde = (o) => route.fulfill({ ...o, headers: { ...cors, ...(o.headers ?? {}) } });
    if (req.method() === "OPTIONS") return responde({ status: 204 });
    const p = url.pathname;
    const m = req.method();
    if (p.startsWith("/api/checador/blog/publico/imagen/")) return responde({ status: 200, body: ILUSTRACION, headers: { "content-type": "image/svg+xml" } });
    if (p.endsWith("/users/verify/token")) return responde({ json: { user: { id_usuario: 1, tipo_usuario: "Admin", nombre: "Equipo ADAMIA", empresas: [], empresas_detalle: [] } } });
    if (p === "/api/checador/blog" && m === "GET") {
      return responde({ json: { ok: true, configuracion: { ia: true, imagenes: { modelo: "gemini-2.5-flash-image", almacen: true, cuerpo: false }, cron: false }, ajustes: { disponible: true, requerir_aprobacion: false, correos_aviso: ["dueno@adamia.com.mx"], dia: 1, hora_generar: 7, hora_publicar: 9 }, articulos: Object.values(panel.articulos).map(resumen) } });
    }
    if (p === "/api/checador/blog/generar") { panel.posts.push("generar"); return responde({ status: 202, json: { ok: true, mensaje: "Generando el artículo de esta semana. Tarda de uno a tres minutos." } }); }
    if (p === "/api/checador/blog/ajustes") { panel.ajustes.push(req.postDataJSON()); return responde({ json: { ok: true, ajustes: req.postDataJSON() } }); }
    const mm = /^\/api\/checador\/blog\/(\d+)(?:\/(publicar|despublicar|regenerar-imagen))?$/.exec(p);
    if (mm) {
      const a = panel.articulos[mm[1]];
      if (!a) return responde({ status: 404, json: { ok: false, error: "No existe ese artículo." } });
      if (!mm[2] && m === "GET") return responde({ json: { ok: true, articulo: a } });
      if (!mm[2] && m === "PUT") {
        const c = req.postDataJSON();
        panel.puts.push(c);
        if (panel.conflicto || c.revision !== a.revision) return responde({ status: 409, json: { ok: false, error: "Alguien más guardó cambios en este artículo. Recarga para ver la versión nueva.", codigo: "BLOG_CONFLICTO" } });
        Object.assign(a, c.titulo ? { titulo: c.titulo } : {}, { revision: a.revision + 1, editado_por_nombre: "Equipo ADAMIA" });
        return responde({ json: { ok: true, articulo: a } });
      }
      panel.posts.push(`${mm[2]}:${a.id}`);
      if (mm[2] === "publicar") { if (a.publicable.length) return responde({ status: 409, json: { ok: false, error: `No se puede publicar: ${a.publicable.join(" ")}` } }); a.estado = "publicado"; }
      if (mm[2] === "despublicar") a.estado = "despublicado";
      if (mm[2] === "regenerar-imagen") return responde({ status: 202, json: { ok: true, mensaje: "Generando la imagen. Tarda menos de un minuto." } });
      return responde({ json: { ok: true, articulo: a } });
    }
    return responde({ json: [] });
  });
  return ctx;
}

async function sinDesborde(pg, nombre) {
  const r = await pg.evaluate(() => ({
    ancho: document.documentElement.scrollWidth, vista: window.innerWidth,
    fuera: [...document.querySelectorAll("main *, [data-pagina] *")].filter((n) => n.getClientRects().length && !n.closest("[data-barra-tabla], table, .overflow-x-auto") && n.getBoundingClientRect().right > window.innerWidth + 1).map((n) => `${n.tagName}.${n.className}`.slice(0, 60)).slice(0, 5),
  }));
  assert.ok(r.ancho <= r.vista, `${nombre}: sin desborde horizontal (${r.ancho} > ${r.vista})`);
  assert.deepEqual(r.fuera, [], `${nombre}: nada se sale de la pantalla`);
}
const capturar = async (pg, nombre, opciones = {}) => { if (CAPTURAS) await pg.screenshot({ path: `${CAPTURAS}/${nombre}.png`, ...opciones }); };

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/robots.txt")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];

  // ── 1) Backend caído: solo los fijos ─────────────────────────────────────────────────────────────────────────────
  {
    const ctx = await contexto(browser);
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(e.message));
    await pg.goto(base + "/blog", { waitUntil: "domcontentloaded" });
    assert.equal(await pg.locator(".post-card").count(), 5, "backend caído: los 5 fijos");
    assert.equal(await pg.locator('.post-card[data-origen="ia"]').count(), 0);
    assert.match(await pg.locator(".post-card.principal h2").innerText(), /Registro electrónico de la jornada/);
    assert.ok(backend.pedidos.some((u) => u.startsWith("/api/checador/blog/publico")), "Next sí intentó leer el API");
    await ctx.close();
  }

  // ── 2) Backend arriba ────────────────────────────────────────────────────────────────────────────────────────────
  backend.caido = false;
  for (const [ancho, alto, nombre] of [[1440, 900, "1440"], [390, 844, "390"]]) {
    const ctx = await contexto(browser, { viewport: { width: ancho, height: alto }, ...(ancho < 500 ? { isMobile: true, hasTouch: true } : {}) });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(e.message));
    await pg.goto(base + "/blog", { waitUntil: "domcontentloaded" });
    await pg.addStyleTag({ content: SIN_FLOTANTES });
    assert.equal(await pg.locator(".post-card").count(), 6, "fijos + el de la base");
    const principal = pg.locator(".post-card.principal");
    assert.equal(await principal.getAttribute("data-origen"), "ia", "el más nuevo va primero");
    assert.equal(await principal.getAttribute("href"), `/blog/${SLUG}`);
    const img = principal.locator("img.post-card-img");
    assert.deepEqual([await img.getAttribute("width"), await img.getAttribute("height"), await img.getAttribute("alt")], ["1200", "630", "Ilustración: Aguinaldo 2026"]);
    await pg.waitForFunction(() => document.querySelector(".post-card.principal img")?.complete);
    assert.match(await pg.locator('link[rel="alternate"][type="application/rss+xml"]').getAttribute("href"), /\/blog\/rss\.xml$/);
    await sinDesborde(pg, `/blog ${nombre}`);
    await capturar(pg, `blog-lista-${nombre}`, { fullPage: ancho > 500 });

    await pg.goto(base + `/blog/${SLUG}`, { waitUntil: "domcontentloaded" });
    await pg.addStyleTag({ content: SIN_FLOTANTES });
    await pg.getByRole("heading", { level: 1, name: ARTICULO.titulo }).waitFor();
    assert.equal(await pg.title(), "Aguinaldo 2026: cuánto te toca y cómo calcularlo | ADAMIA");
    assert.equal(await pg.locator("link[rel=canonical]").count(), 1, "un solo canonical");
    assert.equal(await pg.locator("link[rel=canonical]").getAttribute("href"), `https://adamia.com.mx/blog/${SLUG}`);
    const meta = async (prop) => pg.locator(`meta[property="${prop}"], meta[name="${prop}"]`).first().getAttribute("content");
    assert.equal(await meta("og:type"), "article");
    assert.equal(await meta("og:image"), `${NAVEGADOR}/api/checador/blog/publico/imagen/3/portada?v=1`);
    assert.equal(await meta("og:image:width"), "1200");
    assert.equal(await meta("og:image:height"), "630");
    assert.equal(await meta("article:published_time"), "2026-11-30T09:00:00-06:00");
    assert.equal(await meta("article:modified_time"), "2026-12-01T10:30:00-06:00");
    assert.equal(await meta("twitter:card"), "summary_large_image");
    assert.equal(await meta("description"), ARTICULO.descripcion);
    assert.equal(await pg.locator("html").getAttribute("lang"), "es-MX");
    const tipos = (await pg.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t)["@type"]);
    for (const t of ["BlogPosting", "FAQPage", "BreadcrumbList"]) assert.ok(tipos.includes(t), `JSON-LD ${t}`);
    const hero = pg.locator(".post-portada img");
    assert.deepEqual([await hero.getAttribute("width"), await hero.getAttribute("height")], ["1200", "630"]);
    assert.match(await pg.locator(".post-head small").innerText(), /Publicado el 30 de noviembre de 2026 · Actualizado el 1 de diciembre de 2026 · 6 min de lectura/);
    assert.equal(await pg.locator(".post-indice li").count(), 7, "índice: 4 secciones + ADAMIA + preguntas + fuentes");
    assert.equal(await pg.locator(".fuentes .fuente-oficial").count(), 2, "fuentes oficiales marcadas");
    assert.ok(await pg.getByText(ARTICULO.aviso_legal).isVisible());
    assert.equal(await pg.locator(".faq details").count(), 4);
    assert.equal(await pg.locator(".post-ejemplo").count(), 1);
    assert.equal(await pg.locator('.post-sec a[href="/calculadora-aguinaldos"]').count() >= 1, true, "enlace interno del texto");
    assert.equal(await pg.locator(".post-cta a[href='/precios']").count(), 1);
    assert.equal(await pg.locator(".post-cta a[href='/contacto']").count(), 1);
    assert.match(await pg.locator(".compartir a").first().getAttribute("href"), /^https:\/\/wa\.me\/\?text=/);
    assert.match(await pg.locator(".compartir a").nth(1).getAttribute("href"), /linkedin\.com\/sharing/);
    assert.equal(await pg.locator(".blog-lista.mini .post-card").count(), 3, "relacionados");
    assert.match(await pg.locator(".migas").innerText(), /Inicio \/ Blog \/ Prestaciones/);
    await pg.waitForFunction(() => document.querySelector(".post-portada img")?.complete);
    await sinDesborde(pg, `artículo ${nombre}`);
    await capturar(pg, `blog-articulo-arriba-${nombre}`);
    await pg.locator("#preguntas-frecuentes").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    await pg.locator(".faq details").first().locator("summary").click();
    await dormir(300);
    await capturar(pg, `blog-articulo-fuentes-faq-${nombre}`);
    await ctx.close();
  }
  // RSS, sitemap, 404 y un fijo que sigue igual.
  const rss = await (await fetch(base + "/blog/rss.xml")).text();
  assert.match(rss, new RegExp(`<link>https://adamia\\.com\\.mx/blog/${SLUG}</link>`));
  assert.match(rss, /<link>https:\/\/adamia\.com\.mx\/blog\/registro-electronico-jornada-2027<\/link>/);
  const mapa = await (await fetch(base + "/sitemap.xml")).text();
  assert.match(mapa, new RegExp(`/blog/${SLUG}</loc>\\s*<lastmod>2026-12-01`));
  assert.equal((await fetch(base + "/blog/no-existe-este-articulo")).status, 404);
  const fijo = await (await fetch(base + "/blog/horas-extra-reforma-2026")).text();
  assert.match(fijo, /<link rel="canonical" href="https:\/\/adamia\.com\.mx\/blog\/horas-extra-reforma-2026"/);
  assert.match(fijo, /og\/adamia-og\.png/, "sin portada: la imagen OG por omisión");

  // ── 3) Panel ─────────────────────────────────────────────────────────────────────────────────────────────────────
  const ctxR = await contexto(browser);
  await ctxR.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
  const pr = await ctxR.newPage();
  await pr.goto(base + "/dashboard/blog", { waitUntil: "domcontentloaded" });
  await dormir(500);
  assert.doesNotMatch(new URL(pr.url()).pathname, /^\/dashboard/, "un Recruiter no entra a /dashboard/blog");
  await ctxR.close();

  for (const [ancho, alto, nombre] of [[1440, 900, "1440"], [390, 844, "390"]]) {
    reiniciarPanel();
    const ctx = await contexto(browser, { viewport: { width: ancho, height: alto }, ...(ancho < 500 ? { isMobile: true, hasTouch: true } : {}) });
    await ctx.addCookies([{ name: "token", value: jwt("Admin"), url: base }]);
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(e.message));
    await pg.goto(base + "/dashboard/blog", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Blog automático", exact: true }).waitFor({ timeout: 20000 });
    await pg.locator("[data-articulo]").first().waitFor({ timeout: 10000 });
    assert.equal(await pg.locator("[data-articulo]").count(), 3);
    for (const t of ["Publicado", "No pasó la revisión", "Programado"]) assert.ok(await pg.locator(`[data-articulo] >> text="${t}"`).count(), t);
    assert.ok(await pg.getByText(/El horario automático está apagado/).isVisible());
    await pg.locator('[data-segmento="error"]').click();
    assert.equal(await pg.locator("[data-articulo]").count(), 1, "filtro por estado");
    await pg.locator('[data-segmento="error"]').click();
    await pg.locator('[data-accion="generar"]').click();
    await pg.getByText("Generando el artículo de esta semana. Tarda de uno a tres minutos.").waitFor({ timeout: 5000 });
    assert.deepEqual(panel.posts, ["generar"]);
    await pg.locator("#requerir").check();
    await pg.getByRole("button", { name: "Guardar ajustes" }).click();
    await pg.getByText("Ajustes guardados.").waitFor({ timeout: 5000 });
    assert.deepEqual(panel.ajustes.at(-1), { requerir_aprobacion: true, correos_aviso: ["dueno@adamia.com.mx"], dia: 1, hora_generar: 7, hora_publicar: 9 });
    await sinDesborde(pg, `/dashboard/blog ${nombre}`);
    await pg.evaluate(() => window.scrollTo(0, 0));
    await capturar(pg, `dashboard-blog-lista-${nombre}`, { fullPage: true });

    // Un artículo publicado: editar el título (PUT solo con lo que cambió + revisión).
    await pg.goto(base + "/dashboard/blog/3", { waitUntil: "domcontentloaded" });
    await pg.locator("#titulo").waitFor({ timeout: 15000 });
    assert.ok(await pg.getByText("3 verificadas · 2 oficiales").first().isVisible());
    await pg.locator("#titulo").fill("Aguinaldo 2026: cuánto te toca, cuándo se paga y cómo calcularlo");
    await pg.getByText("Tienes cambios sin guardar").waitFor();
    await capturar(pg, `dashboard-blog-editar-${nombre}`, { fullPage: true });
    await pg.locator('[data-accion="guardar"]').click();
    await pg.getByText("Cambios guardados.").waitFor({ timeout: 5000 });
    assert.deepEqual(panel.puts.at(-1), { revision: 2, titulo: "Aguinaldo 2026: cuánto te toca, cuándo se paga y cómo calcularlo" });
    // 409: otro guardó antes.
    panel.conflicto = true;
    await pg.locator("#categoria").fill("Prestaciones de ley");
    await pg.locator('[data-accion="guardar"]').click();
    await pg.getByText(/Alguien más guardó cambios en este artículo\. Recarga/).first().waitFor({ timeout: 5000 });
    panel.conflicto = false;
    // Pestañas: SEO con contador, fuentes con descartadas.
    await pg.locator('[data-pestana="seo"]').click();
    assert.ok(await pg.getByText(/\d+\/60/).first().isVisible(), "contador del título SEO");
    await pg.locator('[data-pestana="fuentes"]').click();
    assert.equal(await pg.locator("[data-fuente]").count(), 3);
    assert.ok(await pg.getByText("La fuente respondió 404.").isVisible());
    await pg.locator('[data-pestana="contenido"]').click();
    await pg.locator("#categoria").fill("Prestaciones");
    // Despublicar con confirmación en línea (sin ventana).
    await pg.locator('[data-accion="despublicar"]').click();
    assert.equal(await pg.locator("[role=dialog],[role=alertdialog]").count(), 0);
    await pg.getByRole("button", { name: "Sí, quitar" }).click();
    await pg.getByText("Artículo quitado del sitio.").waitFor({ timeout: 5000 });
    assert.ok(panel.posts.includes("despublicar:3"));
    await sinDesborde(pg, `/dashboard/blog/3 ${nombre}`);

    // En error (sin fuente oficial): «Publicar ahora» bloqueado y el motivo a la vista.
    await pg.goto(base + "/dashboard/blog/4", { waitUntil: "domcontentloaded" });
    await pg.getByText(/No pasó la revisión: No hay ninguna fuente oficial/).waitFor({ timeout: 15000 });
    assert.ok(await pg.locator('[data-accion="publicar"]').isDisabled(), "no se publica sin fuente oficial");
    // Programado sin imagen: el aviso con «Generar otra portada».
    await pg.goto(base + "/dashboard/blog/5", { waitUntil: "domcontentloaded" });
    await pg.getByText(/Sin imagen: portada: La API de imágenes está saturada/).waitFor({ timeout: 15000 });
    await pg.locator('[data-pestana="imagenes"]').click();
    await pg.locator("section").getByRole("button", { name: "Generar otra portada" }).click();
    await pg.getByText("Generando la imagen. Tarda menos de un minuto.").waitFor({ timeout: 5000 });
    assert.ok(panel.posts.includes("regenerar-imagen:5"));
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores en la página");
  exito = true;
  console.log("verify-blog: OK");
} finally {
  await browser.close();
  api.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
