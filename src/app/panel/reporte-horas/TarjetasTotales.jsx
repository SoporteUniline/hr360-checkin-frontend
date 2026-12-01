"use client";

// Seis tarjetas #F5F6FB con los totales del periodo (29/11/2026, rediseño ADAMIA del Reporte de horas, mockup
// «ReporteHoras»). Solo muestran lo que suma totalesReporte() (src/lib/reporte-horas/reporte.mjs) con los datos del
// servidor. «Por autorizar» lleva a Asistencias (ahí se autorizan las horas extra, en el reloj de cada fila) y «Ver solo
// ellas» activa el filtro rápido «Con alertas» del resumen por persona.
import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatearMinutos } from "@/lib/asistencia/jornada.mjs";

const horas = (m) => formatearMinutos(Number(m) || 0);

// (01/12/2026) Homologado (docs/homologacion.md, «Tableros»): fila compacta de cifras en una sola franja (sin tarjetas
// grandes): título 12 px, cifra 20 px en negrita, nota 12 px. Mismos colores de estado y mismos enlaces.
function Tarjeta({ clave, titulo, valor, extra = null, nota, tono = "normal" }) {
  return (
    <div data-tarjeta-total={clave} className="flex min-w-0 flex-col px-4 py-3">
      <span className="text-[12px] font-semibold text-slate-500">{titulo}</span>
      <span data-valor className={cn("mt-0.5 text-[20px] font-bold leading-tight tabular-nums",
        tono === "error" ? "text-peligro-texto" : tono === "aviso" ? "text-estado-aviso-texto" : "text-slate-900")}>
        {valor}
        {extra ? <span className="ml-1 text-[13px] font-semibold text-slate-500">{extra}</span> : null}
      </span>
      <span className="mt-0.5 text-[12px] text-slate-500">{nota}</span>
    </div>
  );
}

const ENLACE = "inline-flex items-center font-semibold text-[#2563eb] no-underline hover:underline";

/**
 * Props: totales (totalesReporte), rutaAutorizar (a Asistencias con el periodo), alVerConAlertas () => void.
 */
export default function TarjetasTotales({ totales, rutaAutorizar, alVerConAlertas }) {
  const t = totales;
  return (
    <section aria-label="Totales del periodo" data-tarjetas-totales className="grid grid-cols-2 divide-slate-100 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm md:grid-cols-3 xl:grid-cols-6 xl:divide-x">
      <Tarjeta clave="trabajadas" titulo="Horas trabajadas" valor={horas(t.trabajado)} nota={`de ${horas(t.programado)} programadas`} />
      <Tarjeta clave="doble" titulo="Extra al doble" valor={horas(t.dobles)} nota="autorizadas" />
      <Tarjeta clave="triple" titulo="Extra al triple" valor={horas(t.triples)} tono={t.triples > 0 ? "error" : "normal"}
        nota={t.topeDoble != null ? `pasaron de ${horas(t.topeDoble)} en la semana` : "el excedente de la semana"} />
      <Tarjeta clave="autorizar" titulo="Por autorizar" valor={horas(t.porAutorizar)} tono={t.porAutorizar > 0 ? "aviso" : "normal"}
        nota={t.porAutorizar > 0 ? <Link href={rutaAutorizar} className={ENLACE} data-ir-autorizar>Ir a autorizar →</Link> : "nada pendiente"} />
      <Tarjeta clave="comida" titulo="Comida de más" valor={horas(t.comidaDeMas)}
        nota={t.diasComidaDeMas > 0 ? `en ${t.diasComidaDeMas} ${t.diasComidaDeMas === 1 ? "día" : "días"}` : "nadie se pasó"} />
      <Tarjeta clave="alertas" titulo="Personas con alertas de ley" valor={t.conAlertas} extra={`de ${t.personas}`} tono={t.conAlertas > 0 ? "error" : "normal"}
        nota={t.conAlertas > 0
          ? <a href="#resumen-personas" className={ENLACE} data-ver-con-alertas onClick={() => alVerConAlertas?.()}>Ver solo ellas →</a>
          : "ninguna"} />
    </section>
  );
}
