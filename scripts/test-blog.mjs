// Blog (docs/blog-automatico.md): mezcla de artículos fijos y publicados por el blog automático, datos estructurados
// (BlogPosting, FAQPage, BreadcrumbList, Organization, WebSite), RSS, mapa del sitio, texto con formato y reglas del panel
// /dashboard/blog. Puras, sin navegador ni red.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  IMAGEN_OG, ancla, deApi, deEstatico, mezclar, paginar, relacionados, indice, partesTexto, textoPlano, jsonLdArticulo, jsonLdBlog, jsonLdSitio,
  jsonSeguro, rss, entradasSitemap, urlBackend, esOficial, fechaIso, fechaLarga, enlacesCompartir,
} from "../src/lib/blog/publico.mjs";
import { borradorDe, cambios, conteo, estadoArticulo, fechaLista, filtrar, validar, validarCorreos, textoHorario } from "../src/lib/blog/panel.mjs";

const SITIO = "https://adamia.com.mx";
const OPC = { backend: "https://api.adamia.com.mx/api", sitio: SITIO };
const FIJO = {
  slug: "registro-electronico-jornada-2027", titulo: "Registro electrónico de la jornada: obligatorio desde 2027", descripcion: "Qué exige la ley.", categoria: "Registro de jornada",
  fecha: "2026-11-21", lectura: "7 min", destacado: true, resumen: ["Uno"],
  secciones: [{ titulo: "Qué dice la ley", parrafos: ["P1"], lista: ["a", "b"], cierre: "Cierre" }, { titulo: "Qué dice la ley", parrafos: ["P2"] }],
  faq: [{ p: "¿Desde cuándo?", r: "Desde 2027." }],
  fuentes: [{ titulo: "Diputados", url: "https://www.diputados.gob.mx/x.pdf" }, { titulo: "LexLatin", url: "https://lexlatin.com/x" }],
};
const OTRO_FIJO = { ...FIJO, slug: "horas-extra-reforma-2026", titulo: "Horas extra", destacado: false, categoria: "Jornada" };
const API = {
  slug: "aguinaldo-2026-cuanto-te-toca", titulo: "Aguinaldo 2026: cuánto te toca", titulo_seo: "Aguinaldo 2026", descripcion: "Cómo calcularlo.", extracto: "Extracto", categoria: "Prestaciones",
  lectura_min: 6, publicado_en: "2026-11-30T09:00:00-06:00", actualizado_en: "2026-12-02T10:00:00-06:00", palabras_clave: ["aguinaldo"],
  portada: { tipo: "portada", ruta: "/checador/blog/publico/imagen/3/portada?v=1", alt: "Ilustración: Aguinaldo", ancho: 1200, alto: 630 },
  imagenes: [{ tipo: "portada", ruta: "/checador/blog/publico/imagen/3/portada?v=1", alt: "Ilustración: Aguinaldo", ancho: 1200, alto: 630 }],
  contenido: { resumen: ["Se paga antes del 20 de diciembre."], secciones: [{ id: "s1", h2: "¿Qué dice la ley?", bloques: [{ tipo: "p", texto: "Al menos **15 días**. Usa la [calculadora](/calculadora-aguinaldos)." }], fuentes: [1] }], adamia: { texto: "ADAMIA lo calcula.", enlaces: [{ ruta: "/funcionalidades/nomina", texto: "Nómina" }, { ruta: "javascript:alert(1)", texto: "malo" }] } },
  faq: [{ p: "¿Cuándo se paga?", r: "Antes del **20 de diciembre**." }],
  fuentes: [{ n: 1, url: "https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf", nombre: "LFT", oficial: true }, { n: 2, url: "http://inseguro.mx", nombre: "x" }],
  aviso_legal: "Informativo.",
};

test("fijo → modelo común: secciones con bloques, anclas únicas, fuente oficial por dominio, lectura", () => {
  const a = deEstatico(FIJO);
  assert.equal(a.origen, "fijo");
  assert.deepEqual(a.secciones.map((s) => s.id), ["que-dice-la-ley", "que-dice-la-ley-2"]);
  assert.deepEqual(a.secciones[0].bloques.map((b) => b.tipo), ["p", "lista", "p"]);
  assert.deepEqual(a.fuentes.map((f) => f.oficial), [true, false]);
  assert.equal(a.lectura_min, 7);
});

test("API → modelo común: imagen absoluta del backend, solo fuentes https, enlaces de ADAMIA internos; slug inválido se ignora", () => {
  const a = deApi(API, OPC);
  assert.equal(a.portada.src, "https://api.adamia.com.mx/api/checador/blog/publico/imagen/3/portada?v=1");
  assert.deepEqual(a.fuentes.map((f) => f.url), ["https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf"]);
  assert.deepEqual(a.adamia.enlaces.map((e) => e.ruta), ["/funcionalidades/nomina"]);
  assert.equal(a.secciones[0].id, "que-dice-la-ley");
  assert.equal(deApi({ ...API, slug: "../x" }, OPC), null);
  assert.equal(deApi({ slug: "sin-titulo" }, OPC), null);
  // Lista mínima (sin contenido) también sirve para la tarjeta.
  const min = deApi({ slug: API.slug, titulo: API.titulo, descripcion: "d", publicado_en: API.publicado_en, portada: API.portada }, OPC);
  assert.equal(min.portada.alt, "Ilustración: Aguinaldo");
  assert.deepEqual(min.secciones, []);
  // Base relativa (demo): la imagen se cuelga del sitio.
  assert.equal(urlBackend("/checador/x", { backend: "/demo/api", sitio: SITIO }), "https://adamia.com.mx/demo/api/checador/x");
});

test("mezclar: fijos + base sin repetir slug (gana el fijo), del más nuevo al más viejo; con solo fijos el destacado va primero", () => {
  const fijos = [deEstatico(OTRO_FIJO), deEstatico(FIJO)];
  assert.equal(mezclar(fijos, [])[0].slug, "registro-electronico-jornada-2027", "backend caído: el destacado de siempre");
  const db = [deApi(API, OPC), deApi({ ...API, slug: "registro-electronico-jornada-2027", titulo: "Duplicado" }, OPC)];
  const m = mezclar(fijos, db);
  assert.deepEqual(m.map((a) => a.slug), ["aguinaldo-2026-cuanto-te-toca", "registro-electronico-jornada-2027", "horas-extra-reforma-2026"]);
  assert.equal(m[1].titulo, FIJO.titulo, "el fijo gana el slug");
  const p = paginar(Array.from({ length: 25 }, (_, i) => ({ slug: `a${i}` })), "3", 12);
  assert.deepEqual([p.pagina, p.paginas, p.articulos.length], [3, 3, 1]);
  assert.equal(paginar([], "x").pagina, 1);
  assert.deepEqual(relacionados(m[2], m, 2).map((x) => x.slug), ["aguinaldo-2026-cuanto-te-toca", "registro-electronico-jornada-2027"]);
});

test("texto con formato: negritas y enlaces solo internos (nada de javascript: ni dominios externos)", () => {
  assert.deepEqual(partesTexto("Hola **mundo** y [precios](/precios)."), [{ t: "texto", v: "Hola " }, { t: "negritas", v: "mundo" }, { t: "texto", v: " y " }, { t: "enlace", v: "precios", href: "/precios" }, { t: "texto", v: "." }]);
  assert.deepEqual(partesTexto("[x](javascript:alert(1))").map((p) => p.t), ["texto", "texto"]);
  assert.deepEqual(partesTexto("[x](//malo.com)").map((p) => p.t), ["texto"]);
  assert.deepEqual(partesTexto("[x](https://malo.com)").map((p) => p.t), ["texto"]);
  assert.equal(textoPlano("Al menos **15 días** en la [LFT](/blog)."), "Al menos 15 días en la LFT.");
  assert.equal(ancla("¿Cuánto es? Señal"), "cuanto-es-senal");
  assert.equal(esOficial("https://sidof.segob.gob.mx/x"), true);
  assert.equal(esOficial("https://gob.mx.malo.com/x"), false);
  assert.equal(fechaIso("2026-11-21"), "2026-11-21T12:00:00-06:00");
  assert.equal(fechaLarga("2026-11-30T09:00:00-06:00"), "30 de noviembre de 2026");
  assert.match(enlacesCompartir("https://adamia.com.mx/blog/a", "Hola & adiós").whatsapp, /^https:\/\/wa\.me\/\?text=Hola%20%26%20adi%C3%B3s%20https/);
});

test("JSON-LD: BlogPosting con imagen 1200×630, fechas, autor y citas; FAQPage sin formato; migas; seguro dentro de <script>", () => {
  const a = deApi(API, OPC);
  const [post, faq, migas] = jsonLdArticulo(a, { sitio: SITIO });
  assert.equal(post["@type"], "BlogPosting");
  assert.equal(post.datePublished, "2026-11-30T09:00:00-06:00");
  assert.equal(post.dateModified, "2026-12-02T10:00:00-06:00");
  assert.deepEqual([post.image.url, post.image.width, post.image.height], [a.portada.src, 1200, 630]);
  assert.equal(post.mainEntityOfPage["@id"], `${SITIO}/blog/${API.slug}`);
  assert.equal(post.inLanguage, "es-MX");
  assert.equal(post.citation[0].url, "https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf");
  assert.equal(faq["@type"], "FAQPage");
  assert.equal(faq.mainEntity[0].acceptedAnswer.text, "Antes del 20 de diciembre.");
  assert.deepEqual(migas.itemListElement.map((x) => x.name), ["Inicio", "Blog", API.titulo]);
  // Sin imagen: la de ADAMIA por omisión.
  const fijo = jsonLdArticulo(deEstatico(FIJO), { sitio: SITIO })[0];
  assert.equal(fijo.image.url, `${SITIO}${IMAGEN_OG.ruta}`);
  assert.doesNotMatch(jsonSeguro({ x: "</script><!--" }), /<\/script>|<!--/);
  assert.equal(JSON.parse(jsonSeguro({ x: "</script>" })).x, "</script>");
  const [org, web] = jsonLdSitio({ sitio: SITIO });
  assert.deepEqual([org["@type"], web["@type"], web.url], ["Organization", "WebSite", SITIO]);
  assert.equal(jsonLdBlog([a], { sitio: SITIO }).blogPost[0].url, `${SITIO}/blog/${API.slug}`);
});

test("RSS 2.0 válido y escapado; mapa del sitio con la fecha de cambio", () => {
  const lista = mezclar([deEstatico(FIJO)], [deApi({ ...API, titulo: "Aguinaldo <2026> & más" }, OPC)]);
  const x = rss(lista, { sitio: SITIO });
  assert.match(x, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<rss version="2.0"/);
  assert.match(x, /<title>Aguinaldo &lt;2026&gt; &amp; más<\/title>/);
  assert.match(x, /<atom:link href="https:\/\/adamia\.com\.mx\/blog\/rss\.xml" rel="self"/);
  assert.match(x, /<pubDate>Mon, 30 Nov 2026 15:00:00 GMT<\/pubDate>/);
  assert.match(x, /<lastBuildDate>Wed, 02 Dec 2026 16:00:00 GMT<\/lastBuildDate>/);
  assert.equal((x.match(/<item>/g) ?? []).length, 2);
  assert.match(x, /<language>es-MX<\/language>/);
  const s = entradasSitemap(lista, { sitio: SITIO });
  assert.deepEqual(s[0], { url: `${SITIO}/blog/${API.slug}`, lastModified: "2026-12-02", changeFrequency: "monthly", priority: 0.8 });
  assert.equal(s[1].lastModified, "2026-11-21");
  assert.ok(indice(deApi(API, OPC)).some((i) => i.id === "fuentes"));
});

test("panel: estado con texto, filtros, conteo, PUT solo con lo que cambió (y la revisión), validación de largos", () => {
  const a = { id: 3, estado: "programado", titulo: "Aguinaldo 2026: cuánto te toca y cómo calcularlo", titulo_seo: "Aguinaldo 2026: cuánto te toca", descripcion: "x".repeat(80), extracto: "e", categoria: "Prestaciones", palabras_clave: ["aguinaldo"], revision: 4, publicar_en: "2026-11-30 09:00:00",
    contenido: { secciones: [{ id: "s1", h2: "Ley", bloques: [{ tipo: "p", texto: "P" }, { tipo: "lista", items: ["a", "b"] }] }] }, faq: Array.from({ length: 4 }, (_, i) => ({ p: `P${i}`, r: "R" })) };
  assert.deepEqual(estadoArticulo(a), { texto: "Programado", tono: "info", color: "#0284c7" });
  assert.equal(estadoArticulo({ estado: "borrador" }).texto, "Generando…");
  assert.equal(estadoArticulo({ estado: "error", titulo: "x" }).texto, "No pasó la revisión");
  assert.deepEqual(fechaLista(a), { etiqueta: "Se publica", valor: "30/11/2026 9:00" });
  assert.deepEqual(filtrar([a, { ...a, id: 4, estado: "publicado", titulo: "Vacaciones" }], { texto: "AGUINALDO" }).map((x) => x.id), [3]);
  assert.deepEqual(conteo([a]), { publicado: 0, programado: 1, borrador: 0, error: 0, despublicado: 0 });
  const ed = borradorDe(a);
  assert.equal(cambios(a, ed, 4), null, "sin cambios no hay PUT");
  ed.titulo = "Otro título bastante largo";
  ed.secciones[0].bloques[1].items = ["a", "c"];
  ed.palabras_clave = "aguinaldo, Prestaciones ,aguinaldo";
  assert.deepEqual(cambios(a, ed, 4), { revision: 4, titulo: "Otro título bastante largo", palabras_clave: ["aguinaldo", "prestaciones"], secciones: [{ id: "s1", bloques: [{}, { items: ["a", "c"] }] }] });
  assert.deepEqual(validar(ed), {});
  ed.titulo_seo = "x".repeat(61);
  ed.faq = ed.faq.slice(0, 2);
  const v = validar(ed);
  assert.match(v.titulo_seo, /lleva 61/);
  assert.match(v.faq, /de 4 a 6/);
  assert.deepEqual(validarCorreos("A@b.mx, a@b.mx"), { lista: ["a@b.mx"] });
  assert.match(validarCorreos("hola").error, /no es un correo/);
  assert.equal(textoHorario({ dia: 1, hora_generar: 7, hora_publicar: 9 }), "Lunes 7:00 genera · 9:00 publica");
});
