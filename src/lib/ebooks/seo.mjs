// SEO de los ebooks (06/12/2026, docs/marketing-rh.md): lee el archivo src/content/recursos/<slug>.md que viene con cada
// ebook (antes public/descargas/ebooks/<slug>/seo.md; ya no se sirve crudo) y lo convierte en datos para la página
// /recursos/<slug>: title, meta description, H1, artículo (bloques del Markdown seguro del Centro de ayuda, sin HTML),
// FAQ, JSON-LD y alt de las imágenes. Puro (sin fs ni React): lo prueba scripts/test-ebooks-seo.mjs.
//
// FORMATO REAL DEL ARCHIVO (17 archivos, dos variantes):
//   # SEO · <lo que sea>                        ← se ignora
//   ## Keyword principal / ## Keywords secundarias (lista «- ») / ## Title / ## Meta description / ## Slug / ## H1
//   ## Artículo        el cuerpo en Markdown. Sus títulos son «###»/«####» en la mayoría y «##»/«###» en 3 archivos
//                      (finiquito-y-liquidacion, reglamento-interior, salario-minimo-2027): se nivelan para que el más
//                      alto sea un H2 de la página. Un «## …» del artículo NO corta la sección: solo cortan los nombres
//                      de sección de esta lista.
//   ## FAQ             «### ¿Pregunta?» + respuesta, o «**¿Pregunta?**» + respuesta en la línea siguiente.
//   ## Schema          ```json … ``` con un arreglo [Article, FAQPage, BreadcrumbList] o un objeto { "@graph": […] }; en 3
//                      archivos va como ```html con <script type="application/ld+json"> alrededor (se quita).
//   ## Alt de imágenes «- Portada: «…»» / «- Portada (portada.webp): …» y lo mismo para «OG».
// Si falta una sección, la página usa lo del catálogo (src/lib/ebooks/catalogo.mjs) y no se rompe.
import { parsearEnLinea, parsearMarkdown, recorrer, textoDeBloque, textoDeNodos } from "../ayuda/markdown.mjs";

const quitarAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "");
const normal = (t) => quitarAcentos(t).toLowerCase().replace(/\s+/g, " ").trim();

// Nombre del título «## …» → clave. Solo estos cortan secciones (así un «## Qué incluye…» del artículo no corta nada).
const SECCIONES = new Map([
  ["keyword principal", "keyword"], ["keywords secundarias", "keywords"], ["title", "title"], ["meta description", "description"],
  ["slug", "slug"], ["h1", "h1"], ["articulo", "articulo"], ["faq", "faq"], ["preguntas frecuentes", "faq"], ["schema", "schema"],
  ["schema json-ld", "schema"], ["alt de imagenes", "alts"],
]);
const RE_SECCION = /^##\s+(.+?)\s*#*\s*$/;
const RE_CERCA = /^\s*(```|~~~)/;

/** Texto completo → { clave: texto } de las secciones conocidas (respeta los bloques ``` para no cortar dentro). */
export function secciones(texto) {
  const lineas = String(texto ?? "").replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n");
  const salida = {};
  let actual = null;
  let enCerca = false;
  for (const l of lineas) {
    if (RE_CERCA.test(l)) enCerca = !enCerca;
    const m = !enCerca && RE_SECCION.exec(l);
    const clave = m ? SECCIONES.get(normal(m[1]).replace(/[:.]$/, "")) : null;
    if (clave) { actual = clave; salida[clave] ??= []; continue; }
    if (actual) salida[actual].push(l);
  }
  return Object.fromEntries(Object.entries(salida).map(([k, v]) => [k, v.join("\n").trim()]));
}

const unaLinea = (t) => String(t ?? "").split("\n").map((x) => x.trim()).filter(Boolean).join(" ").replace(/^["«]|["»]$/g, "").trim();
const lista = (t) => String(t ?? "").split("\n").map((l) => l.replace(/^\s*(?:[-*]|\d+[.)])\s+/, "").trim()).filter(Boolean);

/** Nivela los títulos del artículo: el más alto pasa a «##» (H2 de la página). Respeta los bloques ```. */
export function nivelarTitulos(md) {
  const lineas = String(md ?? "").split("\n");
  let enCerca = false;
  const niveles = [];
  for (const l of lineas) { if (RE_CERCA.test(l)) enCerca = !enCerca; else if (!enCerca) { const m = /^(#{1,6})\s/.exec(l); if (m) niveles.push(m[1].length); } }
  if (!niveles.length) return String(md ?? "");
  const delta = Math.min(...niveles) - 2;
  if (!delta) return String(md ?? "");
  enCerca = false;
  return lineas.map((l) => {
    if (RE_CERCA.test(l)) { enCerca = !enCerca; return l; }
    if (enCerca) return l;
    return l.replace(/^(#{1,6})(?=\s)/, (h) => "#".repeat(Math.max(2, h.length - delta)));
  }).join("\n");
}

/** FAQ en cualquiera de los dos formatos → [{ p, r }] (r en Markdown en línea; varias líneas se unen). */
export function parsearFaq(md) {
  const salida = [];
  let actual = null;
  for (const l of String(md ?? "").split("\n")) {
    const t = l.trim();
    const pregunta = /^#{2,6}\s+(.+?)\s*#*$/.exec(t) ?? /^\*\*([^*].*?)\*\*\s*$/.exec(t);
    if (pregunta) { actual = { p: pregunta[1].trim(), r: [] }; salida.push(actual); continue; }
    if (actual && t) actual.r.push(t.replace(/^\s*[-*]\s+/, ""));
  }
  return salida.map((f) => ({ p: f.p, r: f.r.join(" ").trim() })).filter((f) => f.p && f.r);
}

/** Bloque ```json del Schema → lista plana de nodos (arreglo, objeto suelto u objeto con @graph). null si no se lee. */
export function parsearSchema(md) {
  const m = /```[\w-]*\s*\n([\s\S]*?)\n\s*```/.exec(String(md ?? "")) ?? [null, md];
  // 3 archivos lo traen como ```html con <script type="application/ld+json"> … </script> alrededor.
  const json = String(m[1] ?? "").trim().replace(/^<script\b[^>]*>/i, "").replace(/<\/script>\s*$/i, "").trim();
  try {
    const dato = JSON.parse(json);
    const plana = (d) => (Array.isArray(d) ? d.flatMap(plana) : d && typeof d === "object" ? (Array.isArray(d["@graph"]) ? d["@graph"].map((g) => ({ "@context": d["@context"], ...g })) : [d]) : []);
    const nodos = plana(dato).filter((n) => n && typeof n === "object" && n["@type"]);
    return nodos.length ? nodos : null;
  } catch {
    return null;
  }
}

/** «- Portada (portada.webp): «texto»» → { portada, og } (y cualquier otra etiqueta en minúsculas). */
export function parsearAlts(md) {
  const salida = {};
  for (const l of lista(md)) {
    const m = /^([^:]{1,60}?)(?:\s*\([^)]*\))?\s*:\s*(.+)$/.exec(l);
    if (!m) continue;
    let v = m[2].trim();
    if (v.startsWith("«") && v.endsWith("»") && !v.slice(1, -1).includes("«")) v = v.slice(1, -1).trim();
    const k = normal(m[1]).replace(/[^a-z0-9]+/g, "_");
    if (v) salida[k === "open_graph" ? "og" : k] = v;
  }
  return salida;
}

/** Enlaces internos a otros ebooks dentro del artículo, en orden y sin repetir: ["ley-2027", …]. */
export function ebooksEnlazados(bloques, propio = null) {
  const vistos = [];
  recorrer(bloques, { enlace: (href) => {
    const m = /^\/recursos\/([a-z0-9-]+)\/?(?:[?#].*)?$/.exec(href);
    if (m && m[1] !== propio && !vistos.includes(m[1])) vistos.push(m[1]);
  } });
  return vistos;
}

/**
 * Archivo completo → datos para la página. Nunca lanza: lo que falta queda null/[] y va en `problemas`.
 * → { keyword, keywords, title, description, slug, h1, articulo: { bloques, md }, faq, schema, alts, problemas }
 */
export function parsearSeo(texto) {
  const s = secciones(texto);
  const problemas = [];
  for (const k of ["keyword", "title", "description", "h1", "articulo", "faq", "schema"]) if (!s[k]) problemas.push(`Falta la sección «${k}».`);
  const md = nivelarTitulos(s.articulo ?? "");
  const { bloques, problemas: pm } = md ? parsearMarkdown(md, { citasLibres: true }) : { bloques: [], problemas: [] };
  problemas.push(...pm.map((p) => `Artículo, línea ${p.linea}: ${p.mensaje}`));
  const faq = parsearFaq(s.faq);
  if (s.faq && !faq.length) problemas.push("La FAQ no tiene preguntas que se puedan leer.");
  const schema = s.schema ? parsearSchema(s.schema) : null;
  if (s.schema && !schema) problemas.push("El Schema no es JSON válido.");
  return {
    keyword: unaLinea(s.keyword) || null,
    keywords: lista(s.keywords),
    title: unaLinea(s.title) || null,
    description: unaLinea(s.description) || null,
    slug: unaLinea(s.slug) || null,
    h1: unaLinea(s.h1) || null,
    articulo: { md, bloques },
    faq,
    schema,
    alts: parsearAlts(s.alts),
    problemas,
  };
}

/** Texto plano de una respuesta de la FAQ (para el JSON-LD). */
export const textoFaq = (r) => textoDeNodos(parsearEnLinea(r)).replace(/\s+/g, " ").trim();
/** Texto plano del artículo (para buscar un fragmento en las pruebas o contar palabras). */
export const textoArticulo = (bloques) => bloques.map(textoDeBloque).filter(Boolean).join("\n");

// ───────── relación entre ebooks y con el blog ─────────
const VACIAS = new Set("a al ante como con cual cuales cuando cuanto de del desde donde e el en entre es esta este gratis guia la las le lo los mas me mi mis o para por que se segun si sin sobre su sus te tu tus un una uno y ya mexico 2025 2026 2027 2028 ebook pdf descarga descargar empresa empresas pyme pymes trabajador trabajadores patron patrones".split(" "));
/** Palabras con significado de un texto (sin acentos, sin palabras vacías ni años). */
export const palabras = (t) => normal(t).replace(/[^a-z0-9ñ-]+/g, " ").split(" ").map((w) => w.replace(/^-+|-+$/g, "")).filter((w) => (w.length > 2 || /^\d{2}$/.test(w)) && !VACIAS.has(w));

/** Frases clave de un ebook: la principal, las secundarias y su título del catálogo. */
export const frasesEbook = (e, seo) => [seo?.keyword, ...(seo?.keywords ?? []), e?.titulo].filter(Boolean);

/**
 * Qué tanto se parece el tema de un texto a un ebook. Cada frase clave suma si TODAS sus palabras están en el texto
 * (la principal vale más), y la mitad si es larga (3+ palabras) y están al menos 3 de cada 4.
 */
export function afinidad(texto, frases) {
  const enTexto = new Set(palabras(texto));
  let puntos = 0;
  frases.forEach((f, i) => {
    const ws = [...new Set(palabras(f))];
    if (!ws.length) return;
    const hay = ws.filter((w) => enTexto.has(w)).length;
    const valor = i === 0 ? 3 : 1 + Math.min(ws.length, 3) * 0.25;
    if (hay === ws.length) puntos += valor;
    else if (ws.length >= 3 && hay / ws.length >= 0.75) puntos += valor / 2;
  });
  return puntos;
}

/**
 * Guías relacionadas de un ebook: primero las que enlaza el artículo (en orden), luego las de más palabras clave en
 * común. todos = [{ e, seo }]. → [e] (máximo n, nunca el mismo).
 */
export function relacionadas(e, seo, todos, n = 3) {
  const porSlug = new Map(todos.map((x) => [x.e.slug, x]));
  const elegidas = ebooksEnlazados(seo?.articulo?.bloques ?? [], e.slug).filter((s) => porSlug.has(s)).slice(0, n);
  if (elegidas.length < n) {
    const mias = new Set(frasesEbook(e, seo).flatMap(palabras));
    const resto = todos.filter((x) => x.e.slug !== e.slug && !elegidas.includes(x.e.slug))
      .map((x, i) => ({ s: x.e.slug, i, p: frasesEbook(x.e, x.seo).flatMap(palabras).filter((w, k, arr) => arr.indexOf(w) === k && mias.has(w)).length }))
      .sort((a, b) => b.p - a.p || a.i - b.i);
    elegidas.push(...resto.slice(0, n - elegidas.length).map((x) => x.s));
  }
  return elegidas.map((s) => porSlug.get(s).e);
}

/**
 * Ebook para la tarjeta «Guía gratis relacionada» de un artículo del blog: el de más afinidad entre título, palabras
 * clave y descripción del artículo y las frases clave de cada ebook. null si ninguno pasa el mínimo.
 */
export function ebookParaArticulo(articulo, todos, { minimo = 3 } = {}) {
  const fuerte = [articulo?.titulo, articulo?.titulo_seo, articulo?.categoria, ...(articulo?.palabras_clave ?? [])].filter(Boolean).join(" · ");
  const texto = `${fuerte} · ${articulo?.descripcion ?? ""}`;
  let mejor = null;
  for (const x of todos) {
    const p = afinidad(fuerte, frasesEbook(x.e, x.seo)) * 2 + afinidad(texto, frasesEbook(x.e, x.seo));
    if (p >= minimo && (!mejor || p > mejor.p)) mejor = { e: x.e, p };
  }
  return mejor?.e ?? null;
}

// ───────── JSON-LD ─────────
/**
 * Article + FAQPage + BreadcrumbList del seo.md, ajustados a la página real: url canónica, imagen OG del ebook, H1 como
 * headline, FAQ igual a la visible y migas iguales a las visibles. Lo que falte se arma con el catálogo. El libro va
 * DENTRO del Article (about: Book) para no tener dos entidades principales con la misma url.
 * → [Article, FAQPage?, BreadcrumbList]
 */
export function jsonLdEbook({ e, seo, sitio, paginas, migas, faq, imagen }) {
  const url = `${sitio}/recursos/${e.slug}`;
  const del = (tipo) => (seo?.schema ?? []).find((n) => n["@type"] === tipo) ?? {};
  const org = { "@type": "Organization", name: "ADAMIA", url: sitio };
  const a = del("Article");
  const { "@context": _c, "@id": _i, image: _img, ...resto } = a;
  const titular = seo?.h1 ?? a.headline ?? e.titulo;
  const article = {
    "@context": "https://schema.org",
    ...resto,
    "@type": "Article",
    "@id": `${url}#articulo`,
    headline: titular.length > 110 ? `${titular.slice(0, 107).trimEnd()}…` : titular,
    description: seo?.description ?? a.description ?? e.descripcion,
    image: imagen,
    inLanguage: "es-MX",
    datePublished: a.datePublished ?? e.publicado,
    dateModified: a.dateModified ?? a.datePublished ?? e.publicado,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: a.author ?? org,
    publisher: a.publisher ?? org,
    ...(seo?.keyword ? { keywords: [seo.keyword, ...(seo.keywords ?? [])].join(", ") } : {}),
    about: {
      "@type": "Book", name: e.titulo, bookFormat: "https://schema.org/EBook", numberOfPages: paginas, isAccessibleForFree: true,
      inLanguage: "es-MX", author: org, offers: { "@type": "Offer", price: "0", priceCurrency: "MXN", availability: "https://schema.org/InStock", url },
    },
  };
  const lista = [article];
  if (faq.length) {
    lista.push({
      "@context": "https://schema.org", "@type": "FAQPage", "@id": `${url}#preguntas`, inLanguage: "es-MX",
      mainEntity: faq.map((f) => ({ "@type": "Question", name: textoFaq(f.p), acceptedAnswer: { "@type": "Answer", text: textoFaq(f.r) } })),
    });
  }
  lista.push({
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: migas.map((m, i) => ({ "@type": "ListItem", position: i + 1, name: m.nombre, item: `${sitio}${m.ruta}`.replace(/\/$/, "") || sitio })),
  });
  return lista;
}

/** ¿La FAQ del Schema dice lo mismo que la visible? (para reportar diferencias en la prueba). */
export function faqCoincide(seo) {
  const delSchema = (seo?.schema ?? []).find((n) => n["@type"] === "FAQPage")?.mainEntity ?? [];
  const a = delSchema.map((q) => normal(q.name));
  const b = (seo?.faq ?? []).map((f) => normal(textoFaq(f.p)));
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Fecha de cambio del contenido (para el sitemap): dateModified del Article del seo.md, o null. */
export function fechaContenido(seo) {
  const a = (seo?.schema ?? []).find((n) => n["@type"] === "Article");
  const f = String(a?.dateModified ?? a?.datePublished ?? "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : null;
}
