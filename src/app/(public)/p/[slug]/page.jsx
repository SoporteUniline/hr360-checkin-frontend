// Página pública de un partner: adamia.com.mx/p/<slug> (maqueta aprobada «prospectos-partners», docs/ventas-partners.md).
// La propuesta de ADAMIA para la Ley 2027 + «Te recomienda: <partner>» con su foto, despacho, WhatsApp y correo, y el
// formulario «Diagnóstico Ley 2027 gratis · 15 min» que crea al prospecto a nombre del partner. Se arma en el servidor
// con caché de 5 min (ISR); un slug que no existe o un partner inactivo da 404. Canónica a sí misma (CanonicalUnico deja
// una sola). Encabezado y pie: los del sitio (layout de (public)). Colores, logo y letras de ADAMIA.
import { notFound } from "next/navigation";
import { SITIO } from "@/lib/blog/articulos";
import { partnerPublico } from "@/lib/partners/api";
import { WHATSAPP_VENTAS } from "@/lib/popups/reglas.mjs";
import { RESPONSABLE } from "@/lib/legal/responsable";
import { enlaceWhatsapp, iniciales, telefonoLegible } from "@/lib/ventas/reglas.mjs";
import FormularioPartner from "./FormularioPartner";

export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

const TITULOS = "var(--font-outfit), Outfit, var(--font-adamia), system-ui, sans-serif";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await partnerPublico(slug);
  if (!p) return { title: "Página no encontrada | ADAMIA", robots: { index: false, follow: false } };
  const url = `${SITIO}/p/${p.slug}`;
  const titulo = `Diagnóstico Ley 2027 gratis · Te recomienda ${p.nombre} | ADAMIA`;
  const descripcion = `Cumple la Ley 2027 sin papeles: reloj checador, asistencias, vacaciones y nómina en ADAMIA. ${p.nombre}${p.despacho ? ` (${p.despacho})` : ""} te recomienda un diagnóstico gratis de 15 minutos.`;
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: url },
    openGraph: { type: "website", url, title: titulo, description: descripcion, siteName: "ADAMIA", locale: "es_MX" },
  };
}

export default async function PaginaPartner({ params }) {
  const { slug } = await params;
  const p = await partnerPublico(slug);
  if (!p) notFound();
  const backend = process.env.NEXT_PUBLIC_RUTA_BACKEND ?? "";
  const nombreCorto = p.nombre.replace(/^(c\.?\s?p\.?|lic\.?|ing\.?|dr\.?|dra\.?)\s+/i, "").split(/\s+/)[0];
  const asesora = p.tipo === "cliente" ? "Te recomienda" : "Tu asesor(a)";
  return (
    <div data-pagina="partner-publico" className="bg-white text-[#0B1033]">
      <div className="border-b border-[#E6E8F0] bg-[#F3F1FF]">
        <p className="mx-auto flex w-full max-w-[1160px] flex-wrap items-center gap-2 px-5 py-3 text-[1rem] text-[#4B5270]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/adamia-isotipo.png" alt="" width={22} height={22} className="size-[22px]" />
          <span>Te recomienda:</span> <b className="text-[#5A3CF4]">{p.nombre}</b>
        </p>
      </div>
      <section className="mx-auto grid w-full max-w-[1160px] gap-8 px-5 py-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
        <div className="grid gap-5">
          <h1 className="text-[clamp(2rem,4.6vw,3rem)] leading-[1.05] font-bold tracking-tight" style={{ fontFamily: TITULOS }}>Cumple la Ley 2027 sin papeles</h1>
          <p className="text-[1.1rem] leading-relaxed text-[#4B5270]">
            Desde el 1 de enero de 2027 el registro de la jornada debe ser electrónico. ADAMIA lo resuelve: reloj checador con rostro, asistencias, permisos, vacaciones y nómina en un solo lugar.
          </p>
          <ul className="grid list-disc gap-2 pl-6 text-[1.05rem] text-[#4B5270]">
            <li>Reloj checador desde el celular o una tableta</li>
            <li>Reportes listos para inspección</li>
            <li>Nómina con los días trabajados de cada persona</li>
          </ul>
          <article aria-label={`${asesora}: ${p.nombre}`} className="grid gap-3 rounded-2xl border border-[#E6E8F0] bg-[#F3F1FF] p-5">
            <div className="flex items-center gap-4">
              {p.foto_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`${backend}${p.foto_url}`} alt={`Foto de ${p.nombre}`} width={64} height={64} className="size-16 shrink-0 rounded-full object-cover" />
              ) : (
                <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-full bg-[#5A3CF4] text-[1.25rem] font-bold text-white">{iniciales(p.nombre)}</span>
              )}
              <div className="min-w-0">
                <p className="text-[0.95rem] text-[#6B7280]">{asesora}</p>
                <h2 className="text-[1.3rem] font-bold break-words" style={{ fontFamily: TITULOS }}>{p.nombre}</h2>
                <p className="text-[0.95rem] text-[#6B7280]">{[p.despacho, p.ciudad].filter(Boolean).join(" · ") || p.tipo_texto}</p>
              </div>
            </div>
            <div className="grid gap-1 text-[1rem]">
              {p.whatsapp ? <p>WhatsApp: <b>{telefonoLegible(p.whatsapp)}</b></p> : null}
              {p.correo ? <p className="break-all">Correo: <a className="font-bold text-[#2C56E8] underline underline-offset-2" href={`mailto:${p.correo}`}>{p.correo}</a></p> : null}
            </div>
            {p.whatsapp ? (
              <a href={enlaceWhatsapp(p.whatsapp, `Hola ${nombreCorto}, vi tu recomendación de ADAMIA y quiero saber más.`)} target="_blank" rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center justify-self-start rounded-xl bg-[#5A3CF4] px-5 text-[1rem] font-bold text-white hover:bg-[#4A2FD8]">
                Escribirle por WhatsApp
              </a>
            ) : null}
          </article>
        </div>
        <FormularioPartner slug={p.slug} nombrePartner={p.nombre} whatsappAdamia={WHATSAPP_VENTAS} correoAdamia={RESPONSABLE.correoPrivacidad} />
      </section>
    </div>
  );
}
