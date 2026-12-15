import { redirect } from "next/navigation";
import { demoCompartida } from "@/lib/demo-compartida.mjs";
import LandingHome from "@/components/landing/home/LandingHome";
import MosaicoModulos from "@/components/landing/home/MosaicoModulos";
import DescargasAdamia from "@/components/landing/DescargasAdamia";
import AdamiaChatWidget from "@/components/landing/AdamiaChatWidget";
import { modulosPortada } from "@/lib/sitio/modulos";
import { SITIO } from "@/lib/blog/articulos";
import { jsonLdSitio, jsonSeguro } from "@/lib/blog/publico.mjs";

// (04/12/2026, SEO) Título, descripción y canonical propios del inicio; datos estructurados Organization y WebSite.
export const metadata = {
  title: { absolute: "ADAMIA | Software de Recursos Humanos y control de asistencia en México" },
  description: "Control de asistencia con rostro y GPS, nómina, vacaciones, permisos, expediente y clima laboral en una sola plataforma. Cumple el registro de jornada 2027. Hecho en México.",
  alternates: { canonical: "/" },
};

// El mosaico de módulos y las descargas (brochure y tríptico) se arman aquí (servidor) y entran a la página como prop:
// su marcado no va en el JavaScript.
// El asistente comercial va fuera de .lh para que los estilos de la página y los del chat no se mezclen.
export default function LandingHomePage() {
  if (demoCompartida) redirect("/demo");
  return (
    <>
      <LandingHome modulos={modulosPortada()} mosaico={<MosaicoModulos />} descargas={<DescargasAdamia />} />
      <AdamiaChatWidget />
      {jsonLdSitio({ sitio: SITIO }).map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonSeguro(d) }} />)}
    </>
  );
}
