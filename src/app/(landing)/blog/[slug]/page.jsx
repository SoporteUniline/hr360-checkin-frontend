import Link from "next/link";
import { notFound } from "next/navigation";
import SitioEncabezado from "@/components/landing/home/SitioEncabezado";
import SitioPie from "@/components/landing/home/SitioPie";
import Compartir from "@/components/landing/blog/Compartir";
import { SITIO } from "@/lib/blog/articulos";
import { FIJOS, articuloPorSlug, todosLosArticulos } from "@/lib/blog/api";
import { IMAGEN_OG, fechaIso, fechaLarga, indice, jsonLdArticulo, jsonSeguro, partesTexto, relacionados } from "@/lib/blog/publico.mjs";
import { TIPOS, accionDe, recursoPorSlug } from "@/lib/recursos/catalogo.mjs";
import { rutaEbook } from "@/lib/ebooks/catalogo.mjs";
import { ebooksConSeo } from "@/lib/ebooks/contenido.mjs";
import { ebookParaArticulo } from "@/lib/ebooks/seo.mjs";
import "@/components/landing/home/landing-home.css";
import "@/components/landing/recursos/recursos.css";

// Artículo del blog: los fijos se generan al compilar; los del blog automático (docs/blog-automatico.md) se arman al
// pedirse (dynamicParams) y se guardan 1 h. Si el backend no responde, un slug que no es fijo da 404.
export const revalidate = 3600;
export const dynamicParams = true;

export function generateStaticParams() {
  return FIJOS.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const a = await articuloPorSlug(slug);
  if (!a) return {};
  const url = `${SITIO}/blog/${a.slug}`;
  const img = a.portada ? { url: a.portada.src, width: a.portada.ancho, height: a.portada.alto, alt: a.portada.alt } : { url: `${SITIO}${IMAGEN_OG.ruta}`, width: IMAGEN_OG.ancho, height: IMAGEN_OG.alto, alt: IMAGEN_OG.alt };
  return {
    title: a.titulo_seo || a.titulo,
    description: a.descripcion,
    ...(a.palabras_clave.length ? { keywords: a.palabras_clave } : {}),
    alternates: { canonical: url, types: { "application/rss+xml": [{ url: `${SITIO}/blog/rss.xml`, title: "Blog de ADAMIA" }] } },
    openGraph: {
      type: "article", url, title: a.titulo, description: a.descripcion, siteName: "ADAMIA", locale: "es_MX", images: [img],
      publishedTime: fechaIso(a.publicado), modifiedTime: fechaIso(a.actualizado) || fechaIso(a.publicado), section: a.categoria, authors: ["ADAMIA"],
      ...(a.palabras_clave.length ? { tags: a.palabras_clave } : {}),
    },
    twitter: { card: "summary_large_image", title: a.titulo, description: a.descripcion, images: [img.url] },
  };
}

function Texto({ t }) {
  return partesTexto(t).map((p, i) => (p.t === "negritas" ? <strong key={i}>{p.v}</strong> : p.t === "enlace" ? <Link key={i} href={p.href}>{p.v}</Link> : <span key={i}>{p.v}</span>));
}

function Bloque({ b }) {
  if (b.tipo === "h3") return <h3>{b.texto}</h3>;
  if (b.tipo === "lista") return <ul>{b.items.map((x, i) => <li key={i}><Texto t={x} /></li>)}</ul>;
  if (b.tipo === "pasos") return <ol>{b.items.map((x, i) => <li key={i}><Texto t={x} /></li>)}</ol>;
  if (b.tipo === "nota") return <aside className="post-nota"><Texto t={b.texto} /></aside>;
  if (b.tipo === "ejemplo") return <div className="post-ejemplo"><b>{b.titulo || "Ejemplo"}</b><p><Texto t={b.texto} /></p></div>;
  return <p><Texto t={b.texto} /></p>;
}

export default async function ArticuloPage({ params }) {
  const { slug } = await params;
  const a = await articuloPorSlug(slug);
  if (!a) notFound();
  const url = `${SITIO}/blog/${a.slug}`;
  const otros = relacionados(a, await todosLosArticulos(), 3);
  const toc = indice(a);
  // (06/12/2026) «Guía gratis relacionada»: el ebook cuyo tema coincide (palabras clave de su seo.md) con el artículo.
  // Se decide aquí, al pintar; el backend del blog no cambia.
  const guia = ebookParaArticulo(a, ebooksConSeo());
  const cambio = a.actualizado && String(a.actualizado).slice(0, 10) !== String(a.publicado).slice(0, 10);
  return (
    <div className="lh">
      <SitioEncabezado />
      <main className="blog">
        <article className="wrap post" data-origen={a.origen}>
          <nav className="migas" aria-label="Ruta"><Link href="/">Inicio</Link> / <Link href="/blog">Blog</Link> / {a.categoria === "Recursos RH" ? <Link href="/blog/recursos">Recursos RH</Link> : <span>{a.categoria}</span>}</nav>
          <header className="post-head">
            <span className="cat">{a.categoria}</span>
            <h1>{a.titulo}</h1>
            <p className="post-desc">{a.descripcion}</p>
            <small>
              {a.origen === "fijo" ? "Actualizado el " : "Publicado el "}
              <time dateTime={fechaIso(a.publicado)}>{fechaLarga(a.publicado)}</time>
              {cambio ? <> · Actualizado el <time dateTime={fechaIso(a.actualizado)}>{fechaLarga(a.actualizado)}</time></> : null}
              {a.lectura_min ? ` · ${a.lectura_min} min de lectura` : ""}
            </small>
            <Compartir url={url} titulo={a.titulo} />
          </header>
          {a.portada ? (
            <figure className="post-portada">
              <img src={a.portada.src} alt={a.portada.alt} width={a.portada.ancho} height={a.portada.alto} fetchPriority="high" decoding="async" />
            </figure>
          ) : null}
          {a.resumen.length ? (
            <aside className="resumen" aria-label="En 30 segundos">
              <b>En 30 segundos</b>
              <ul>{a.resumen.map((r, i) => <li key={i}><Texto t={r} /></li>)}</ul>
            </aside>
          ) : null}
          {toc.length > 2 ? (
            <nav className="post-indice" aria-label="En este artículo">
              <b>En este artículo</b>
              <ol>{toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.texto}</a></li>)}</ol>
            </nav>
          ) : null}
          {a.secciones.map((s, i) => (
            <section key={s.id} id={s.id} className="post-sec">
              <h2>{s.h2}</h2>
              {s.bloques.map((b, k) => <Bloque key={k} b={b} />)}
              {s.fuentes.length ? <p className="post-cita">Fuente: {s.fuentes.map((n) => a.fuentes.find((f) => f.n === n)).filter(Boolean).map((f, k) => <span key={f.n}>{k ? ", " : ""}<a href={`#fuente-${f.n}`}>{f.nombre}</a></span>)}</p> : null}
              {i === 1 && a.cuerpo ? (
                <figure className="post-figura"><img src={a.cuerpo.src} alt={a.cuerpo.alt} width={a.cuerpo.ancho} height={a.cuerpo.alto} loading="lazy" decoding="async" /></figure>
              ) : null}
            </section>
          ))}
          {guia ? (
            <aside className="post-sec post-guia" aria-label="Guía gratis relacionada">
              <span className="rec-tipo">Guía gratis relacionada</span>
              <Link className="post-ebook" href={rutaEbook(guia)} data-ebook={guia.slug}>
                {/* eslint-disable-next-line @next/next/no-img-element -- portada webp estática con ancho y alto reales */}
                <img src={guia.imagenes.portada} alt="" width={495} height={640} loading="lazy" decoding="async" />
                <span className="post-ebook-txt">
                  <b>{guia.titulo}</b>
                  <p>{guia.descripcion}</p>
                  <span className="rec-accion">Descárgala gratis →</span>
                </span>
              </Link>
            </aside>
          ) : null}
          {a.recursos?.length ? (
            <section className="post-sec post-recursos" aria-labelledby="titulo-recursos">
              <h2 id="titulo-recursos">Hazlo tú: plantillas y Hazlo con IA</h2>
              <div className="rec-mini">
                {a.recursos.map(recursoPorSlug).filter(Boolean).map((r) => (
                  <Link key={r.slug} className="rec-mini-item" href={r.ruta}>
                    <span className="rec-tipo">{TIPOS[r.tipo].etiqueta}</span>
                    <b>{r.titulo}</b>
                    <span className="rec-accion">{accionDe(r)} →</span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
          {a.adamia ? (
            <section id="como-te-ayuda-adamia" className="post-sec post-adamia">
              <h2>Cómo te ayuda ADAMIA</h2>
              <p><Texto t={a.adamia.texto} /></p>
              {a.adamia.enlaces.length ? <ul>{a.adamia.enlaces.map((e) => <li key={e.ruta}><Link href={e.ruta}>{e.texto}</Link></li>)}</ul> : null}
            </section>
          ) : null}
          <section className="post-cta">
            <div>
              <b>Lleva asistencia, nómina y vacaciones en orden con ADAMIA.</b>
              <p>Registro de jornada con rostro y GPS, cálculos de la ley y reportes listos para la autoridad.</p>
            </div>
            <div className="post-cta-botones">
              <Link className="btn btn-primary" href="/precios">Ver precios</Link>
              <Link className="btn post-cta-sec" href="/contacto">Solicitar demo</Link>
            </div>
          </section>
          {a.faq.length ? (
            <section id="preguntas-frecuentes" className="post-sec">
              <h2>Preguntas frecuentes</h2>
              <div className="faq">
                {a.faq.map((f, i) => (
                  <details key={i}><summary>{f.p}</summary><p><Texto t={f.r} /></p></details>
                ))}
              </div>
            </section>
          ) : null}
          {a.fuentes.length ? (
            <section id="fuentes" className="post-sec fuentes">
              <h2>Fuentes</h2>
              <ol>
                {a.fuentes.map((f) => (
                  <li key={f.n} id={`fuente-${f.n}`}>
                    <a href={f.url} target="_blank" rel="noopener noreferrer">{f.nombre}</a>
                    {f.oficial ? <span className="fuente-oficial">Oficial</span> : null}
                    {f.fecha ? <small> · {fechaLarga(f.fecha)}</small> : null}
                  </li>
                ))}
              </ol>
              {a.aviso_legal ? <p className="aviso">{a.aviso_legal}</p> : null}
            </section>
          ) : null}
          {otros.length ? (
            <section className="post-sec">
              <h2>Sigue leyendo</h2>
              <div className="blog-lista mini">
                {otros.map((o) => (
                  <Link key={o.slug} className="post-card" href={`/blog/${o.slug}`}><span className="cat">{o.categoria}</span><h3>{o.titulo}</h3></Link>
                ))}
              </div>
            </section>
          ) : null}
        </article>
        {jsonLdArticulo(a, { sitio: SITIO }).map((d, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonSeguro(d) }} />
        ))}
      </main>
      <SitioPie />
    </div>
  );
}
