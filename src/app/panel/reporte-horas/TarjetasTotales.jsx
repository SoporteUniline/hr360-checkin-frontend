"use client";

// Seis tarjetas #F5F6FB con los totales del periodo (29/11/2026, rediseño ADAMIA del Reporte de horas, mockup
// «ReporteHoras»). Solo muestran lo que suma totalesReporte() (src/lib/reporte-horas/reporte.mjs) con los datos del
// servidor. «Por autorizar» lleva a Asistencias (ahí se autorizan las horas extra, en el reloj de cada fila) y «Ver solo
// ellas» activa el filtro rápido «Con alertas» del resumen por persona.
import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatearMinutos } from "@/lib/asistencia/jornada.mjs";

const horas = (m) => formatearMinutos(Number(m) || 0);

function Tarjeta({ clave, titulo, valor, extra = null, nota, tono = "normal" }) {
  return (
    <div data-tarjeta-total={clave} className="flex min-w-0 flex-col rounded-2xl bg-suave px-4 py-4 lg:px-[18px]">
      <span data-chico className="text-[15px] text-texto-apagado">{titulo}</span>
      <span data-valor className={cn("mt-1 font-titulo text-[28px] font-bold leading-tight tabular-nums lg:text-[30px]",
        tono === "error" ? "text-peligro-texto" : tono === "aviso" ? "text-estado-aviso-texto" : "text-navy")}>
        {valor}
        {extra ? <span className="ml-1 text-[18px] text-texto-apagado">{extra}</span> : null}
      </span>
      <span data-chico className="mt-0.5 text-[15px] text-texto-apagado">{nota}</span>
    </div>
  );
}

const ENLACE = "inline-flex min-h-12 items-center font-semibold text-brand no-underline hover:text-brand-hover lg:min-h-0";

/**
 * Props: totales (totalesReporte), rutaAutorizar (a Asistencias con el periodo), alVerConAlertas () => void.
 */
export default function TarjetasTotales({ totales, rutaAutorizar, alVerConAlertas }) {
  const t = totales;
  return (
    <section aria-label="Totales del periodo" data-tarjetas-totales className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6 xl:gap-3.5">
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
