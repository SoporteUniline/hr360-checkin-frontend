/* eslint-disable @next/next/no-img-element -- portadas webp estáticas con ancho y alto reales (no pasan por el optimizador) */
import Link from "next/link";
import { notFound } from "next/navigation";
import { preload } from "react-dom";
import { SITIO } from "@/lib/blog/articulos";
import { jsonSeguro } from "@/lib/blog/publico.mjs";
import { ogDeRecurso } from "@/lib/recursos/catalogo.mjs";
import { EBOOKS, ebookPorSlug, pesoTexto, rutaEbook, textoExtras } from "@/lib/ebooks/catalogo.mjs";
import { infoEbook } from "@/lib/ebooks/pdf.mjs";
import { ebooksConSeo, seoDeEbook } from "@/lib/ebooks/contenido.mjs";
import { jsonLdEbook, relacionadas } from "@/lib/ebooks/seo.mjs";
import { parsearEnLinea } from "@/lib/ayuda/markdown.mjs";
import Markdown from "@/components/ayuda/Markdown";
import FormularioEbook from "@/components/landing/recursos/FormularioEbook";
import "@/components/landing/home/landing-home.css";
import "@/components/landing/recursos/recursos.css";

// Página de un ebook (05/12/2026, docs/marketing-rh.md): https://adamia.com.mx/recursos/<slug> (con ?utm_source=…).
// (06/12/2026) Con SEO completo: arriba migas, un solo H1 (el del seo.md), portada, viñetas y formulario; abajo el
// artículo del seo.md (src/content/recursos/<slug>.md) pintado EN EL SERVIDOR con el Markdown seguro del Centro de ayuda
// (sin HTML crudo), la FAQ en <details> y 3 guías relacionadas. Estática: páginas y peso se leen del PDF al compilar.
// Si falta una sección del seo.md, se usa lo del catálogo (src/lib/ebooks/catalogo.mjs).
export const dynamicParams = false;
export function generateStaticParams() {
  return EBOOKS.map((e) => ({ slug: e.slug }));
}

const urlDe = (e) => `${SITIO}${rutaEbook(e)}`;

export async function generateMetadata({ params }) {
  const e = ebookPorSlug((await params).slug);
  if (!e) return {};
  const seo = seoDeEbook(e.slug);
  const url = urlDe(e);
  const titulo = seo?.title ?? e.titulo_seo;
  const descripcion = seo?.description ?? e.descripcion;
  const img = { url: `${SITIO}${ogDeRecurso(e.slug)}`, width: 1200, height: 630, alt: seo?.alts?.og ?? `Ebook gratis de ADAMIA: ${e.titulo}`, type: "image/jpeg" };
  return {
    // El Title del seo.md ya está pensado para el buscador: va tal cual, sin « | ADAMIA».
    title: { absolute: titulo },
    description: descripcion,
    ...(seo?.keyword ? { keywords: [seo.keyword, ...seo.keywords] } : {}),
    alternates: { canonical: url, languages: { "es-MX": url } },
    openGraph: { type: "article", url, title: titulo, description: descripcion, siteName: "ADAMIA", locale: "es_MX", images: [img] },
    twitter: { card: "summary_large_image", title: titulo, description: descripcion, images: [{ url: img.url, alt: img.alt }] },
  };
}

function Portada({ e, alt, className }) {
  return <img className={className} src={e.imagenes.portada} alt={alt} width={495} height={640} fetchPriority="high" decoding="async" />;
}

export default async function EbookPage({ params }) {
  const e = ebookPorSlug((await params).slug);
  if (!e) notFound();
  const seo = seoDeEbook(e.slug);
  const { paginas, peso_bytes } = infoEbook(e);
  const h1 = seo?.h1 ?? e.titulo;
  const altPortada = seo?.alts?.portada ?? `Portada del ebook ${e.titulo}`;
  const faq = seo?.faq ?? [];
  const bloques = seo?.articulo?.bloques ?? [];
  const otras = relacionadas(e, seo, ebooksConSeo(), 3);
  const migas = [{ nombre: "Inicio", ruta: "/" }, { nombre: "Recursos", ruta: "/blog/recursos" }, { nombre: e.titulo, ruta: rutaEbook(e) }];
  const jsonLd = jsonLdEbook({ e, seo, sitio: SITIO, paginas, migas, faq, imagen: `${SITIO}${e.archivos.og}` });
  const extras = textoExtras(e);
  // La portada es lo más grande arriba del pliegue: se pide primero (una sola URL para la versión móvil y la de escritorio).
  preload(e.imagenes.portada, { as: "image", fetchPriority: "high" });
  return (
    <div className="lh">
      <div className="wrap eb" data-ebook={e.slug}>
        <nav className="migas eb-migas" aria-label="Migas de pan">
          <ol>
            {migas.map((m, i) => (
              <li key={m.ruta}>
                {i < migas.length - 1 ? <Link href={m.ruta}>{m.nombre}</Link> : <span aria-current="page">{m.nombre}</span>}
              </li>
            ))}
          </ol>
        </nav>
        <div className="eb-grid">
          <div className="eb-info">
            <span className="eyebrow">Ebook gratis · PDF</span>
            <h1>{h1}</h1>
            <p className="eb-desc">{e.descripcion}</p>
            <div className="eb-portada-movil"><Portada e={e} alt={altPortada} /></div>
            <ul className="eb-bullets">{e.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
            <p className="eb-meta"><b>{paginas} páginas</b> · PDF de {pesoTexto(peso_bytes)}{extras ? ` · ${extras}` : ""}</p>
          </div>
          <div className="eb-lado" id="descarga">
            <Portada e={e} alt={altPortada} className="eb-portada" />
            <FormularioEbook ebook={{ slug: e.slug, titulo: e.titulo, archivos: e.archivos, extras: e.extras }} />
          </div>
        </div>
      </div>

      {bloques.length ? (
        <article className="wrap eb-articulo" aria-label={`Guía: ${e.titulo}`}>
          <div className="eb-lectura">
            <Markdown bloques={bloques} className="eb-md" />
            <p className="eb-cta-final"><a className="btn btn-primary" href="#descarga">Descarga gratis el ebook</a></p>
          </div>
        </article>
      ) : null}

      {faq.length ? (
        <section className="wrap eb-faq" aria-labelledby="eb-faq-titulo">
          <div className="eb-lectura">
            <h2 id="eb-faq-titulo">Preguntas frecuentes</h2>
            <div className="faq">
              {faq.map((f, i) => (
                <details key={i}>
                  <summary>{f.p}</summary>
                  <Markdown bloques={[{ t: "p", hijos: parsearEnLinea(f.r) }]} className="eb-md" />
                </details>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {otras.length ? (
        <section className="wrap eb-relacionadas" aria-labelledby="eb-rel-titulo">
          <h2 id="eb-rel-titulo">Guías relacionadas</h2>
          <ul className="eb-rel-lista">
            {otras.map((o) => (
              <li key={o.slug}>
                <Link className="eb-rel" href={rutaEbook(o)}>
                  <img src={o.imagenes.portada} alt="" width={495} height={640} loading="lazy" decoding="async" />
                  <span className="eb-rel-txt">
                    <span className="rec-tipo">Ebook gratis</span>
                    <b>{o.titulo}</b>
                    <span className="rec-accion">Ver la guía →</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {jsonLd.map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonSeguro(d) }} />)}
    </div>
  );
}
