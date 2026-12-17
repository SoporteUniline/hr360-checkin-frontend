"use client";

// Pasos del proceso de contratación en la ficha del candidato (17/12/2026, dueño: «procesos de contratación paso
// 1 2 3 4, que ahí aparezca en qué paso va»; eligió «Con paso Documentos»):
// 1 Revisión · 2 Entrevista · 3 Documentos · 4 Oferta → Contratado. «Nuevo» = aún no entra al paso 1.
// Descartado conserva el paso donde se quedó (si se conoce) en gris. Reglas en src/lib/reclutamiento/pasos.mjs.
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { PASOS, indicePaso, resumenPaso } from "@/lib/reclutamiento/pasos.mjs";

export default function PasosProceso({ etapa, pasoDescarte = null, accion = null }) {
  const descartado = etapa === "rejected";
  const actual = descartado ? pasoDescarte ?? -1 : indicePaso(etapa);
  return (
    <section aria-label="Proceso de contratación" data-pasos-proceso={etapa} className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="m-0 text-[15px] font-semibold text-slate-900" data-resumen-paso="">
          {resumenPaso(etapa, pasoDescarte)}
        </p>
        {accion}
      </div>
      <ol className="mt-3 grid grid-cols-4 gap-1.5 sm:gap-2">
        {PASOS.map((p, i) => {
          const hecho = !descartado && i < actual;
          const enCurso = !descartado && i === actual;
          const quedo = descartado && i === actual;
          return (
            <li key={p.id} aria-current={enCurso ? "step" : undefined} className="min-w-0">
              <span className={cn("block h-1.5 rounded-full",
                hecho ? "bg-emerald-500" : enCurso ? "bg-blue-600" : quedo ? "bg-slate-400" : "bg-slate-200")} aria-hidden="true" />
              <span className={cn("mt-1.5 flex min-w-0 items-center gap-1 text-[12.5px] sm:text-[13px]",
                enCurso ? "font-semibold text-blue-700" : hecho ? "text-emerald-700" : "text-slate-500")}>
                {hecho ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : <span className="shrink-0 tabular-nums">{i + 1}</span>}
                <span className="truncate max-sm:sr-only">{p.texto}</span>
                <span className="sr-only">{hecho ? " (hecho)" : enCurso ? " (en curso)" : quedo ? " (aquí se descartó)" : " (pendiente)"}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
