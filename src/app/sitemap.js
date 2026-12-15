import { connection } from "next/server";
import { SITIO } from "@/lib/blog/articulos";
import { todosLosArticulos } from "@/lib/blog/api";
import { entradasSitemap } from "@/lib/blog/publico.mjs";
import { cargarAyuda } from "@/lib/ayuda/contenido.mjs";
import { PAGINAS } from "@/lib/recursos/catalogo.mjs";
import { EBOOKS } from "@/lib/ebooks/catalogo.mjs";
import { seoDeEbook } from "@/lib/ebooks/contenido.mjs";
import { fechaContenido } from "@/lib/ebooks/seo.mjs";
import { CURSOS } from "@/lib/cursos/catalogo.mjs";

// Mapa del sitio para buscadores: páginas públicas, artículos del blog (los fijos y los que publica el blog automático,
// con su fecha de cambio; docs/blog-automatico.md) y el Centro de ayuda (/ayuda, temas, guías y rutas).
// Se arma al pedirse; la lista del blog viene del API con caché de 1 h (si no responde, solo los fijos).
export default async function sitemap() {
  await connection();
  const ayuda = cargarAyuda();
  const articulos = await todosLosArticulos();
  const publicas = ["", "/blog", "/contacto", "/precios", "/cotiza", "/contratar-plan", "/funcionalidades", "/quienes-somos", "/calculadora-aguinaldos", "/bolsa-de-trabajo", "/aviso-privacidad", "/terminos-condiciones", "/aviso-empleados", "/funcionalidades/reloj-checador", "/funcionalidades/colaboradores", "/funcionalidades/contratos", "/funcionalidades/notificaciones-reglas", "/funcionalidades/dashboard-empleados", "/funcionalidades/monitor-en-vivo", "/funcionalidades/horas-extra", "/funcionalidades/vacaciones", "/funcionalidades/permisos", "/funcionalidades/nomina", "/funcionalidades/firma-en-linea", "/funcionalidades/expediente-360", "/funcionalidades/reclutador-ia", "/funcionalidades/clima-laboral", "/funcionalidades/evaluacion-desempeno", "/funcionalidades/adamia-ai", "/desarrolladores"];
  const ultimoBlog = articulos.map((a) => String(a.actualizado || a.publicado).slice(0, 10)).sort().at(-1);
  return [
    ...publicas.map((p) => ({ url: `${SITIO}${p}`, ...(p === "/blog" && ultimoBlog ? { lastModified: ultimoBlog } : {}), changeFrequency: p === "/blog" ? "weekly" : "monthly", priority: p === "" ? 1 : p === "/blog" ? 0.9 : 0.6 })),
    ...entradasSitemap(articulos, { sitio: SITIO }),
    // (05/12/2026, docs/marketing-rh.md) Recursos RH: la lista, cada plantilla y cada «Hazlo con IA» (las guías ya van arriba).
    { url: `${SITIO}/blog/recursos`, lastModified: "2026-12-05", changeFrequency: "weekly", priority: 0.9 },
    ...PAGINAS.map((r) => ({ url: `${SITIO}${r.ruta}`, lastModified: "2026-12-05", changeFrequency: "monthly", priority: 0.7 })),
    // (06/12/2026) Los 17 ebooks: lastmod = fecha del contenido (dateModified del Article de su seo.md) o la de publicación.
    ...EBOOKS.map((e) => ({ url: `${SITIO}/recursos/${e.slug}`, lastModified: [fechaContenido(seoDeEbook(e.slug)), e.publicado].filter(Boolean).sort().at(-1), changeFrequency: "monthly", priority: 0.8 })),
    // (14/12/2026) Cursos gratis en video: la lista y cada curso.
    { url: `${SITIO}/cursos`, lastModified: CURSOS.map((c) => c.publicado).sort().at(-1), changeFrequency: "monthly", priority: 0.7 },
    ...CURSOS.map((c) => ({ url: `${SITIO}${c.ruta}`, lastModified: c.publicado, changeFrequency: "monthly", priority: 0.8 })),
    { url: `${SITIO}/ayuda`, changeFrequency: "weekly", priority: 0.8 },
    ...ayuda.modulos.map((m) => ({ url: `${SITIO}${m.url}`, changeFrequency: "weekly", priority: 0.6 })),
    ...ayuda.guias.map((g) => ({ url: `${SITIO}${g.url}`, lastModified: g.actualizado, changeFrequency: "monthly", priority: 0.7 })),
    ...ayuda.rutas.map((r) => ({ url: `${SITIO}${r.url}`, changeFrequency: "monthly", priority: 0.5 })),
  ];
}
