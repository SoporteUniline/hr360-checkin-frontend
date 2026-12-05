import Link from "next/link";
import { notFound } from "next/navigation";
import SitioEncabezado from "@/components/landing/home/SitioEncabezado";
import SitioPie from "@/components/landing/home/SitioPie";
import FormularioDescarga from "@/components/landing/recursos/FormularioDescarga";
import GeneradorIa from "@/components/landing/recursos/GeneradorIa";
import DocumentoVista from "@/components/landing/recursos/DocumentoVista";
import { SITIO } from "@/lib/blog/articulos";
import { IMAGEN_OG, jsonSeguro } from "@/lib/blog/publico.mjs";
import { PAGINAS, TIPOS, recursoPorSlug } from "@/lib/recursos/catalogo.mjs";
import { PLANTILLAS_WORD } from "@/lib/recursos/plantillas.mjs";
import "@/components/landing/home/landing-home.css";
import "@/components/landing/recursos/recursos.css";

// Página de una plantilla (Word o Excel) o de un generador «Hazlo con IA» (05/12/2026, docs/marketing-rh.md). Estática.
export const dynamicParams = false;
export function generateStaticParams() {
  return PAGINAS.map((r) => ({ slug: r.slug }));
}

const MIME = { docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
const tituloSeo = (r) => (r.tipo === "ia" ? `${r.titulo} con IA: borrador gratis en 1 minuto` : `Plantilla de ${r.titulo.toLowerCase()} gratis (${r.tipo === "excel" ? "Excel" : "Word"})`);

export async function generateMetadata({ params }) {
  const r = recursoPorSlug((await params).slug);
  if (!r || r.tipo === "guia") return {};
  const url = `${SITIO}${r.ruta}`;
  const img = r.vista ? { url: `${SITIO}${r.vista}`, width: 1200, height: 675, alt: `Vista previa: ${r.titulo}` } : { url: `${SITIO}${IMAGEN_OG.ruta}`, width: IMAGEN_OG.ancho, height: IMAGEN_OG.alto, alt: IMAGEN_OG.alt };
  return {
    title: tituloSeo(r),
    description: r.descripcion,
    ...(r.palabras_clave?.length ? { keywords: r.palabras_clave } : {}),
    alternates: { canonical: url },
    openGraph: { type: "website", url, title: tituloSeo(r), description: r.descripcion, siteName: "ADAMIA", locale: "es_MX", images: [img] },
    twitter: { card: "summary_large_image", title: tituloSeo(r), description: r.descripcion, images: [img.url] },
  };
}

function jsonLd(r) {
  const url = `${SITIO}${r.ruta}`;
  const migas = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Inicio", item: SITIO },
    { "@type": "ListItem", position: 2, name: "Blog", item: `${SITIO}/blog` },
    { "@type": "ListItem", position: 3, name: "Recursos RH", item: `${SITIO}/blog/recursos` },
    { "@type": "ListItem", position: 4, name: r.titulo, item: url },
  ] };
  const editor = { "@type": "Organization", name: "ADAMIA", url: SITIO };
  const principal = r.tipo === "ia"
    ? { "@context": "https://schema.org", "@type": "WebApplication", name: `Hazlo con IA: ${r.titulo}`, url, description: r.descripcion, applicationCategory: "BusinessApplication", operatingSystem: "Web", inLanguage: "es-MX", offers: { "@type": "Offer", price: "0", priceCurrency: "MXN" }, publisher: editor }
    : { "@context": "https://schema.org", "@type": "DigitalDocument", name: `Plantilla: ${r.titulo}`, url, description: r.descripcion, inLanguage: "es-MX", encodingFormat: MIME[r.formato], isAccessibleForFree: true, publisher: editor, ...(r.vista ? { image: `${SITIO}${r.vista}` } : {}), ...(r.palabras_clave?.length ? { keywords: r.palabras_clave.join(", ") } : {}) };
  return [principal, migas];
}

export default async function RecursoPage({ params }) {
  const r = recursoPorSlug((await params).slug);
  if (!r || r.tipo === "guia") notFound();
  const word = PLANTILLAS_WORD[r.slug];
  return (
    <div className="lh">
      <SitioEncabezado />
      <main className="blog">
        <div className="wrap rec-pag">
          <nav className="migas" aria-label="Ruta"><Link href="/">Inicio</Link> / <Link href="/blog">Blog</Link> / <Link href="/blog/recursos">Recursos RH</Link> / <span>{r.titulo}</span></nav>
          {r.tipo === "ia" ? (
            <>
              <header className="post-head">
                <span className="cat">{TIPOS[r.tipo].etiqueta}</span>
                <h1>{r.titulo} con IA</h1>
                <p className="post-desc">{r.descripcion} Gratis, en español de México y descargable en Word.</p>
              </header>
              <GeneradorIa tipo={r.slug === "ia-politica" ? "politica" : "descripcion_puesto"} plantilla={r.plantilla} />
            </>
          ) : (
            <div className="rec-cab">
              <div className="post-head">
                <span className="cat">{TIPOS[r.tipo].etiqueta}</span>
                <h1>Plantilla de {r.titulo.toLowerCase()}</h1>
                <p className="post-desc">{r.descripcion}</p>
                {r.incluye?.length ? (<><h2 className="rec-sub">Qué incluye</h2><ul className="rec-incluye">{r.incluye.map((x) => <li key={x}>{x}</li>)}</ul></>) : null}
                <FormularioDescarga recurso={r} />
              </div>
              <div className="rec-vista">
                {r.vista ? <img src={r.vista} alt={`Vista previa de la plantilla de Excel ${r.titulo}`} width={1200} height={675} fetchPriority="high" /> : word ? <DocumentoVista documento={word} limite={14} /> : null}
              </div>
            </div>
          )}
          {r.guia || r.generador || r.plantilla ? (
            <section className="post-sec" aria-labelledby="titulo-relacionados">
              <h2 id="titulo-relacionados">También te sirve</h2>
              <div className="rec-mini">
                {[r.guia, r.generador, r.tipo === "ia" ? r.plantilla : null].filter(Boolean).map(recursoPorSlug).filter(Boolean).map((x) => (
                  <Link key={x.slug} className="rec-mini-item" href={x.ruta}><span className="rec-tipo">{TIPOS[x.tipo].etiqueta}</span><b>{x.titulo}</b></Link>
                ))}
              </div>
            </section>
          ) : null}
          <p className="aviso">Plantillas y borradores informativos de ADAMIA. No sustituyen la asesoría de un abogado laboral: revísalos y adáptalos a tu empresa antes de usarlos.</p>
        </div>
        {jsonLd(r).map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonSeguro(d) }} />)}
      </main>
      <SitioPie />
    </div>
  );
}
