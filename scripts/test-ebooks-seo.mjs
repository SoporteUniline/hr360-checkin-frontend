// SEO de los ebooks (06/12/2026, docs/marketing-rh.md): intérprete del seo.md (src/lib/ebooks/seo.mjs) con los dos
// formatos reales de FAQ, títulos «##» o «###» en el artículo, Schema como arreglo, @graph o ```html con <script>,
// secciones que faltan, basura; los 17 archivos reales; JSON-LD (Article con la imagen OG, FAQPage igual a la visible,
// BreadcrumbList igual a las migas, sin Book suelto); guías relacionadas; tarjeta del blog; conversión de Google Ads.
// node --test scripts/test-ebooks-seo.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EBOOKS, ebookPorSlug } from "../src/lib/ebooks/catalogo.mjs";
import { afinidad, ebookParaArticulo, ebooksEnlazados, faqCoincide, fechaContenido, jsonLdEbook, nivelarTitulos, parsearAlts, parsearFaq, parsearSchema, parsearSeo, relacionadas, secciones, textoArticulo } from "../src/lib/ebooks/seo.mjs";
import { conversionGoogleAds } from "../src/lib/ebooks/conversiones.mjs";
import { jsonSeguro } from "../src/lib/blog/publico.mjs";

const CONTENIDO = fileURLToPath(new URL("../src/content/recursos", import.meta.url));
const leer = (slug) => parsearSeo(readFileSync(`${CONTENIDO}/${slug}.md`, "utf8"));
const REALES = EBOOKS.map((e) => ({ e, seo: leer(e.slug) }));
const SITIO = "https://adamia.com.mx";
const migasDe = (e) => [{ nombre: "Inicio", ruta: "/" }, { nombre: "Recursos", ruta: "/blog/recursos" }, { nombre: e.titulo, ruta: `/recursos/${e.slug}` }];

const EJEMPLO = `# SEO · prueba

## Keyword principal
ley silla México

## Keywords secundarias
- qué es la ley silla
- ley silla multa

## Title
Ley Silla: guía

## Meta description
Descripción de prueba.

## Slug
ley-silla

## H1
Ley Silla en México

## Artículo

**Entrada.** Con [otra guía](/recursos/ley-2027) y [la misma](/recursos/ley-silla).

> **¿Quieres el PDF?** [Descarga gratis](/recursos/ley-silla).

### Qué es
Texto con <b>html</b> que se queda como texto.

#### Detalle
| A | B |
|---|---|
| 1 | 2 |

\`\`\`
## FAQ
esto no es una sección
\`\`\`

## FAQ

### ¿Primera?
Respuesta uno
en dos líneas.

### ¿Segunda?
Respuesta **dos** con [enlace](/recursos/nom-035).

## Schema
\`\`\`json
[{ "@context": "https://schema.org", "@type": "Article", "headline": "X", "datePublished": "2026-12-06", "dateModified": "2026-12-07" },
 { "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{ "@type": "Question", "name": "¿Primera?" }, { "@type": "Question", "name": "¿Segunda?" }] }]
\`\`\`

## Alt de imágenes
- Portada: «Portada de prueba»
- OG (og-1200x630.png): Imagen «con comillas» adentro
`;

test("secciones: solo cortan los nombres conocidos, nunca dentro de ``` ; el «# SEO ·» se ignora", () => {
  const s = secciones(EJEMPLO);
  assert.deepEqual(Object.keys(s).sort(), ["alts", "articulo", "description", "faq", "h1", "keyword", "keywords", "schema", "slug", "title"].sort());
  assert.match(s.articulo, /esto no es una sección/);
  assert.match(s.faq, /^### ¿Primera\?/);
});

test("parsearSeo: campos, artículo nivelado (### → H2), cita libre, HTML como texto, FAQ y Schema", () => {
  const r = parsearSeo(EJEMPLO);
  assert.equal(r.keyword, "ley silla México");
  assert.deepEqual(r.keywords, ["qué es la ley silla", "ley silla multa"]);
  assert.deepEqual([r.title, r.description, r.slug, r.h1], ["Ley Silla: guía", "Descripción de prueba.", "ley-silla", "Ley Silla en México"]);
  const tipos = r.articulo.bloques.map((b) => b.t);
  assert.deepEqual(tipos.filter((t) => /^h/.test(t)), ["h2", "h3"], "### → h2 y #### → h3");
  assert.ok(tipos.includes("cita") && tipos.includes("tabla"));
  assert.ok(!tipos.includes("aviso"), "la cita sin tipo no es un aviso «Consejo»");
  assert.match(textoArticulo(r.articulo.bloques), /<b>html<\/b>/, "el HTML queda como texto");
  assert.deepEqual(r.faq, [{ p: "¿Primera?", r: "Respuesta uno en dos líneas." }, { p: "¿Segunda?", r: "Respuesta **dos** con [enlace](/recursos/nom-035)." }]);
  assert.deepEqual(r.schema.map((n) => n["@type"]), ["Article", "FAQPage"]);
  assert.ok(faqCoincide(r));
  assert.equal(fechaContenido(r), "2026-12-07");
  assert.deepEqual(r.alts, { portada: "Portada de prueba", og: "Imagen «con comillas» adentro" });
  assert.deepEqual(ebooksEnlazados(r.articulo.bloques, "ley-silla"), ["ley-2027"], "sin el propio, en orden");
  assert.ok(r.problemas.some((p) => /HTML/.test(p)), "el HTML se reporta");
});

test("nivelarTitulos: «##/###» se quedan; «###/####» suben uno; no toca lo de ``` ", () => {
  assert.equal(nivelarTitulos("## A\n### B"), "## A\n### B");
  assert.equal(nivelarTitulos("### A\n#### B\n```\n### C\n```"), "## A\n### B\n```\n### C\n```");
  assert.equal(nivelarTitulos("sin títulos"), "sin títulos");
});

test("FAQ en negritas («**¿P?**» + respuesta) también se lee", () => {
  assert.deepEqual(parsearFaq("**¿Uno?**\nRespuesta 1.\n\n**¿Dos?**\nRespuesta 2.\n"), [{ p: "¿Uno?", r: "Respuesta 1." }, { p: "¿Dos?", r: "Respuesta 2." }]);
  assert.deepEqual(parsearFaq("**¿Sin respuesta?**"), []);
});

test("Schema: arreglo, objeto con @graph, ```html con <script> y JSON roto", () => {
  assert.deepEqual(parsearSchema('```json\n{"@context":"https://schema.org","@graph":[{"@type":"Article"},{"@type":"FAQPage"}]}\n```').map((n) => [n["@type"], n["@context"]]), [["Article", "https://schema.org"], ["FAQPage", "https://schema.org"]]);
  assert.equal(parsearSchema('```html\n<script type="application/ld+json">\n{"@type":"Article"}\n</script>\n```')[0]["@type"], "Article");
  assert.equal(parsearSchema("```json\n{ roto\n```"), null);
  assert.equal(parsearSchema(""), null);
});

test("alts: con y sin «», con (archivo) en la etiqueta", () => {
  assert.deepEqual(parsearAlts("- Portada (portada.webp): «Uno»\n- OG: Dos: con dos puntos"), { portada: "Uno", og: "Dos: con dos puntos" });
});

test("si falta todo o viene basura, no lanza: campos null y la lista de problemas", () => {
  for (const basura of ["", "solo texto", "## Title\n", "## Artículo\n```\n## FAQ\n", null, undefined]) {
    const r = parsearSeo(basura);
    assert.equal(r.h1, null);
    assert.ok(Array.isArray(r.faq) && Array.isArray(r.articulo.bloques));
    assert.ok(r.problemas.length > 0);
  }
  // La página arma su JSON-LD aunque no haya seo.md (todo sale del catálogo).
  const e = ebookPorSlug("ley-2027");
  const ld = jsonLdEbook({ e, seo: null, sitio: SITIO, paginas: 17, migas: migasDe(e), faq: [], imagen: `${SITIO}${e.archivos.og}` });
  assert.deepEqual(ld.map((d) => d["@type"]), ["Article", "BreadcrumbList"]);
  assert.equal(ld[0].headline, e.titulo);
});

test("los 17 seo.md reales: sin problemas, slug, title ≤ 65, description, H1, artículo con H2, FAQ = Schema, fecha", () => {
  assert.equal(REALES.length, 17);
  for (const { e, seo } of REALES) {
    assert.deepEqual(seo.problemas, [], e.slug);
    assert.equal(seo.slug, e.slug);
    assert.ok(seo.title && seo.title.length <= 65, `${e.slug}: title`);
    assert.ok(seo.description && seo.description.length >= 110 && seo.description.length <= 165, `${e.slug}: description (${seo.description?.length})`);
    assert.ok(seo.h1 && seo.keyword && seo.keywords.length >= 5, e.slug);
    assert.ok(seo.articulo.bloques.filter((b) => b.t === "h2").length >= 5, `${e.slug}: H2 del artículo`);
    assert.ok(!seo.articulo.bloques.some((b) => b.t === "aviso"), `${e.slug}: sin avisos «Consejo» inventados`);
    assert.ok(seo.faq.length >= 5, `${e.slug}: FAQ`);
    assert.ok(faqCoincide(seo), `${e.slug}: la FAQ del Schema dice lo mismo que la visible`);
    assert.deepEqual(seo.schema.map((n) => n["@type"]).sort(), ["Article", "BreadcrumbList", "FAQPage"], e.slug);
    assert.match(fechaContenido(seo), /^2026-\d\d-\d\d$/);
    assert.ok(seo.alts.portada && seo.alts.og, `${e.slug}: alts`);
  }
});

test("JSON-LD: Article con la imagen OG y url canónica, Book dentro (páginas), FAQPage = FAQ visible, migas = visibles, </script> escapado", () => {
  for (const { e, seo } of REALES) {
    const url = `${SITIO}/recursos/${e.slug}`;
    const ld = jsonLdEbook({ e, seo, sitio: SITIO, paginas: e.paginas, migas: migasDe(e), faq: seo.faq, imagen: `${SITIO}/descargas/ebooks/${e.slug}/og-1200x630.png` });
    assert.deepEqual(ld.map((d) => d["@type"]), ["Article", "FAQPage", "BreadcrumbList"]);
    const [a, f, b] = ld;
    assert.equal(a.image, `https://adamia.com.mx/descargas/ebooks/${e.slug}/og-1200x630.png`, `${e.slug}: imagen (el seo.md a veces trae /recursos/<slug>/og…)`);
    assert.equal(a.mainEntityOfPage["@id"], url);
    assert.equal(a.headline, seo.h1.length > 110 ? a.headline : seo.h1);
    assert.ok(a.headline.length <= 110);
    assert.equal(a.about["@type"], "Book");
    assert.equal(a.about.numberOfPages, e.paginas);
    assert.ok(!ld.some((d) => d["@type"] === "Book"), "sin Book suelto que compita con el Article");
    assert.equal(f.mainEntity.length, seo.faq.length);
    assert.ok(f.mainEntity.every((q) => !/\*\*|\]\(/.test(q.acceptedAnswer.text)), `${e.slug}: respuestas en texto plano`);
    assert.deepEqual(b.itemListElement.map((x) => [x.name, x.item]), [["Inicio", SITIO], ["Recursos", `${SITIO}/blog/recursos`], [e.titulo, url]]);
  }
  const s = jsonSeguro({ t: "</script><script>alert(1)</script>" });
  assert.ok(!s.includes("</script>") && !s.includes("<"));
});

test("guías relacionadas: 3, nunca la misma, primero las enlazadas en el artículo y si no, por palabras clave", () => {
  for (const { e, seo } of REALES) {
    const r = relacionadas(e, seo, REALES);
    assert.equal(r.length, 3, e.slug);
    assert.ok(!r.some((x) => x.slug === e.slug));
    assert.deepEqual(r.map((x) => x.slug).slice(0, Math.min(3, ebooksEnlazados(seo.articulo.bloques, e.slug).length)), ebooksEnlazados(seo.articulo.bloques, e.slug).slice(0, 3));
  }
  // Sin enlaces en el artículo: por palabras clave.
  const sinEnlaces = { e: { slug: "x", titulo: "Vacaciones" }, seo: { keyword: "prima vacacional", keywords: ["tabla de vacaciones por antigüedad"], articulo: { bloques: [] } } };
  assert.equal(relacionadas(sinEnlaces.e, sinEnlaces.seo, REALES)[0].slug, "vacaciones-dignas");
});

test("tarjeta del blog: el ebook del tema del artículo (o ninguno)", () => {
  const caso = (titulo, extra = {}) => ebookParaArticulo({ titulo, palabras_clave: [], descripcion: "", ...extra }, REALES)?.slug ?? null;
  assert.equal(caso("Registro electrónico de la jornada 2027: qué es y cómo cumplir"), "ley-2027");
  assert.equal(caso("Reglamento interior de trabajo según la LFT"), "reglamento-interior");
  assert.equal(caso("Cómo calcular el aguinaldo 2026"), "aguinaldo-ptu");
  assert.equal(caso("Ley Silla: lo que debe hacer tu negocio"), "ley-silla");
  assert.equal(caso("Prima vacacional: cómo se calcula", { palabras_clave: ["vacaciones dignas"] }), "vacaciones-dignas");
  assert.equal(caso("Sistema de gestión de calidad ISO 9001"), null);
  assert.equal(caso("Perfil de puesto vs. descripción de puesto"), null);
  assert.ok(afinidad("ley silla en tu tienda", ["ley silla México"]) >= 3);
});

test("Google Ads: solo con destino válido, cookies de publicidad aceptadas y gtag cargado", () => {
  const llamadas = [];
  const gtag = (...a) => llamadas.push(a);
  const destino = "AW-123456789/AbCdEf-12";
  assert.equal(conversionGoogleAds({ destino, consentimiento: "aceptadas", gtag }), true);
  assert.deepEqual(llamadas, [["event", "conversion", { send_to: destino }]]);
  assert.equal(conversionGoogleAds({ destino: undefined, consentimiento: "aceptadas", gtag }), false, "sin la variable");
  assert.equal(conversionGoogleAds({ destino: "", consentimiento: "aceptadas", gtag }), false);
  assert.equal(conversionGoogleAds({ destino: "G-ABC123", consentimiento: "aceptadas", gtag }), false, "no es un destino de Ads");
  assert.equal(conversionGoogleAds({ destino, consentimiento: "rechazadas", gtag }), false, "sin consentimiento");
  assert.equal(conversionGoogleAds({ destino, consentimiento: null, gtag }), false);
  assert.equal(conversionGoogleAds({ destino, consentimiento: "aceptadas", gtag: undefined }), false, "gtag no cargado");
  assert.equal(conversionGoogleAds({ destino, consentimiento: "aceptadas", gtag: () => { throw new Error("x"); } }), false, "nunca lanza");
  assert.equal(llamadas.length, 1);
});
