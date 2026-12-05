import Link from "next/link";
import { notFound } from "next/navigation";
import { SITIO } from "@/lib/blog/articulos";
import { jsonSeguro } from "@/lib/blog/publico.mjs";
import { EBOOKS, ebookPorSlug, pesoTexto, rutaEbook } from "@/lib/ebooks/catalogo.mjs";
import { infoEbook } from "@/lib/ebooks/pdf.mjs";
import FormularioEbook from "@/components/landing/recursos/FormularioEbook";
import "@/components/landing/home/landing-home.css";
import "@/components/landing/recursos/recursos.css";

// Página corta de un ebook para anuncios (05/12/2026, docs/marketing-rh.md): https://adamia.com.mx/recursos/<slug>
// (con ?utm_source=…&utm_medium=…&utm_campaign=…). Estática: páginas y peso se leen del PDF al compilar.
export const dynamicParams = false;
export function generateStaticParams() {
  return EBOOKS.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }) {
  const e = ebookPorSlug((await params).slug);
  if (!e) return {};
  const url = `${SITIO}${rutaEbook(e)}`;
  const img = { url: `${SITIO}${e.archivos.og}`, width: 1200, height: 630, alt: `Ebook gratis de ADAMIA: ${e.titulo}` };
  return {
    title: e.titulo_seo,
    description: e.descripcion,
    alternates: { canonical: url },
    openGraph: { type: "book", url, title: `${e.titulo} · Ebook gratis de ADAMIA`, description: e.descripcion, siteName: "ADAMIA", locale: "es_MX", images: [img] },
    twitter: { card: "summary_large_image", title: `${e.titulo} · Ebook gratis`, description: e.descripcion, images: [img.url] },
  };
}

export default async function EbookPage({ params }) {
  const e = ebookPorSlug((await params).slug);
  if (!e) notFound();
  const { paginas, peso_bytes } = infoEbook(e);
  const url = `${SITIO}${rutaEbook(e)}`;
  const jsonLd = [
    {
      "@context": "https://schema.org", "@type": "Book", "@id": url, name: e.titulo, url, description: e.descripcion, inLanguage: "es-MX",
      bookFormat: "https://schema.org/EBook", numberOfPages: paginas, isAccessibleForFree: true, image: `${SITIO}${e.archivos.portada}`,
      datePublished: e.publicado, author: { "@type": "Organization", name: "ADAMIA", url: SITIO }, publisher: { "@type": "Organization", name: "ADAMIA", url: SITIO },
      offers: { "@type": "Offer", price: "0", priceCurrency: "MXN", availability: "https://schema.org/InStock", url },
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITIO },
        { "@type": "ListItem", position: 2, name: "Recursos RH", item: `${SITIO}/blog/recursos` },
        { "@type": "ListItem", position: 3, name: e.titulo, item: url },
      ],
    },
  ];
  return (
    <div className="lh">
      <div className="wrap eb" data-ebook={e.slug}>
        <nav className="migas" aria-label="Ruta"><Link href="/">Inicio</Link> / <Link href="/blog/recursos">Recursos RH</Link> / <span>Ebooks</span></nav>
        <div className="eb-grid">
          <div className="eb-info">
            <span className="eyebrow">Ebook gratis · PDF</span>
            <h1>{e.titulo}</h1>
            <p className="eb-desc">{e.descripcion}</p>
            <div className="eb-portada-movil"><img src={e.archivos.portada} alt={`Portada del ebook ${e.titulo}`} width={495} height={640} fetchPriority="high" /></div>
            <ul className="eb-bullets">{e.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
            <p className="eb-meta"><b>{paginas} páginas</b> · PDF de {pesoTexto(peso_bytes)}{e.excel ? ` · incluye ${e.excel.texto}` : ""}</p>
          </div>
          <div className="eb-lado">
            <img className="eb-portada" src={e.archivos.portada} alt={`Portada del ebook ${e.titulo}`} width={495} height={640} />
            <FormularioEbook ebook={{ slug: e.slug, titulo: e.titulo, archivos: e.archivos, excel: e.excel ?? null }} />
          </div>
        </div>
      </div>
      {jsonLd.map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonSeguro(d) }} />)}
    </div>
  );
}
