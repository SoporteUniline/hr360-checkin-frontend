/* eslint-disable @next/next/no-img-element -- imagen og estática con ancho y alto reales (no pasa por el optimizador) */
import Link from "next/link";
import { SITIO } from "@/lib/blog/articulos";
import { CURSOS } from "@/lib/cursos/catalogo.mjs";
import "@/components/landing/home/landing-home.css";
import "@/components/landing/recursos/recursos.css";
import "@/components/landing/cursos/cursos.css";

// /cursos: la lista de cursos gratis en video (14/12/2026). Cada curso vive en /cursos/<slug> (src/lib/cursos/catalogo.mjs).
const DESCRIPCION = "Cursos gratis en video cortos para poner en orden tu empresa con la Ley Federal del Trabajo. Sin costo, en tu celular.";

export const metadata = {
  title: { absolute: "Cursos gratis de RH y Ley 2027 | ADAMIA" },
  description: DESCRIPCION,
  alternates: { canonical: `${SITIO}/cursos` },
  openGraph: {
    type: "website", url: `${SITIO}/cursos`, title: "Cursos gratis | ADAMIA", description: DESCRIPCION, siteName: "ADAMIA", locale: "es_MX",
    images: [{ url: `${SITIO}${CURSOS[0].og}`, width: 1200, height: 630, alt: "Cursos gratis de ADAMIA", type: "image/jpeg" }],
  },
};

export default function Cursos() {
  return (
    <div className="lh">
      <div className="wrap cur">
        <div className="cur-lista-cab">
          <span className="eyebrow">Cursos gratis</span>
          <h1>Aprende en videos cortos</h1>
          <p className="cur-sub">{DESCRIPCION}</p>
        </div>
        <ul className="rec-rej cur-rej">
          {CURSOS.map((c) => (
            <li key={c.slug}>
              <Link className="rec-card cur-card" href={c.ruta}>
                <img src={c.og} alt="" width={1200} height={630} loading="lazy" decoding="async" />
                <span className="rec-tipo">{c.eyebrow} · {c.capitulos.length} videos</span>
                <h2>{c.titulo}</h2>
                <p>{c.subtitulo}</p>
                <span className="rec-accion">Ver el curso →</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
