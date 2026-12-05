// Blog: piezas puras (sin red ni React) para mezclar los artículos fijos del código con los publicados por el blog
// automático (backend: docs/blog-automatico.md), y para el SEO: datos estructurados (BlogPosting, FAQPage, BreadcrumbList,
// Organization, WebSite), RSS y mapa del sitio. Pruebas: scripts/test-blog.mjs.
//
// Modelo común de un artículo (lo usan la lista, la página del artículo, el RSS y el sitemap):
//   { origen: "fijo" | "ia", slug, titulo, titulo_seo, descripcion, extracto, categoria, palabras_clave, publicado,
//     actualizado, lectura_min, destacado, resumen, secciones: [{ id, h2, bloques, fuentes }], adamia, faq, fuentes:
//     [{ n, url, nombre, fecha, oficial }], aviso_legal, portada: { src, alt, ancho, alto } | null, cuerpo }
export const IMAGEN_OG = Object.freeze({ ruta: "/og/adamia-og.png", ancho: 1200, alto: 630, alt: "ADAMIA, software de Recursos Humanos en México" });
export const POR_PAGINA = 12;
export const AVISO_LEGAL_IA = "Este artículo es informativo y no sustituye la asesoría de un abogado laboral o contador. Revisa siempre el texto vigente de la ley en la fuente oficial.";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** «2026-11-21» o «2026-11-30T09:00:00-06:00» → «30 de noviembre de 2026». */
export function fechaLarga(f) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(f ?? ""));
  return m ? `${Number(m[3])} de ${MESES[Number(m[2]) - 1]} de ${m[1]}` : "";
}
/** Fecha ISO completa para metadatos (las fijas son solo día: mediodía de la CDMX). */
export const fechaIso = (f) => {
  const s = String(f ?? "");
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T12:00:00-06:00`;
  return /^\d{4}-\d{2}-\d{2}T/.test(s) ? s : null;
};
const dia = (f) => String(f ?? "").slice(0, 10);

/** Ancla en español sin acentos: «¿Qué dice la ley?» → «que-dice-la-ley». */
export const ancla = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ñ/g, "n").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "seccion";

/** ¿Fuente oficial? Por el dominio (*.gob.mx), igual que el backend. */
export function esOficial(url) {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return h === "gob.mx" || h.endsWith(".gob.mx") || h === "infonavit.org.mx" || h.endsWith(".infonavit.org.mx");
  } catch {
    return false;
  }
}

/** Ruta del backend («/checador/…») → URL absoluta. Si la base es relativa (demo), se cuelga del sitio. */
export function urlBackend(ruta, { backend = "", sitio = "" } = {}) {
  if (!ruta) return null;
  if (/^https:\/\//.test(ruta)) return ruta;
  const b = String(backend || "").replace(/\/$/, "");
  const abs = /^https?:\/\//.test(b) ? b : `${String(sitio).replace(/\/$/, "")}${b}`;
  return `${abs}${ruta.startsWith("/") ? "" : "/"}${ruta}`;
}

/** Artículo fijo (src/lib/blog/articulos.js) → modelo común. */
export function deEstatico(a) {
  const usados = new Set();
  const id = (t) => { let k = ancla(t); for (let i = 2; usados.has(k); i++) k = `${ancla(t)}-${i}`; usados.add(k); return k; };
  return {
    origen: "fijo", slug: a.slug, titulo: a.titulo, titulo_seo: a.titulo, descripcion: a.descripcion, extracto: a.descripcion, categoria: a.categoria,
    palabras_clave: a.palabras_clave ?? [], publicado: a.fecha, actualizado: a.actualizado ?? a.fecha, lectura_min: Number.parseInt(a.lectura, 10) || null,
    destacado: Boolean(a.destacado), resumen: a.resumen ?? [],
    secciones: (a.secciones ?? []).map((s) => ({
      id: id(s.titulo), h2: s.titulo, fuentes: [],
      bloques: [...(s.parrafos ?? []).map((t) => ({ tipo: "p", texto: t })), ...(s.lista ? [{ tipo: "lista", items: s.lista }] : []), ...(s.cierre ? [{ tipo: "p", texto: s.cierre }] : [])],
    })),
    adamia: null,
    // (05/12/2026) Guías de «Recursos RH»: plantillas y generadores relacionados, y pasos para el dato HowTo.
    recursos: a.recursos ?? [], pasos: a.pasos ?? [],
    faq: a.faq ?? [],
    fuentes: (a.fuentes ?? []).map((f, i) => ({ n: i + 1, url: f.url, nombre: f.titulo, fecha: null, oficial: esOficial(f.url) })),
    aviso_legal: a.aviso_legal ?? null, portada: null, cuerpo: null,
  };
}

const imagen = (i, opciones) => (i?.ruta ? { src: urlBackend(i.ruta, opciones), alt: String(i.alt || ""), ancho: Number(i.ancho) || 1200, alto: Number(i.alto) || 630 } : null);

/** Artículo del API público (lista mínima o completo) → modelo común. Ignora lo que no tenga slug y título. */
export function deApi(a, opciones = {}) {
  if (!a || !/^[a-z0-9-]{3,160}$/.test(String(a.slug ?? "")) || !a.titulo) return null;
  const imgs = Array.isArray(a.imagenes) ? a.imagenes : a.portada ? [{ ...a.portada, tipo: "portada" }] : [];
  const secciones = (a.contenido?.secciones ?? []).map((s, i) => ({ id: s.id ? `${ancla(s.h2)}` : `seccion-${i + 1}`, h2: s.h2, bloques: s.bloques ?? [], fuentes: s.fuentes ?? [] }));
  const vistos = new Set();
  for (const s of secciones) { let k = s.id; for (let i = 2; vistos.has(k); i++) k = `${s.id}-${i}`; s.id = k; vistos.add(k); }
  return {
    origen: "ia", slug: a.slug, titulo: a.titulo, titulo_seo: a.titulo_seo || a.titulo, descripcion: a.descripcion || a.extracto || "", extracto: a.extracto || a.descripcion || "",
    categoria: a.categoria || "Ley laboral", palabras_clave: a.palabras_clave ?? [], publicado: a.publicado_en, actualizado: a.actualizado_en || a.publicado_en,
    lectura_min: Number(a.lectura_min) || null, destacado: false, resumen: a.contenido?.resumen ?? [], secciones,
    adamia: a.contenido?.adamia?.texto ? { texto: a.contenido.adamia.texto, enlaces: (a.contenido.adamia.enlaces ?? []).filter((e) => /^\/[a-z0-9/-]*$/.test(e?.ruta ?? "")) } : null,
    faq: a.faq ?? [], fuentes: (a.fuentes ?? []).filter((f) => /^https:\/\//.test(f?.url ?? "")).map((f, i) => ({ n: f.n ?? i + 1, url: f.url, nombre: f.nombre || new URL(f.url).hostname, fecha: f.fecha ?? null, oficial: Boolean(f.oficial) })),
    aviso_legal: a.aviso_legal || AVISO_LEGAL_IA,
    portada: imagen(imgs.find((i) => i.tipo === "portada"), opciones), cuerpo: imagen(imgs.find((i) => i.tipo === "cuerpo"), opciones),
  };
}

/** Fijos + publicados: sin repetir slug (gana el fijo), del más nuevo al más viejo; en empate, el destacado primero. */
export function mezclar(fijos = [], db = []) {
  const vistos = new Set();
  const lista = [];
  for (const a of [...fijos, ...db]) {
    if (!a?.slug || vistos.has(a.slug)) continue;
    vistos.add(a.slug);
    lista.push(a);
  }
  return lista.sort((x, y) => dia(y.publicado).localeCompare(dia(x.publicado)) || (y.destacado ? 1 : 0) - (x.destacado ? 1 : 0) || String(y.publicado).localeCompare(String(x.publicado)));
}

/** Página de la lista (1 = la primera). → { articulos, pagina, paginas } */
export function paginar(lista, pagina = 1, porPagina = POR_PAGINA) {
  const paginas = Math.max(1, Math.ceil(lista.length / porPagina));
  const p = Math.min(paginas, Math.max(1, Number.parseInt(pagina, 10) || 1));
  return { articulos: lista.slice((p - 1) * porPagina, p * porPagina), pagina: p, paginas };
}

/** Relacionados: misma categoría primero, luego los más nuevos. */
export function relacionados(a, lista, n = 3) {
  const otros = lista.filter((x) => x.slug !== a.slug);
  return [...otros.filter((x) => x.categoria === a.categoria), ...otros.filter((x) => x.categoria !== a.categoria)].slice(0, n);
}

/** Índice del artículo (tabla de contenido). */
export const indice = (a) => [
  ...a.secciones.map((s) => ({ id: s.id, texto: s.h2 })),
  ...(a.adamia ? [{ id: "como-te-ayuda-adamia", texto: "Cómo te ayuda ADAMIA" }] : []),
  ...(a.faq.length ? [{ id: "preguntas-frecuentes", texto: "Preguntas frecuentes" }] : []),
  ...(a.fuentes.length ? [{ id: "fuentes", texto: "Fuentes" }] : []),
];

/**
 * Texto con formato mínimo → partes: **negritas** y [texto](/ruta) (solo rutas internas; lo demás queda como texto).
 * → [{ t: "texto" | "negritas" | "enlace", v, href? }]
 */
export function partesTexto(texto) {
  const s = String(texto ?? "");
  const partes = [];
  const re = /\*\*([^*]{1,300})\*\*|\[([^\]]{1,120})\]\(([^)\s]{1,200})\)/g;
  let i = 0;
  for (let m; (m = re.exec(s));) {
    if (m.index > i) partes.push({ t: "texto", v: s.slice(i, m.index) });
    if (m[1] !== undefined) partes.push({ t: "negritas", v: m[1] });
    else if (/^\/(?!\/)[a-z0-9/#?=&-]*$/i.test(m[3])) partes.push({ t: "enlace", v: m[2], href: m[3] });
    else partes.push({ t: "texto", v: m[2] });
    i = m.index + m[0].length;
  }
  if (i < s.length) partes.push({ t: "texto", v: s.slice(i) });
  return partes;
}
export const textoPlano = (t) => partesTexto(t).map((p) => p.v).join("");

/** Palabras del artículo (para el tiempo de lectura de los fijos o como dato de JSON-LD). */
export function contarPalabras(a) {
  const textos = [...a.resumen, ...a.secciones.flatMap((s) => [s.h2, ...s.bloques.flatMap((b) => [b.texto, b.titulo, ...(b.items ?? [])])]), ...a.faq.flatMap((f) => [f.p, f.r])];
  return textos.filter(Boolean).map(textoPlano).join(" ").split(/\s+/).filter(Boolean).length;
}

/** JSON seguro dentro de <script type="application/ld+json"> (sin «</script>» ni «<!--»). */
export const jsonSeguro = (dato) => JSON.stringify(dato).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");

const ORGANIZACION = (sitio) => ({ "@type": "Organization", "@id": `${sitio}/#organizacion`, name: "ADAMIA", url: sitio, logo: { "@type": "ImageObject", url: `${sitio}/landing/adamia-a.png` } });

/** Datos estructurados del artículo: BlogPosting, FAQPage (si hay preguntas) y BreadcrumbList. */
export function jsonLdArticulo(a, { sitio }) {
  const url = `${sitio}/blog/${a.slug}`;
  const img = a.portada?.src || `${sitio}${IMAGEN_OG.ruta}`;
  const lista = [
    {
      "@context": "https://schema.org", "@type": "BlogPosting", headline: a.titulo.slice(0, 110), description: a.descripcion, inLanguage: "es-MX",
      datePublished: fechaIso(a.publicado), dateModified: fechaIso(a.actualizado) || fechaIso(a.publicado), mainEntityOfPage: { "@type": "WebPage", "@id": url }, url,
      image: { "@type": "ImageObject", url: img, width: a.portada?.ancho ?? IMAGEN_OG.ancho, height: a.portada?.alto ?? IMAGEN_OG.alto },
      articleSection: a.categoria, ...(a.palabras_clave.length ? { keywords: a.palabras_clave.join(", ") } : {}), wordCount: contarPalabras(a),
      author: ORGANIZACION(sitio), publisher: ORGANIZACION(sitio),
      ...(a.fuentes.length ? { citation: a.fuentes.map((f) => ({ "@type": "CreativeWork", name: f.nombre, url: f.url })) } : {}),
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: sitio },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${sitio}/blog` },
        // (05/12/2026) Las guías de «Recursos RH» cuelgan de /blog/recursos.
        ...(a.categoria === "Recursos RH" ? [{ "@type": "ListItem", position: 3, name: "Recursos RH", item: `${sitio}/blog/recursos` }] : []),
        { "@type": "ListItem", position: a.categoria === "Recursos RH" ? 4 : 3, name: a.titulo, item: url },
      ],
    },
  ];
  // HowTo: guías con pasos (Recursos RH).
  if (a.pasos?.length) {
    lista.push({
      "@context": "https://schema.org", "@type": "HowTo", name: a.titulo.slice(0, 110), description: a.descripcion, inLanguage: "es-MX",
      step: a.pasos.map((p, i) => ({ "@type": "HowToStep", position: i + 1, name: textoPlano(p), text: textoPlano(p) })),
    });
  }
  if (a.faq.length) lista.splice(1, 0, { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: a.faq.map((f) => ({ "@type": "Question", name: textoPlano(f.p), acceptedAnswer: { "@type": "Answer", text: textoPlano(f.r) } })) });
  return lista;
}

/** Datos estructurados de la lista del blog (Blog con sus entradas). */
export function jsonLdBlog(lista, { sitio }) {
  return {
    "@context": "https://schema.org", "@type": "Blog", "@id": `${sitio}/blog`, name: "Blog de ADAMIA", url: `${sitio}/blog`, inLanguage: "es-MX", publisher: ORGANIZACION(sitio),
    blogPost: lista.slice(0, 20).map((a) => ({ "@type": "BlogPosting", headline: a.titulo, url: `${sitio}/blog/${a.slug}`, datePublished: fechaIso(a.publicado), dateModified: fechaIso(a.actualizado) || fechaIso(a.publicado) })),
  };
}

/** Organization + WebSite (inicio). */
export function jsonLdSitio({ sitio }) {
  return [
    { "@context": "https://schema.org", ...ORGANIZACION(sitio), description: "Software de Recursos Humanos para empresas en México: asistencia con rostro y GPS, nómina, vacaciones, expediente y clima laboral.", areaServed: "MX", sameAs: [] },
    { "@context": "https://schema.org", "@type": "WebSite", "@id": `${sitio}/#sitio`, name: "ADAMIA", url: sitio, inLanguage: "es-MX", publisher: { "@id": `${sitio}/#organizacion` } },
  ];
}

const xml = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const rfc822 = (f) => { const iso = fechaIso(f); return iso ? new Date(iso).toUTCString() : null; };

/** RSS 2.0 del blog (los 30 más nuevos). */
export function rss(lista, { sitio }) {
  const items = lista.slice(0, 30).map((a) => {
    const url = `${sitio}/blog/${a.slug}`;
    return [
      "    <item>",
      `      <title>${xml(a.titulo)}</title>`,
      `      <link>${xml(url)}</link>`,
      `      <guid isPermaLink="true">${xml(url)}</guid>`,
      `      <description>${xml(a.descripcion)}</description>`,
      `      <category>${xml(a.categoria)}</category>`,
      ...(rfc822(a.publicado) ? [`      <pubDate>${rfc822(a.publicado)}</pubDate>`] : []),
      ...(a.portada?.src ? [`      <enclosure url="${xml(a.portada.src)}" type="image/webp" length="0"/>`] : []),
      "    </item>",
    ].join("\n");
  });
  const ultima = lista.map((a) => rfc822(a.actualizado || a.publicado)).filter(Boolean).sort((x, y) => new Date(y) - new Date(x))[0];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>Blog de ADAMIA</title>",
    `    <link>${xml(`${sitio}/blog`)}</link>`,
    "    <description>La ley laboral y los temas de Recursos Humanos en México, explicados para quien los tiene que cumplir.</description>",
    "    <language>es-MX</language>",
    `    <atom:link href="${xml(`${sitio}/blog/rss.xml`)}" rel="self" type="application/rss+xml"/>`,
    ...(ultima ? [`    <lastBuildDate>${ultima}</lastBuildDate>`] : []),
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

/** Entradas del mapa del sitio para los artículos. */
export const entradasSitemap = (lista, { sitio }) => lista.map((a) => ({ url: `${sitio}/blog/${a.slug}`, lastModified: dia(a.actualizado || a.publicado), changeFrequency: "monthly", priority: 0.8 }));

/** Enlaces para compartir. */
export const enlacesCompartir = (url, titulo) => ({
  whatsapp: `https://wa.me/?text=${encodeURIComponent(`${titulo} ${url}`)}`,
  linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
});
