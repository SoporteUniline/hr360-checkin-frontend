import Link from "next/link";
import SitioEncabezado from "@/components/landing/home/SitioEncabezado";
import SitioPie from "@/components/landing/home/SitioPie";
import ListaRecursos from "@/components/landing/recursos/ListaRecursos";
import GeneradorIa from "@/components/landing/recursos/GeneradorIa";
import { SITIO } from "@/lib/blog/articulos";
import { IMAGEN_OG, jsonSeguro } from "@/lib/blog/publico.mjs";
import { RECURSOS } from "@/lib/recursos/catalogo.mjs";
import "@/components/landing/home/landing-home.css";
import "@/components/landing/recursos/recursos.css";

// Recursos RH (05/12/2026, docs/marketing-rh.md): sección del blog con guías (artículos del blog), plantillas de Word y
// Excel y «Hazlo con IA». Página estática; los filtros y el buscador son del navegador.
const TITULO = "Recursos RH gratis: guías, plantillas de Word y Excel y Hazlo con IA";
const DESCRIPCION = "Plantillas gratis de perfil y descripción de puesto, política de empresa, reglamento interior, organigrama, matriz de competencias, DNC, indicadores de RH y más. Con guías paso a paso.";
const URL_PAGINA = `${SITIO}/blog/recursos`;

export const metadata = {
  title: TITULO,
  description: DESCRIPCION,
  keywords: ["recursos humanos plantillas gratis", "formatos de recursos humanos", "plantillas de rh en excel", "perfil de puesto", "reglamento interior de trabajo"],
  alternates: { canonical: URL_PAGINA },
  openGraph: { type: "website", url: URL_PAGINA, title: "Recursos RH de ADAMIA", description: DESCRIPCION, siteName: "ADAMIA", locale: "es_MX", images: [{ url: `${SITIO}${IMAGEN_OG.ruta}`, width: IMAGEN_OG.ancho, height: IMAGEN_OG.alto, alt: IMAGEN_OG.alt }] },
  twitter: { card: "summary_large_image", title: "Recursos RH de ADAMIA", description: DESCRIPCION, images: [`${SITIO}${IMAGEN_OG.ruta}`] },
};

const jsonLd = [
  {
    "@context": "https://schema.org", "@type": "CollectionPage", "@id": URL_PAGINA, url: URL_PAGINA, name: "Recursos RH", description: DESCRIPCION, inLanguage: "es-MX",
    isPartOf: { "@type": "Blog", "@id": `${SITIO}/blog` },
    mainEntity: { "@type": "ItemList", itemListElement: RECURSOS.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITIO}${r.ruta}`, name: r.titulo })) },
  },
  {
    "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: SITIO },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITIO}/blog` },
      { "@type": "ListItem", position: 3, name: "Recursos RH", item: URL_PAGINA },
    ],
  },
];

export default function RecursosPage() {
  return (
    <div className="lh">
      <SitioEncabezado />
      <main className="blog">
        <div className="wrap rec">
          <nav className="migas" aria-label="Ruta"><Link href="/">Inicio</Link> / <Link href="/blog">Blog</Link> / <span>Recursos RH</span></nav>
          <ListaRecursos recursos={RECURSOS} />
          <section id="generador" className="post-sec" aria-label="Hazlo con IA">
            <GeneradorIa tipo="politica" plantilla="plantilla-politica-de-empresa" />
          </section>
          <section className="post-cta">
            <div>
              <b>¿Ya tienes tus políticas? Que se cumplan solas.</b>
              <p>ADAMIA lleva asistencia, permisos, nómina y contratos en un solo lugar, listo para 2027.</p>
            </div>
            <div className="post-cta-botones">
              <Link className="btn btn-primary" href="/contacto">Agenda una demo</Link>
            </div>
          </section>
        </div>
        {jsonLd.map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonSeguro(d) }} />)}
      </main>
      <SitioPie />
    </div>
  );
}
