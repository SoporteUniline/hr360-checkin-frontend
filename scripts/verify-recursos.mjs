// Verificación en navegador de Recursos RH y Gente que Suma (05/12/2026, docs/marketing-rh.md), con el backend simulado.
// (06/12/2026) Antes del navegador: HTML del servidor (sin JS) de los 17 ebooks (H1, migas, artículo, FAQ, JSON-LD,
// canonical, og:image), sitemap con lastmod y robots. En el navegador,
// a 1440 y 390:
//  1) /blog: banda «Recursos RH» y la lista cronológica sin las guías (backend caído: los 5 fijos).
//  2) /blog/recursos: filtros (Plantillas Excel = 7), buscador sin acentos, JSON-LD (CollectionPage + BreadcrumbList).
//  3) Una guía (/blog/como-redactar-una-politica-de-empresa): migas con Recursos RH, HowTo y la banda de plantillas.
//  4) Descarga con formulario: sin aviso no deja; con datos manda origen recurso:<slug>, la casilla de noticias aparte y
//     empieza la descarga del .xlsx / .docx.
//  5) Hazlo con IA: genera (borrador en pantalla + Word), y sin IA (503) ofrece la plantilla.
//  6) /gente-que-suma/confirmar y /gente-que-suma/encuesta.
//  7) /dashboard/newsletter: pestaña «Gente que Suma» (editar, quitar el dato, aprobar con confirmación en línea) e
//     «Importar contactos» (revisar → importar → confirmaciones). Letra ≥ 16 px, botones ≥ 48 px, sin desborde.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && CAPTURAS=<carpeta> node scripts/verify-recursos.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import crypto from "node:crypto";
import { EBOOKS, ebookPorSlug } from "../src/lib/ebooks/catalogo.mjs";
import { ogDeRecurso } from "../src/lib/recursos/catalogo.mjs";
import { parsearSeo, textoArticulo } from "../src/lib/ebooks/seo.mjs";

const SEO = Object.fromEntries(EBOOKS.map((e) => [e.slug, parsearSeo(readFileSync(new URL(`../src/content/recursos/${e.slug}.md`, import.meta.url), "utf8"))]));
// HTML del servidor → texto (sin etiquetas, con las entidades de React decodificadas) para buscar fragmentos.
const entidades = (t) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&");
const textoHtml = (html) => entidades(html.replace(/<!-- -->/g, "").replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
const plano = (t) => t.replace(/\s+/g, " ").trim();

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const BACKEND = "https://api.prueba.invalid";
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const secreto = crypto.randomBytes(24).toString("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (tipo) => {
  const cuerpo = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: tipo, exp: Math.floor(Date.now() / 1000) + 3600 })}`;
  return `${cuerpo}.${crypto.createHmac("sha256", secreto).update(cuerpo).digest("base64url")}`;
};
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const CAPTURAS = process.env.CAPTURAS || "";
const capturar = async (pagina, nombre) => { if (CAPTURAS) await pagina.screenshot({ path: `${CAPTURAS}/${nombre}.png`, fullPage: true }); };

const DOCUMENTO = {
  titulo: "Política de asistencia y puntualidad", subtitulo: "Ferretería del Centro · Versión 1 · Diciembre 2026 · Borrador",
  bloques: [
    { tipo: "nota", texto: "Borrador generado con IA por ADAMIA. No es asesoría legal: revísalo con tu abogado laboral." },
    { tipo: "h2", texto: "1. Objetivo" }, { tipo: "p", texto: "Que todos sepamos a qué hora empieza y termina la jornada." },
    { tipo: "h2", texto: "2. A quién aplica" }, { tipo: "p", texto: "A todas las personas de Ferretería del Centro." },
    { tipo: "h2", texto: "3. Qué hacemos" }, { tipo: "lista", items: ["Registramos entrada y salida.", "Hay una tolerancia de 10 minutos."] },
    { tipo: "h2", texto: "Fundamento (verificado por ADAMIA)" }, { tipo: "lista", items: ["Art. 423 LFT: el reglamento interior de trabajo contiene horas de entrada y salida."] },
  ],
};
const CONTENIDO = {
  tipo: "gente_que_suma", mes: "2026-12", numero: 4, asunto: "La IA ya hace la primera entrevista", introduccion: "Lo nuevo en RH de este mes.",
  tendencia: { titulo: "La IA ya hace la primera entrevista", texto: "Cada vez más empresas filtran candidatos con asistentes por WhatsApp.", fuente_url: "https://www.ejemplo.mx/nota-larga-de-una-fuente-periodistica-que-no-debe-desbordar", fuente_nombre: "Ejemplo Noticias", tipo_fuente: "periodistica", fecha_fuente: "2026-11-20", dato: { cifra: "45%", texto: "de las empresas usa herramientas digitales para reclutar.", fuente_url: "https://www.ejemplo.mx/nota", fuente_nombre: "Ejemplo Noticias" } },
  ley: [{ texto: "Registro electrónico de la jornada: obligatorio desde el 1 de enero de 2027.", estado: "aprobado_con_fecha", fuente_url: "https://www.diputados.gob.mx/x.pdf", fuente_nombre: "Cámara de Diputados" }, { texto: "Ley silla en comercio y servicios.", estado: "en_discusion", fuente_url: "https://www.senado.gob.mx/x", fuente_nombre: "Senado" }],
  recurso: { guia_slug: "como-redactar-una-politica-de-empresa", plantilla_slug: "plantilla-politica-de-empresa", ia_slug: "ia-politica", titulo: "Cómo redactar una política sin que parezca contrato", texto: "Seis partes, una página." },
  novedad: { titulo: "Firma en línea con PIN o rostro", texto: "Contratos y actas firmados desde el celular.", ruta: "/funcionalidades/firma-en-linea" },
  encuesta: { pregunta: "¿Cómo registran hoy la asistencia en tu empresa?", opciones: ["Papel o Excel", "Reloj checador", "App en el celular", "No la registramos"] },
  resultados_anteriores: null,
};
const LISTAS = {
  recursos: [{ guia_slug: "a", titulo: "Cómo redactar una política sin que parezca contrato" }, { guia_slug: "b", titulo: "Perfil de puesto vs. descripción de puesto" }],
  novedades: [{ titulo: "Firma en línea con PIN o rostro", texto: "Contratos y actas firmados desde el celular.", ruta: "/funcionalidades/firma-en-linea" }, { titulo: "Calculadora de aguinaldo gratis", texto: "Calcula el aguinaldo con lo que dice la LFT.", ruta: "/calculadora-aguinaldos" }],
  encuestas: [],
};
const estado = {};
const reiniciar = () => Object.assign(estado, {
  prospectos: [], generar: [], iaModo: "ok", confirmar: 0, encuesta: [], puts: [], aprobar: 0, revisar: 0, importar: 0, confirmaciones: 0,
  edicion: { id: 9, semana: "M2026-12", mes: "2026-12", lunes: "2026-12-01", estado: "borrador", asunto: CONTENIDO.asunto, error: null, generado_en: "2026-12-01 08:02:00", enviados: 0, contenido: structuredClone(CONTENIDO), descartadas: [{ seccion: "dato", titulo: "7 de 10", motivo: "La cifra no aparece tal cual en su fuente (o no se pudo leer)." }], html: "<!doctype html><html><body style=\"font-family:sans-serif\"><h1>Gente que Suma</h1><p>Vista previa</p></body></html>" },
});
const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };
const resumenImport = { total: 6, nuevos: 3, existentes: 1, suscritos: 1, bajas: 1, ya_pedidas: 0, invalidos: 0, repetidos: 0 };

async function contexto(browser, opciones = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "es-MX", acceptDownloads: true, ...opciones });
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.origin !== BACKEND) return route.abort();
    const responde = (o) => route.fulfill({ ...o, headers: { ...cors, ...(o.headers ?? {}) } });
    if (req.method() === "OPTIONS") return responde({ status: 204 });
    const p = url.pathname;
    const m = req.method();
    if (p.endsWith("/users/verify/token")) return responde({ json: { user: { id_usuario: 1, tipo_usuario: "Admin", nombre: "Equipo ADAMIA", empresas: [], empresas_detalle: [] } } });
    if (p === "/api/checador/prospectos/publico" && m === "POST") { estado.prospectos.push(req.postDataJSON()); return responde({ status: 202, json: { ok: true } }); }
    if (p === "/api/checador/recursos/publico/generar") {
      estado.generar.push(req.postDataJSON());
      if (estado.iaModo === "sin_ia") return responde({ status: 503, json: { ok: false, error: "Por ahora el generador con IA no está disponible. Mientras, descarga la plantilla en Word y llénala tú.", plantilla: "/descargas/recursos/plantilla-politica-de-empresa.docx" } });
      return responde({ json: { ok: true, documento: DOCUMENTO, correo: "enviando" } });
    }
    if (p === "/api/checador/prospectos/publico/confirmar") { estado.confirmar++; return responde({ json: { ok: true, ya_estaba: false } }); }
    if (p === "/api/checador/prospectos/publico/encuesta") { estado.encuesta.push(req.postDataJSON()); return responde({ json: { ok: true, pregunta: CONTENIDO.encuesta.pregunta, elegida: "Reloj checador", resultados: { total: 4, opciones: [{ texto: "Papel o Excel", votos: 1, porcentaje: 25 }, { texto: "Reloj checador", votos: 2, porcentaje: 50 }, { texto: "App en el celular", votos: 1, porcentaje: 25 }, { texto: "No la registramos", votos: 0, porcentaje: 0 }] } } }); }
    if (p === "/api/checador/newsletter/marketing" && m === "GET") {
      return responde({ json: {
        ok: true, configuracion: { resend: { configurado: true, motivo: null }, ia: true, cron: false, enlaces_firmados: true, encuesta: true },
        listas: LISTAS, suscriptores: 230, proxima: { mes: "2026-12", martes: "2026-12-01" },
        ediciones: [{ ...estado.edicion, contenido: undefined, html: undefined }],
        contactos: { disponible: true, confirmaciones: { total: 4, pendientes: estado.importar ? 4 : 0, enviadas: 0, confirmadas: 0, fallidas: 0, omitidas: 0 }, importaciones: estado.importar ? [{ id: 1, archivo: "expo-rh.csv", origen: "evento", por: "equipo@adamia.com.mx", total: 6, nuevos: 3, existentes: 1, suscritos: 1, bajas: 1, invalidos: 0, repetidos: 0, creado_en: "2026-12-05 10:00:00" }] : [] },
      } });
    }
    if (p === "/api/checador/newsletter/marketing/9" && m === "GET") return responde({ json: { ok: true, edicion: estado.edicion, resultados: { pregunta: CONTENIDO.encuesta.pregunta, total: 0, opciones: CONTENIDO.encuesta.opciones.map((texto) => ({ texto, votos: 0, porcentaje: 0 })) } } });
    if (p === "/api/checador/newsletter/marketing/9" && m === "PUT") {
      const c = req.postDataJSON();
      estado.puts.push(c);
      if (c.asunto) estado.edicion = { ...estado.edicion, asunto: c.asunto, contenido: { ...estado.edicion.contenido, asunto: c.asunto } };
      if (c.tendencia?.quitar_dato) estado.edicion.contenido.tendencia = { ...estado.edicion.contenido.tendencia, dato: null };
      return responde({ json: { ok: true, edicion: estado.edicion } });
    }
    if (p === "/api/checador/newsletter/marketing/9/aprobar") { estado.aprobar++; estado.edicion = { ...estado.edicion, estado: "enviado", enviados: 230, aprobado_en: "2026-12-05 10:00:00" }; return responde({ status: 202, json: { ok: true, edicion: estado.edicion } }); }
    if (p === "/api/checador/newsletter/contactos/revisar") {
      estado.revisar++;
      return responde({ json: { ok: true, resumen: resumenImport, filas: [
        { fila: 2, correo: "ana@empresa.mx", nombre: "Ana López", accion: "nuevo" }, { fila: 3, correo: "baja@empresa.mx", nombre: "Beto", accion: "baja" },
        { fila: 4, correo: "sus@empresa.mx", nombre: "Caro", accion: "suscrito" }, { fila: 5, accion: "invalido", motivo: "Correo no válido." },
      ] } });
    }
    if (p === "/api/checador/newsletter/contactos/importar") { estado.importar++; return responde({ json: { ok: true, resumen: resumenImport, filas: [], importacion_id: 1 } }); }
    if (p === "/api/checador/newsletter/contactos/confirmaciones") { estado.confirmaciones++; return responde({ status: 202, json: { ok: true, mensaje: "Enviando 4 confirmaciones en lotes de 100." } }); }
    if (p === "/api/checador/legal/aceptaciones") return responde({ status: 201, json: { ok: true } });
    return responde({ json: [] });
  });
  return ctx;
}

async function legible(pagina, raiz, { ancho, minLetra = 16, nombre, botones = true }) {
  const r = await pagina.evaluate(({ raiz, minLetra, botones }) => {
    const el = document.querySelector(raiz);
    const visibles = [...el.querySelectorAll("*")].filter((n) => n.getClientRects().length && getComputedStyle(n).visibility !== "hidden");
    // Ceja, tipo, categoría, migas y fechas siguen el estilo aprobado de la página pública (letra menor a propósito).
    const textos = visibles.filter((n) => [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && !n.closest(".eyebrow,.rec-tipo,.cat,.migas,small,.aviso"));
    return {
      chicos: textos.filter((n) => parseFloat(getComputedStyle(n).fontSize) < minLetra - 0.01).map((n) => `${n.tagName}:${n.textContent.trim().slice(0, 30)}:${getComputedStyle(n).fontSize}`),
      botones: botones ? [...el.querySelectorAll("button, .btn")].filter((b) => b.getClientRects().length && !b.closest("[aria-hidden=true]")).map((b) => [b.textContent.trim().slice(0, 30), Math.round(b.getBoundingClientRect().height)]).filter(([, h]) => h < 44) : [],
      degradados: visibles.filter((n) => getComputedStyle(n).backgroundImage.includes("gradient")).length,
      ancho: document.documentElement.scrollWidth,
      fuera: visibles.filter((n) => /^(INPUT|TEXTAREA|SELECT|BUTTON|A|H1|H2|P|IMG)$/.test(n.tagName) && !n.closest(".rec-trampa,[aria-hidden=true],table,.rec-doc-scroll,iframe") && n.getBoundingClientRect().right > window.innerWidth + 1).map((n) => `${n.tagName}:${(n.textContent || "").trim().slice(0, 30)}`),
    };
  }, { raiz, minLetra, botones });
  assert.deepEqual(r.chicos, [], `${nombre}: letra de ${minLetra} px o más`);
  assert.deepEqual(r.botones, [], `${nombre}: botones de 44 px o más`);
  assert.equal(r.degradados, 0, `${nombre}: sin degradados`);
  assert.ok(r.ancho <= ancho, `${nombre}: sin desborde horizontal (${r.ancho} > ${ancho})`);
  assert.deepEqual(r.fuera, [], `${nombre}: nada se sale de la pantalla`);
}

// Espera a que React tome el formulario (si se escribe antes, la hidratación borra lo escrito).
const hidratado = (pagina, sel) => pagina.waitForFunction((s) => { const el = document.querySelector(s); return Boolean(el && Object.keys(el).some((k) => k.startsWith("__react"))); }, sel, { timeout: 15000 });
const jsonLd = (pagina) => pagina.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent)));
// El aviso de cookies aparece un momento después de cargar: se acepta para que no tape las capturas.
const sinCookies = async (page) => { const b = page.getByRole("button", { name: "Solo necesarias" }).first(); await b.waitFor({ timeout: 4000 }).then(() => b.click()).catch(() => {}); };

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];

  const mapa = await (await fetch(base + "/sitemap.xml")).text();
  for (const r of ["/blog/recursos", "/blog/recursos/excel-indicadores-de-rh", "/blog/recursos/ia-politica", "/blog/como-redactar-una-politica-de-empresa", "/blog/reglamento-interior-de-trabajo-lft"]) assert.ok(mapa.includes(`https://adamia.com.mx${r}<`), `sitemap: ${r}`);
  // (06/12/2026) HTML DEL SERVIDOR (fetch, sin JS) de los 17: un solo H1 (el del seo.md), migas, un fragmento del artículo
  // y sus H2, la FAQ en <details>, JSON-LD válido (Article con la imagen OG + FAQPage + BreadcrumbList), canonical,
  // og:image con ?v=, guías relacionadas, y en el sitemap con lastmod. Además robots y el seo.md ya no se sirve.
  assert.equal(EBOOKS.length, 17);
  for (const e of EBOOKS) {
    const seo = SEO[e.slug];
    const html = await (await fetch(`${base}/recursos/${e.slug}`)).text();
    const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
    assert.equal(h1s.length, 1, `${e.slug}: un solo H1`);
    assert.equal(plano(textoHtml(h1s[0][1])), seo.h1, `${e.slug}: H1 del seo.md`);
    const migas = /<nav[^>]*aria-label="Migas de pan"[^>]*>([\s\S]*?)<\/nav>/.exec(html);
    assert.ok(migas, `${e.slug}: migas`);
    assert.equal(plano(textoHtml(migas[1])), `Inicio Recursos ${e.titulo}`, `${e.slug}: migas Inicio › Recursos › Título`);
    assert.ok(migas[1].includes('href="/"') && migas[1].includes('href="/blog/recursos"'), `${e.slug}: migas con enlaces`);
    const art = /<article[^>]*class="wrap eb-articulo"[^>]*>([\s\S]*?)<\/article>/.exec(html);
    assert.ok(art, `${e.slug}: artículo en el HTML del servidor`);
    const txtArt = textoHtml(art[1]);
    const parrafo = seo.articulo.bloques.find((b) => b.t === "p" && textoArticulo([b]).length > 60);
    assert.ok(txtArt.includes(plano(textoArticulo([parrafo])).slice(0, 80)), `${e.slug}: fragmento del artículo`);
    const h2s = seo.articulo.bloques.filter((b) => b.t === "h2").map((b) => b.texto);
    assert.equal((art[1].match(/<h2\b/g) ?? []).length, h2s.length, `${e.slug}: H2 del artículo`);
    assert.ok(txtArt.includes(h2s[0]), `${e.slug}: primer H2`);
    const faq = /<section[^>]*class="wrap eb-faq"[^>]*>([\s\S]*?)<\/section>/.exec(html);
    assert.ok(faq, `${e.slug}: FAQ`);
    assert.equal((faq[1].match(/<details\b/g) ?? []).length, seo.faq.length, `${e.slug}: FAQ en <details>`);
    assert.ok(textoHtml(faq[1]).includes(seo.faq[0].p), `${e.slug}: primera pregunta`);
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert.deepEqual(ld.map((d) => d["@type"]), ["Article", "FAQPage", "BreadcrumbList"], `${e.slug}: JSON-LD`);
    assert.equal(ld[0].image, `https://adamia.com.mx/descargas/ebooks/${e.slug}/og-1200x630.png`);
    assert.equal(ld[0].about.numberOfPages, e.paginas, `${e.slug}: páginas en el JSON-LD`);
    assert.equal(ld[1].mainEntity.length, seo.faq.length);
    assert.equal(ld[2].itemListElement.at(-1).item, `https://adamia.com.mx/recursos/${e.slug}`);
    assert.equal((html.match(/rel="canonical"/g) ?? []).length, 1, `${e.slug}: un canonical`);
    assert.ok(html.includes(`<link rel="canonical" href="https://adamia.com.mx/recursos/${e.slug}"/>`), `${e.slug}: canonical absoluto`);
    assert.ok(html.includes(`hrefLang="es-MX" href="https://adamia.com.mx/recursos/${e.slug}"`), `${e.slug}: alternate es-MX`);
    assert.ok(html.includes(`<meta property="og:image" content="https://adamia.com.mx${ogDeRecurso(e.slug)}"/>`) && ogDeRecurso(e.slug).includes("?v="), `${e.slug}: og:image con ?v=`);
    assert.ok(html.includes(`<meta name="twitter:image" content="https://adamia.com.mx${ogDeRecurso(e.slug)}"/>`), `${e.slug}: twitter:image`);
    assert.ok(html.includes(`<title>${seo.title.replace(/&/g, "&amp;")}</title>`), `${e.slug}: title del seo.md`);
    assert.ok(html.includes(`<meta name="description" content="${seo.description.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"/>`), `${e.slug}: description`);
    const rel = /<section[^>]*class="wrap eb-relacionadas"[^>]*>([\s\S]*?)<\/section>/.exec(html);
    assert.equal((rel?.[1].match(/href="\/recursos\/[a-z0-9-]+"/g) ?? []).length, 3, `${e.slug}: 3 guías relacionadas`);
    assert.ok(!rel[1].includes(`href="/recursos/${e.slug}"`));
    assert.equal((rel[1].match(/loading="lazy"/g) ?? []).length, 3, `${e.slug}: portadas de abajo con lazy`);
    assert.match(html, /<img[^>]*class="eb-portada"[^>]*fetchPriority="high"|<img[^>]*fetchPriority="high"[^>]*class="eb-portada"/, `${e.slug}: portada con prioridad`);
    assert.match(html, new RegExp(`<link rel="preload"[^>]*href="${e.imagenes.portada.replace(/[?.]/g, "\\$&")}"`), `${e.slug}: portada precargada`);
    assert.match(html, new RegExp(`${e.paginas}(<!-- -->)? páginas`), `${e.slug}: páginas visibles`);
    for (const x of e.extras) assert.ok(html.includes(x.texto), `${e.slug}: menciona ${x.texto}`);
    const lastmod = new RegExp(`<loc>https://adamia.com.mx/recursos/${e.slug}</loc>\\s*<lastmod>(\\d{4}-\\d{2}-\\d{2})`).exec(mapa);
    assert.ok(lastmod, `${e.slug}: sitemap con lastmod`);
  }
  const salario = textoHtml(await (await fetch(`${base}/recursos/salario-minimo-2027`)).text());
  assert.match(salario, /todavía no es oficial/, "salario mínimo 2027: la página dice que la cifra no es oficial");
  const robots = await (await fetch(base + "/robots.txt")).text();
  if (/Sitemap: https:\/\/adamia\.com\.mx\//.test(robots)) {
    for (const r of ["/recursos/", "/descargas/ebooks/"]) assert.match(robots, new RegExp(`^Allow: ${r}$`, "m"), `robots permite ${r}`);
    assert.doesNotMatch(robots, /^Disallow: \/(recursos|descargas)/m);
  }
  assert.equal((await fetch(`${base}/descargas/ebooks/ley-silla/seo.md`)).status, 404, "el seo.md ya no se sirve crudo");
  // Cada ebook tiene su página corta con OG (1200×630), páginas reales, canonical y está en el sitemap.
  for (const e of EBOOKS) {
    const r = await fetch(`${base}/recursos/${e.slug}?utm_source=google&utm_medium=cpc&utm_campaign=${e.slug}`);
    assert.equal(r.status, 200, e.slug);
    const html = await r.text();
    assert.ok(html.includes(`property="og:image" content="https://adamia.com.mx${ogDeRecurso(e.slug).replace(/&/g, "&amp;")}"`), `${e.slug}: og:image`);
    assert.ok(html.includes(`"numberOfPages":${e.paginas}`), `${e.slug}: el libro (about del Article) con ${e.paginas} páginas`);
    assert.ok(html.includes(`rel="canonical" href="https://adamia.com.mx/recursos/${e.slug}"`), `${e.slug}: canonical`);
    assert.match(html, new RegExp(`${e.paginas}(<!-- -->)? páginas`), `${e.slug}: páginas visibles`);
    if (e.excel) assert.ok(html.includes(e.excel.texto), `${e.slug}: menciona el Excel`);
    assert.ok(mapa.includes(`https://adamia.com.mx/recursos/${e.slug}<`), `${e.slug}: sitemap`);
  }
  const rss = await (await fetch(base + "/blog/rss.xml")).text();
  assert.match(rss, /\/blog\/sistema-de-gestion-de-calidad-iso-9001</);

  for (const [ancho, alto, nombre] of [[1440, 900, "1440"], [390, 844, "390"]]) {
    reiniciar();
    const movil = ancho < 500 ? { isMobile: true, hasTouch: true } : {};
    const ctx = await contexto(browser, { viewport: { width: ancho, height: alto }, ...movil });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errores.push(e.message));

    // 1) /blog: banda y lista sin las guías.
    await page.goto(base + "/blog", { waitUntil: "domcontentloaded" });
    await sinCookies(page);
    const banda = page.locator(".rec-banda");
    assert.ok(await banda.isVisible(), "banda Recursos RH");
    assert.equal(await banda.getByRole("link", { name: "Ver todos los recursos" }).getAttribute("href"), "/blog/recursos");
    assert.equal(await page.locator(".blog-lista .post-card").count(), 5, "la lista cronológica sigue con los 5 fijos");
    await legible(page, ".rec-banda", { ancho, nombre: `/blog banda ${nombre}` });
    await capturar(page, `blog-banda-${nombre}`);

    // 2) /blog/recursos
    await page.goto(base + "/blog/recursos", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Recursos RH para empezar bien" }).waitFor({ timeout: 15000 });
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://adamia.com.mx/blog/recursos");
    const ld = await jsonLd(page);
    assert.ok(ld.some((d) => d["@type"] === "CollectionPage" && d.mainEntity.itemListElement.length === 17 + EBOOKS.length), "CollectionPage con los 17 recursos y los ebooks");
    assert.ok(ld.some((d) => d["@type"] === "BreadcrumbList"));
    assert.equal(await page.locator(".rec-card").count(), 17 + EBOOKS.length);
    await page.getByRole("button", { name: "Plantillas Excel" }).click();
    assert.equal(await page.locator(".rec-card").count(), 7, "7 plantillas de Excel");
    assert.equal(await page.locator(".rec-card img").count(), 7, "cada Excel con su vista previa");
    assert.match(page.url(), /\?tipo=excel/);
    await page.getByRole("button", { name: "Todos" }).click();
    await page.getByLabel("Busca un recurso").fill("reglamento");
    assert.ok(await page.locator(".rec-card", { hasText: "Reglamento interior de trabajo" }).count() >= 2, "busca el reglamento (guía y plantilla)");
    await page.getByLabel("Busca un recurso").fill("");
    await page.evaluate(() => document.fonts.ready);
    await legible(page, ".rec", { ancho, nombre: `/blog/recursos ${nombre}` });
    await capturar(page, `recursos-${nombre}`);

    // 3) Una guía del blog
    await page.goto(base + "/blog/como-redactar-una-politica-de-empresa", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { level: 1, name: /Cómo redactar una política de empresa/ }).waitFor({ timeout: 15000 });
    assert.equal(await page.locator(".migas a", { hasText: "Recursos RH" }).getAttribute("href"), "/blog/recursos");
    const ldg = await jsonLd(page);
    assert.ok(ldg.some((d) => d["@type"] === "HowTo" && d.step.length === 6), "HowTo");
    assert.ok(ldg.some((d) => d["@type"] === "BlogPosting"));
    assert.deepEqual(ldg.find((d) => d["@type"] === "BreadcrumbList").itemListElement.map((x) => x.name).slice(0, 3), ["Inicio", "Blog", "Recursos RH"]);
    assert.ok(await page.locator(".post-recursos .rec-mini-item").first().isVisible(), "banda de plantillas y Hazlo con IA");
    assert.ok(await page.getByText("art. 423, fr. X LFT", { exact: false }).first().isVisible());
    await capturar(page, `guia-${nombre}`);

    // 4) Descarga con formulario (Excel)
    await page.goto(base + "/blog/recursos/excel-indicadores-de-rh", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { level: 1, name: "Plantilla de indicadores de rh" }).waitFor({ timeout: 15000 });
    const ldx = await jsonLd(page);
    assert.ok(ldx.some((d) => d["@type"] === "DigitalDocument" && /spreadsheetml/.test(d.encodingFormat)));
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://adamia.com.mx/blog/recursos/excel-indicadores-de-rh");
    await hidratado(page, "form.rec-lead");
    await page.getByLabel("Nombre", { exact: true }).fill("Ana López");
    await page.getByLabel("Correo", { exact: true }).fill("ana@ferreteria.mx");
    await page.getByRole("button", { name: "Descargar el Excel" }).click();
    assert.ok(await page.getByText("Para continuar acepta el Aviso de privacidad.").isVisible(), "sin aviso no descarga");
    assert.equal(estado.prospectos.length, 0);
    assert.equal(await page.getByLabel(/Quiero recibir noticias sobre reformas laborales/).isChecked(), false, "noticias desmarcada");
    await page.getByLabel(/He leído y acepto el/).check();
    await capturar(page, `descarga-formulario-${nombre}`);
    const [descarga] = await Promise.all([page.waitForEvent("download", { timeout: 10000 }), page.getByRole("button", { name: "Descargar el Excel" }).click()]);
    assert.equal(descarga.suggestedFilename(), "excel-indicadores-de-rh.xlsx");
    await page.getByText("Tu descarga empezó.").waitFor({ timeout: 5000 });
    assert.deepEqual(estado.prospectos.at(-1), { nombre: "Ana López", celular: null, correo: "ana@ferreteria.mx", origen: { tipo: "recurso", slug: "excel-indicadores-de-rh" }, aviso_version: estado.prospectos.at(-1).aviso_version, acepta_noticias: false });
    await legible(page, ".rec-pag", { ancho, nombre: `descarga ${nombre}` });
    await capturar(page, `descarga-lista-${nombre}`);

    // Word, con la casilla de noticias marcada (y el nombre y correo recordados).
    await page.goto(base + "/blog/recursos/plantilla-perfil-de-puesto", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { level: 1, name: "Plantilla de perfil de puesto" }).waitFor({ timeout: 15000 });
    assert.ok(await page.locator(".rec-doc").isVisible(), "vista previa del Word");
    await page.waitForFunction(() => document.querySelector("input[name=correo]")?.value === "ana@ferreteria.mx", null, { timeout: 8000 }); // recuerda el correo
    await page.getByLabel(/He leído y acepto el/).check();
    await page.getByLabel(/Quiero recibir noticias sobre reformas laborales/).check();
    const [d2] = await Promise.all([page.waitForEvent("download", { timeout: 10000 }), page.getByRole("button", { name: "Descargar el Word" }).click()]);
    assert.equal(d2.suggestedFilename(), "plantilla-perfil-de-puesto.docx");
    assert.equal(estado.prospectos.at(-1).acepta_noticias, true);
    assert.equal(estado.prospectos.at(-1).noticias_version, "2026-11-27");
    await capturar(page, `plantilla-word-${nombre}`);

    // 5) Hazlo con IA
    await page.goto(base + "/blog/recursos/ia-politica", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { level: 1, name: "Política de la empresa con IA" }).waitFor({ timeout: 15000 });
    const gen = page.locator("[data-generador=politica]");
    assert.ok((await jsonLd(page)).some((d) => d["@type"] === "WebApplication"));
    await hidratado(page, "[data-generador=politica] form");
    await gen.getByLabel("Nombre de tu empresa").fill("Ferretería del Centro");
    await gen.getByLabel("Tolerancia de llegada").selectOption("10 minutos");
    await gen.getByLabel("Tu nombre").fill("Ana López");
    await gen.getByLabel("Tu correo").fill("ana@ferreteria.mx");
    await gen.getByLabel(/He leído y acepto el/).check();
    await gen.getByRole("button", { name: "Generar borrador" }).click();
    await gen.locator("[data-resultado=ok]").waitFor({ timeout: 8000 });
    const g = estado.generar.at(-1);
    assert.deepEqual([g.tipo, g.datos.tema, g.datos.empresa, g.sitio_web, g.acepta_noticias], ["politica", "asistencia", "Ferretería del Centro", "", false]);
    assert.ok(await gen.getByText("Fundamento (verificado por ADAMIA)").isVisible());
    const [d3] = await Promise.all([page.waitForEvent("download", { timeout: 10000 }), gen.getByRole("button", { name: "Descargar en Word" }).click()]);
    assert.equal(d3.suggestedFilename(), "politica-de-asistencia-y-puntualidad.docx");
    const ruta = await d3.path();
    assert.equal(readFileSync(ruta).subarray(0, 2).toString(), "PK", "el Word es un zip válido");
    await legible(page, ".rec-pag", { ancho, nombre: `IA ${nombre}` });
    await capturar(page, `ia-politica-${nombre}`);
    estado.iaModo = "sin_ia";
    await gen.getByRole("button", { name: "Generar borrador" }).click();
    await gen.locator("[data-resultado=sin_ia]").waitFor({ timeout: 8000 });
    assert.equal(await gen.getByRole("link", { name: "Descargar la plantilla en Word" }).getAttribute("href"), "/blog/recursos/plantilla-politica-de-empresa");
    await capturar(page, `ia-sin-llave-${nombre}`);

    // 5b) Ebook para anuncios: /recursos/ley-2027 con UTM → formulario → botón de descarga; OG, JSON-LD y la sesión guarda la UTM.
    await page.goto(base + "/recursos/ley-2027?utm_source=meta&utm_medium=paid&utm_campaign=ley2027", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { level: 1, name: SEO["ley-2027"].h1 }).waitFor({ timeout: 15000 });
    await sinCookies(page);
    const meta = (sel) => page.locator(sel).first().getAttribute("content");
    assert.equal(await meta('meta[property="og:image"]'), `https://adamia.com.mx${ogDeRecurso("ley-2027")}`);
    assert.equal(await meta('meta[name="twitter:card"]'), "summary_large_image");
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://adamia.com.mx/recursos/ley-2027");
    const ldb = await jsonLd(page);
    assert.ok(ldb.some((d) => d["@type"] === "Article" && d.about?.["@type"] === "Book" && d.about.numberOfPages === 17), "Article con el libro de 17 páginas");
    assert.ok(!ldb.some((d) => d["@type"] === "Book"), "sin Book suelto");
    assert.equal(await page.locator("h1").count(), 1, "un solo H1");
    // Abajo: artículo, FAQ en acordeón y guías relacionadas, con letra ≥ 16 px y sin desborde.
    assert.ok(await page.locator(".eb-articulo h2").first().isVisible(), "artículo con sus H2");
    const pregunta = page.locator(".eb-faq details").first();
    await pregunta.locator("summary").click();
    assert.equal(await pregunta.getAttribute("open"), "", "la FAQ abre");
    assert.equal(await page.locator(".eb-relacionadas .eb-rel").count(), 3);
    const enlaceInterno = page.locator('.eb-articulo a[href^="/recursos/"]').first();
    assert.ok(await enlaceInterno.count(), "enlaces internos a otros ebooks");
    for (const sel of [".eb-articulo", ".eb-faq", ".eb-relacionadas"]) await legible(page, sel, { ancho, nombre: `ebook ${sel} ${nombre}` });
    await page.evaluate(() => document.fonts.ready);
    await capturar(page, `ebook-completo-${nombre}`);
    assert.ok(ldb.some((d) => d["@type"] === "BreadcrumbList"));
    assert.ok(await page.getByText("17 páginas").first().isVisible(), "páginas reales");
    assert.ok(await page.getByText(/PDF de 1\.0 MB/).first().isVisible(), "peso real");
    assert.equal(await page.locator(".eb-bullets li").count(), 5);
    await capturar(page, `ebook-${nombre}`);
    await hidratado(page, "form.eb-form");
    const fe = page.locator("form.eb-form");
    await fe.getByLabel("Nombre", { exact: true }).fill("Luis Pérez");
    await fe.getByLabel("Correo", { exact: true }).fill("luis@empresa.mx");
    await fe.getByLabel(/WhatsApp/).fill("33 1234 5678");
    await fe.getByLabel(/Cuántas personas/).selectOption("11-50");
    await fe.getByRole("button", { name: "Descargar gratis" }).click();
    assert.ok(await page.getByText("Para continuar acepta el Aviso de privacidad.").isVisible(), "sin aviso no descarga");
    assert.equal(await fe.getByLabel(/Quiero recibir noticias sobre reformas laborales/).isChecked(), false, "noticias desmarcada");
    await fe.getByLabel(/He leído y acepto el/).check();
    await fe.getByRole("button", { name: "Descargar gratis" }).click();
    const boton = page.getByRole("link", { name: "Descargar el ebook (PDF)" });
    await boton.waitFor({ timeout: 8000 });
    const cuerpoEb = estado.prospectos.at(-1);
    assert.deepEqual(cuerpoEb.origen, { tipo: "ebook", slug: "ley-2027", utm_source: "meta", utm_medium: "paid", utm_campaign: "ley2027" });
    assert.deepEqual([cuerpoEb.celular, cuerpoEb.empleados, cuerpoEb.acepta_noticias], ["+523312345678", "11-50", false]);
    const [dEb] = await Promise.all([page.waitForEvent("download", { timeout: 10000 }), boton.click()]);
    assert.equal(dEb.suggestedFilename(), "adamia-ley-2027.pdf");
    await legible(page, ".eb", { ancho, nombre: `ebook ${nombre}` });
    await capturar(page, `ebook-descarga-${nombre}`);
    // Sin UTM en la URL (misma sesión): se usan las guardadas.
    await page.goto(base + "/recursos/ley-2027", { waitUntil: "domcontentloaded" });
    await hidratado(page, "form.eb-form");
    await page.locator("form.eb-form").getByLabel("Nombre", { exact: true }).fill("Luis Pérez");
    await page.locator("form.eb-form").getByLabel("Correo", { exact: true }).fill("luis@empresa.mx");
    await page.locator("form.eb-form").getByLabel(/He leído y acepto el/).check();
    await page.locator("form.eb-form").getByRole("button", { name: "Descargar gratis" }).click();
    await page.getByRole("link", { name: "Descargar el ebook (PDF)" }).waitFor({ timeout: 8000 });
    assert.equal(estado.prospectos.at(-1).origen.utm_campaign, "ley2027", "la UTM sobrevive en la sesión");
    for (const fuente of ["google", "linkedin", "whatsapp"]) {
      const pg = await ctx.newPage();
      await pg.goto(base + `/recursos/ley-2027?utm_source=${fuente}&utm_medium=cpc&utm_campaign=ley2027`, { waitUntil: "domcontentloaded" });
      await hidratado(pg, "form.eb-form");
      const f2 = pg.locator("form.eb-form");
      await f2.getByLabel("Nombre", { exact: true }).fill("Prueba");
      await f2.getByLabel("Correo", { exact: true }).fill(`${fuente}@empresa.mx`);
      await f2.getByLabel(/He leído y acepto el/).check();
      await f2.getByRole("button", { name: "Descargar gratis" }).click();
      await pg.getByRole("link", { name: "Descargar el ebook (PDF)" }).waitFor({ timeout: 8000 });
      assert.equal(estado.prospectos.at(-1).origen.utm_source, fuente);
      await pg.close();
    }
    // Descargas extra en Word: teletrabajo-nom-037 trae su política (.docx) junto al PDF.
    await page.goto(base + "/recursos/teletrabajo-nom-037", { waitUntil: "domcontentloaded" });
    await hidratado(page, "form.eb-form");
    await page.locator("form.eb-form").getByLabel("Nombre", { exact: true }).fill("Luis Pérez");
    await page.locator("form.eb-form").getByLabel("Correo", { exact: true }).fill("luis@empresa.mx");
    await page.locator("form.eb-form").getByLabel(/He leído y acepto el/).check();
    await page.locator("form.eb-form").getByRole("button", { name: "Descargar gratis" }).click();
    const word = page.getByRole("link", { name: "Descargar Política de teletrabajo (Word)" });
    await word.waitFor({ timeout: 8000 });
    assert.equal(await word.getAttribute("href"), "/descargas/ebooks/teletrabajo-nom-037/politica-teletrabajo.docx");
    // Un artículo del blog con su «Guía gratis relacionada».
    await page.goto(base + "/blog/reglamento-interior-de-trabajo-lft", { waitUntil: "domcontentloaded" });
    const tarjeta = page.locator(".post-ebook");
    await tarjeta.waitFor({ timeout: 15000 });
    assert.equal(await tarjeta.getAttribute("href"), "/recursos/reglamento-interior");
    assert.ok(await page.getByText("Guía gratis relacionada").isVisible());
    await legible(page, ".post-guia", { ancho, nombre: `blog guía relacionada ${nombre}` });
    await tarjeta.scrollIntoViewIfNeeded();
    await capturar(page, `blog-guia-relacionada-${nombre}`);
    await page.goto(base + "/recursos", { waitUntil: "domcontentloaded" });
    await page.waitForURL(/\/blog\/recursos\?tipo=ebook/, { timeout: 10000 });
    await page.locator(".rec-card[data-tipo=ebook]").first().waitFor({ timeout: 8000 });
    await page.waitForFunction(() => document.querySelectorAll(".rec-card").length === document.querySelectorAll(".rec-card[data-tipo=ebook]").length, null, { timeout: 8000 });
    await capturar(page, `ebook-en-recursos-${nombre}`);

    // 6) Gente que Suma público
    await page.goto(base + "/gente-que-suma/confirmar?token=c.16.5ab.abcdefghijABCDEFGHIJ_-", { waitUntil: "domcontentloaded" });
    await hidratado(page, "[data-confirmar] button");
    await page.getByRole("button", { name: "Sí, quiero recibirlo" }).click();
    await page.getByRole("heading", { name: /Ya eres parte de Gente que Suma/ }).waitFor({ timeout: 8000 });
    assert.equal(estado.confirmar, 1);
    await capturar(page, `confirmar-${nombre}`);
    await page.goto(base + "/gente-que-suma/encuesta?t=e.9.16.abcdefghijABCDEFGHIJ_-&o=1", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "¡Gracias! Respondiste: Reloj checador" }).waitFor({ timeout: 8000 });
    assert.deepEqual(estado.encuesta.at(-1), { token: "e.9.16.abcdefghijABCDEFGHIJ_-", opcion: 1 });
    await capturar(page, `encuesta-${nombre}`);
    await ctx.close();

    // 7) Panel: Gente que Suma e importación
    const ctxA = await contexto(browser, { viewport: { width: ancho, height: alto }, ...movil });
    await ctxA.addCookies([{ name: "token", value: jwt("Admin"), url: base }]);
    const pa = await ctxA.newPage();
    pa.on("pageerror", (e) => errores.push(e.message));
    await pa.goto(base + "/dashboard/newsletter?vista=gente-que-suma", { waitUntil: "domcontentloaded" });
    await pa.getByRole("heading", { name: "Gente que Suma · Diciembre 2026" }).waitFor({ timeout: 15000 });
    assert.equal(await pa.getByRole("tab", { name: "Gente que Suma (mensual)" }).getAttribute("aria-selected"), "true");
    assert.ok(await pa.getByText("Espera tu aprobación", { exact: true }).isVisible());
    assert.ok(await pa.getByText("Nunca se envía sola").isVisible());
    assert.equal(await pa.locator("iframe[title='Vista previa de Gente que Suma']").getAttribute("sandbox"), "");
    await pa.evaluate(() => document.fonts.ready);
    await legible(pa, "[data-vista=gente-que-suma]", { ancho, nombre: `panel GQS ${nombre}`, botones: true });
    await capturar(pa, `panel-gente-que-suma-${nombre}`);
    await hidratado(pa, "#gqs-asunto");
    await pa.getByLabel("Asunto del correo").fill("La IA ya entrevista (y 3 cosas que hacer antes de 2027)");
    await pa.getByLabel("Quitar el dato").check();
    await pa.getByRole("button", { name: "Guardar cambios" }).click();
    await pa.getByText("Cambios guardados.").waitFor({ timeout: 5000 });
    assert.deepEqual(estado.puts.at(-1), { asunto: "La IA ya entrevista (y 3 cosas que hacer antes de 2027)", tendencia: { quitar_dato: true } });
    await pa.getByRole("button", { name: "Aprobar y enviar" }).click();
    assert.ok(await pa.getByText("¿Enviar Gente que Suma ahora a 230 suscriptores?").isVisible(), "confirmación en línea");
    assert.equal(await pa.locator("[role=dialog],[role=alertdialog]").count(), 0);
    await pa.getByRole("button", { name: "Sí, enviar ahora" }).click();
    await pa.getByText("Aprobada. Enviando en lotes de 100…").waitFor({ timeout: 5000 });
    assert.equal(estado.aprobar, 1);

    await pa.getByRole("tab", { name: "Importar contactos" }).click();
    await pa.getByRole("heading", { name: "Importar contactos" }).waitFor({ timeout: 8000 });
    await pa.getByLabel("Archivo (.csv o .xlsx, hasta 2 MB)").setInputFiles({ name: "expo-rh.csv", mimeType: "text/csv", buffer: Buffer.from("nombre,correo,empresa,origen\nAna López,ana@empresa.mx,Acme,evento\n") });
    await pa.getByLabel(/De dónde vienen/).selectOption("evento");
    await pa.getByRole("button", { name: "Revisar archivo" }).click();
    await pa.getByText(/4 personas recibirán UNA vez el correo para confirmar/).waitFor({ timeout: 8000 });
    assert.ok(await pa.getByText("Se dio de baja: no se le escribirá").isVisible());
    await legible(pa, "[data-vista=contactos]", { ancho, nombre: `panel contactos ${nombre}` });
    await capturar(pa, `panel-importar-revision-${nombre}`);
    await pa.getByRole("button", { name: "Importar y dejar 4 por confirmar" }).click();
    await pa.getByText("Importación lista").waitFor({ timeout: 8000 });
    await pa.getByRole("button", { name: /Enviar 4 confirmaciones/ }).waitFor({ timeout: 8000 });
    await pa.getByRole("button", { name: /Enviar 4 confirmaciones/ }).click();
    await pa.getByText("Enviando 4 confirmaciones en lotes de 100.").waitFor({ timeout: 5000 });
    assert.deepEqual([estado.revisar, estado.importar, estado.confirmaciones], [1, 1, 1]);
    await capturar(pa, `panel-importar-${nombre}`);
    await ctxA.close();
  }
  assert.deepEqual(errores, [], "sin errores de JavaScript");
  exito = true;
  console.log("✓ verify-recursos: blog, Recursos RH, descargas, Hazlo con IA, Gente que Suma y panel (1440 y 390)");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { /* ya terminó */ }
  if (!exito) process.exitCode = 1;
}
