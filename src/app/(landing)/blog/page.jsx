import Link from "next/link";
import SitioEncabezado from "@/components/landing/home/SitioEncabezado";
import SitioPie from "@/components/landing/home/SitioPie";
import { SITIO } from "@/lib/blog/articulos";
import { todosLosArticulos } from "@/lib/blog/api";
import { IMAGEN_OG, fechaLarga, jsonLdBlog, jsonSeguro, paginar } from "@/lib/blog/publico.mjs";
import "@/components/landing/home/landing-home.css";

// Blog: los artículos fijos del código + los que publica el blog automático cada lunes (docs/blog-automatico.md).
// Los publicados se leen del API con caché de 1 h; si el backend no responde, se ven solo los fijos.
const TITULO = "Blog: ley laboral y Recursos Humanos en México";
const DESCRIPCION = "Guías claras sobre la Ley Federal del Trabajo y Recursos Humanos en México: aguinaldo, vacaciones, horas extra, registro de jornada 2027, PTU, NOM-035 y más.";

export async function generateMetadata({ searchParams }) {
  const pagina = Number.parseInt((await searchParams)?.pagina, 10) || 1;
  const url = pagina > 1 ? `${SITIO}/blog?pagina=${pagina}` : `${SITIO}/blog`;
  return {
    title: pagina > 1 ? `${TITULO} (página ${pagina})` : TITULO,
    description: DESCRIPCION,
    alternates: { canonical: url, types: { "application/rss+xml": [{ url: `${SITIO}/blog/rss.xml`, title: "Blog de ADAMIA" }] } },
    openGraph: { type: "website", url, title: "Blog de ADAMIA · Ley laboral y RH en México", description: DESCRIPCION, siteName: "ADAMIA", locale: "es_MX", images: [{ url: `${SITIO}${IMAGEN_OG.ruta}`, width: IMAGEN_OG.ancho, height: IMAGEN_OG.alto, alt: IMAGEN_OG.alt }] },
    twitter: { card: "summary_large_image", title: "Blog de ADAMIA", description: DESCRIPCION, images: [`${SITIO}${IMAGEN_OG.ruta}`] },
  };
}

function Tarjeta({ a, principal = false }) {
  return (
    <Link className={`post-card${principal ? " principal" : ""}${a.portada ? " con-imagen" : ""}`} href={`/blog/${a.slug}`} data-origen={a.origen}>
      {a.portada ? (
        <img className="post-card-img" src={a.portada.src} alt={a.portada.alt} width={a.portada.ancho} height={a.portada.alto} loading={principal ? "eager" : "lazy"} decoding="async" />
      ) : null}
      <span className="cat">{a.categoria}</span>
      <h2>{a.titulo}</h2>
      <p>{a.descripcion}</p>
      <small>{fechaLarga(a.publicado)}{a.lectura_min ? ` · ${a.lectura_min} min de lectura` : ""}</small>
      {principal ? <b className="leer">Leer la guía →</b> : null}
    </Link>
  );
}

export default async function BlogPage({ searchParams }) {
  const todos = await todosLosArticulos();
  const { articulos, pagina, paginas } = paginar(todos, (await searchParams)?.pagina);
  const [principal, ...resto] = articulos;
  return (
    <div className="lh">
      <SitioEncabezado />
      <main className="blog">
        <section className="blog-head">
          <div className="wrap">
            <span className="eyebrow">Blog · Ley laboral y RH</span>
            <h1>La ley laboral, explicada para quien la tiene que cumplir.</h1>
            <p>Aguinaldo, vacaciones, horas extra, registro de jornada, PTU, NOM-035 y más. Un artículo nuevo cada lunes, con fuentes oficiales y sin rodeos.</p>
            <a className="blog-rss" href="/blog/rss.xml">Suscríbete por RSS</a>
          </div>
        </section>
        <section className="wrap blog-lista" aria-label="Artículos">
          {principal ? <Tarjeta a={principal} principal={pagina === 1} /> : null}
          {resto.map((a) => <Tarjeta key={a.slug} a={a} />)}
        </section>
        {paginas > 1 ? (
          <nav className="wrap blog-paginas" aria-label="Páginas del blog">
            {Array.from({ length: paginas }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={n === 1 ? "/blog" : `/blog?pagina=${n}`} aria-current={n === pagina ? "page" : undefined}>{n}</Link>
            ))}
          </nav>
        ) : null}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonSeguro(jsonLdBlog(todos, { sitio: SITIO })) }} />
      </main>
      <SitioPie />
    </div>
  );
}
