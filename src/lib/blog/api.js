// Blog · lectura del API público del blog automático desde el SERVIDOR de Next (docs/blog-automatico.md).
// Con caché de datos de 1 h (`next: { revalidate: 3600 }`). Si el backend no responde o falla, el blog sigue con los
// artículos fijos del código: nunca se rompe la página.
// BLOG_API_URL (opcional, solo servidor): dirección interna del backend para estas lecturas; si no, NEXT_PUBLIC_RUTA_BACKEND.
// Las imágenes van con NEXT_PUBLIC_RUTA_BACKEND (las pide el navegador).
import { ARTICULOS, AVISO_LEGAL, SITIO } from "./articulos";
import { AVISO_RECURSOS, CATEGORIA_RECURSOS } from "./guiasRecursos";
import { deApi, deEstatico, mezclar } from "./publico.mjs";

const REVALIDAR = 3600;
const ESPERA_MS = 4000;
const baseServidor = () => String(process.env.BLOG_API_URL || process.env.NEXT_PUBLIC_RUTA_BACKEND || "").replace(/\/$/, "");
const opcionesImagen = () => ({ backend: process.env.NEXT_PUBLIC_RUTA_BACKEND || "", sitio: SITIO });

async function pedir(ruta) {
  const base = baseServidor();
  if (!/^https?:\/\//.test(base)) return null;
  try {
    const r = await fetch(`${base}${ruta}`, { next: { revalidate: REVALIDAR, tags: ["blog"] }, signal: AbortSignal.timeout(ESPERA_MS), headers: { accept: "application/json" } });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

// Las guías de «Recursos RH» llevan su propio aviso (no hablan de la reforma de 2026).
export const FIJOS = ARTICULOS.map((a) => deEstatico({ ...a, aviso_legal: a.aviso_legal ?? (a.categoria === CATEGORIA_RECURSOS ? AVISO_RECURSOS : AVISO_LEGAL) }));
const SLUGS_FIJOS = new Set(FIJOS.map((a) => a.slug));

/** Publicados en la base (lista mínima). Sin backend: []. */
export async function articulosApi() {
  const j = await pedir("/checador/blog/publico?por_pagina=100");
  return (Array.isArray(j?.articulos) ? j.articulos : []).map((a) => deApi(a, opcionesImagen())).filter(Boolean);
}

/** Todos (fijos + publicados), del más nuevo al más viejo. */
export async function todosLosArticulos() {
  return mezclar(FIJOS, await articulosApi());
}

/** Un artículo por slug: el fijo, o el publicado en la base (completo). → modelo común | null */
export async function articuloPorSlug(slug) {
  const fijo = FIJOS.find((a) => a.slug === slug);
  if (fijo) return fijo;
  if (!/^[a-z0-9-]{3,160}$/.test(String(slug ?? "")) || SLUGS_FIJOS.has(slug)) return null;
  const j = await pedir(`/checador/blog/publico/${encodeURIComponent(slug)}`);
  return j?.articulo ? deApi(j.articulo, opcionesImagen()) : null;
}
