"use client";

// (04/12/2026) «Horas extra por autorizar»: aviso de la ficha de una nómina con las horas extra del periodo que nadie ha
// decidido (backend: `extra_por_autorizar`, el mismo cálculo con el que se paga). No se pagan hasta autorizarlas en
// Asistencias; después, «Recalcular» (borrador) las mete. Mismo trazo que AvisoFueraDelPeriodo: 13 px, ámbar, ícono de
// aviso; la lista por persona se despliega con un botón (aria-expanded).
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronDown, Clock, RefreshCw } from "lucide-react";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { diasTexto, duracion, enlaceRevisar, mostrarExtra, pasoExtra, tituloExtra } from "@/lib/nomina/extraPorAutorizar.mjs";
import { conVolver } from "@/lib/nomina/volver.mjs";

/**
 * extra: { minutos, personas: [{ id_empleado, nombre, minutos, dias }] } · periodo: { estado, fecha_inicio, fecha_fin }
 * alRecalcular: () => void (solo en borrador)
 * (05/12/2026) volver: ruta de la nómina; los enlaces a Asistencias y a la ficha la llevan para «← Volver a la nómina».
 */
export default function AvisoExtraPorAutorizar({ extra, periodo, alRecalcular = null, ocupado = false, volver = null }) {
  const [abierto, setAbierto] = useState(false);
  if (!mostrarExtra(extra, periodo?.estado)) return null;
  const paso = pasoExtra(periodo.estado);
  return (
    <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[13px] text-amber-900" data-aviso="extra-por-autorizar">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="m-0 font-bold">{tituloExtra(extra)}</p>
            <button type="button" aria-expanded={abierto} aria-controls="lista-extra-por-autorizar" onClick={() => setAbierto(!abierto)} data-ver-extra
              className="inline-flex items-center gap-1 font-semibold text-[#2563eb] hover:underline">
              {abierto ? "Ocultar" : "Ver quiénes"}
              <ChevronDown className={`h-4 w-4 transition-transform ${abierto ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
          </div>
          {paso ? <p className="m-0 mt-0.5">{paso}</p> : null}
          {abierto ? (
            <ul id="lista-extra-por-autorizar" className="m-0 mt-2 list-none divide-y divide-amber-200 border-t border-amber-200 p-0" data-lista-extra>
              {extra.personas.map((p) => (
                <li key={p.id_empleado} className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4" data-extra={p.id_empleado}>
                  <span className="min-w-0">
                    <Link href={conVolver(`/panel/empleados/${p.id_empleado}`, volver)} className="font-semibold text-slate-900 hover:text-[#2563eb] hover:underline">{p.nombre}</Link>
                    <span className="text-slate-700"> · {duracion(p.minutos)} en {diasTexto(p.dias)}</span>
                  </span>
                  <Link href={conVolver(enlaceRevisar(periodo, p), volver)} className="shrink-0 font-semibold text-[#2563eb] hover:underline" data-revisar-persona>
                    Revisar sus horas extra
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-2">
            <BotonTexto variante="primario" Icono={Clock} href={conVolver(enlaceRevisar(periodo), volver)} data-revisar-extra>Revisar horas extra</BotonTexto>
            {alRecalcular ? (
              <BotonTexto Icono={RefreshCw} disabled={ocupado} onClick={alRecalcular} data-recalcular-extra>Recalcular</BotonTexto>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
