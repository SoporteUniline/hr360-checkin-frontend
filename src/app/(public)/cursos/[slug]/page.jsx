import Link from "next/link";
import { notFound } from "next/navigation";
import { SITIO } from "@/lib/blog/articulos";
import { jsonSeguro } from "@/lib/blog/publico.mjs";
import { CURSOS, cursoPorSlug } from "@/lib/cursos/catalogo.mjs";
import CursoInteractivo from "@/components/landing/cursos/CursoInteractivo";
import BloqueVenta from "@/components/landing/cursos/BloqueVenta";
import "@/components/landing/home/landing-home.css";
import "@/components/landing/recursos/recursos.css";
import "@/components/landing/cursos/cursos.css";

// Curso gratis en video (14/12/2026, pedido de Diego): https://adamia.com.mx/cursos/<slug>. Arriba el título, los
// capítulos y el registro; al registrarse se desbloquean los videos (src/components/landing/cursos/CursoInteractivo.jsx).
// Estática; el catálogo (videos, portadas, textos de venta) está en src/lib/cursos/catalogo.mjs.
export const dynamicParams = false;
export function generateStaticParams() {
  return CURSOS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const c = cursoPorSlug((await params).slug);
  if (!c) return {};
  const url = `${SITIO}${c.ruta}`;
  const img = { url: `${SITIO}${c.og}`, width: 1200, height: 630, alt: `Curso gratis de ADAMIA: ${c.titulo}`, type: "image/jpeg" };
  return {
    title: { absolute: `${c.titulo_seo} | ADAMIA` },
    description: c.descripcion,
    alternates: { canonical: url, languages: { "es-MX": url } },
    openGraph: { type: "website", url, title: `${c.eyebrow}: ${c.titulo}`, description: c.descripcion, siteName: "ADAMIA", locale: "es_MX", images: [img] },
    twitter: { card: "summary_large_image", title: `${c.eyebrow}: ${c.titulo}`, description: c.descripcion, images: [{ url: img.url, alt: img.alt }] },
  };
}

function jsonLdCurso(c) {
  const url = `${SITIO}${c.ruta}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Course",
      name: c.titulo,
      description: c.descripcion,
      url,
      inLanguage: "es-MX",
      isAccessibleForFree: true,
      image: `${SITIO}${c.og}`,
      provider: { "@type": "Organization", name: "ADAMIA", sameAs: SITIO },
      hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: "PT30M" },
      offers: { "@type": "Offer", price: 0, priceCurrency: "MXN", category: "Free" },
      syllabusSections: c.capitulos.map((cap) => ({ "@type": "Syllabus", name: `${cap.n}. ${cap.titulo}`, description: cap.resumen })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITIO}/` },
        { "@type": "ListItem", position: 2, name: "Cursos", item: `${SITIO}/cursos` },
        { "@type": "ListItem", position: 3, name: c.titulo, item: url },
      ],
    },
  ];
}

export default async function CursoPage({ params }) {
  const c = cursoPorSlug((await params).slug);
  if (!c) notFound();
  // Lo que viaja al componente del navegador (sin funciones).
  const curso = { slug: c.slug, og: c.og, capitulos: c.capitulos, venta: c.venta };
  return (
    <div className="lh">
      <div className="wrap cur" data-curso={c.slug}>
        <nav className="migas eb-migas" aria-label="Migas de pan">
          <ol>
            <li><Link href="/">Inicio</Link></li>
            <li><Link href="/cursos">Cursos</Link></li>
            <li><span aria-current="page">{c.titulo}</span></li>
          </ol>
        </nav>

        <CursoInteractivo curso={curso}>
          <span className="eyebrow">{c.eyebrow}</span>
          <h1>{c.titulo}</h1>
          <p className="cur-sub">{c.subtitulo}</p>
          <ol className="cur-indice" aria-label="Capítulos del curso">
            {c.capitulos.map((cap) => (
              <li key={cap.n}><span className="cur-num" aria-hidden="true">{cap.n}</span><span>{cap.titulo}</span></li>
            ))}
          </ol>
          <p className="eb-meta"><b>Gratis</b> · {c.capitulos.length} videos cortos · En tu celular o computadora</p>
        </CursoInteractivo>

        <section className="cur-final" aria-labelledby="cur-final-t">
          <h2 id="cur-final-t">¿Quieres que la Ley 2027 se cumpla sola?</h2>
          <BloqueVenta venta={c.venta} grande />
        </section>

        <footer className="cur-legal">
          <p><b>{c.leyenda}</b></p>
          <p>Fuentes:</p>
          <ul>{c.fuentes.map((f) => <li key={f}>{f}</li>)}</ul>
        </footer>
      </div>
      {jsonLdCurso(c).map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonSeguro(d) }} />)}
    </div>
  );
}
