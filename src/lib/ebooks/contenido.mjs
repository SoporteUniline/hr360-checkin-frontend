// Contenido SEO de los ebooks (06/12/2026): lee src/content/recursos/<slug>.md al compilar (/recursos/<slug> es
// estática) y, con caché, en el sitemap y en los artículos del blog (tarjeta «Guía gratis relacionada»). Solo servidor:
// usa el disco. Si un archivo falta o no se lee, regresa null y la página usa lo del catálogo.
import fs from "node:fs";
import path from "node:path";
import { EBOOKS, ebookPorSlug } from "./catalogo.mjs";
import { parsearSeo } from "./seo.mjs";

export const CONTENIDO_RECURSOS = "src/content/recursos";
let cache = null;

function leer(raiz) {
  const mapa = new Map();
  for (const e of EBOOKS) {
    try {
      mapa.set(e.slug, parsearSeo(fs.readFileSync(path.join(raiz, CONTENIDO_RECURSOS, `${e.slug}.md`), "utf8")));
    } catch {
      mapa.set(e.slug, null);
    }
  }
  return mapa;
}

/** Map slug → datos de parsearSeo (o null si el archivo no está). */
export function cargarSeoEbooks({ raiz = process.cwd() } = {}) {
  if (raiz !== process.cwd()) return leer(raiz);
  if (!cache || process.env.NODE_ENV === "development") cache = leer(raiz);
  return cache;
}

export const seoDeEbook = (slug) => cargarSeoEbooks().get(slug) ?? null;

/** [{ e, seo }] de los 17 (para guías relacionadas y la tarjeta del blog). */
export const ebooksConSeo = () => EBOOKS.map((e) => ({ e, seo: seoDeEbook(e.slug) }));

export { ebookPorSlug };
