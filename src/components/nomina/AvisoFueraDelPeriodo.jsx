"use client";

// (04/12/2026) «Quién no entró y por qué»: aviso de la ficha de una nómina con las personas de la empresa que quedaron
// fuera (backend: `fuera_del_periodo`), el motivo de cada una y el enlace para arreglarlo (la ficha en la pestaña
// correcta o la otra nómina). Después de corregir, «Recalcular» (borrador) las mete. Mismo trazo que AvisoFicha: 13 px,
// ámbar, ícono de aviso; la lista se despliega con un botón (aria-expanded).
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronDown, RefreshCw } from "lucide-react";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { abrirDeEntrada, arregloDe, pasoSiguiente, tituloFuera } from "@/lib/nomina/fuera.mjs";
import { conVolver } from "@/lib/nomina/volver.mjs";

/**
 * personas: [{ id_empleado, nombre, puesto, motivos: [{ codigo, texto, arreglo, id_periodo? }] }]
 * estado: estado de la nómina · dentro: cuántas personas sí entraron · alRecalcular: () => void (solo en borrador)
 * (05/12/2026) volver: ruta de la nómina; los enlaces a la ficha la llevan para mostrar «← Volver a la nómina».
 * titulo: otro título (el asistente dice «No entrarían…»).
 */
export default function AvisoFueraDelPeriodo({ personas = [], estado, dentro = 0, alRecalcular = null, ocupado = false, volver = null, titulo = null }) {
  const [abierto, setAbierto] = useState(() => abrirDeEntrada(personas, dentro));
  if (!personas.length || estado === "cancelado") return null;
  const puedeRecalcular = Boolean(alRecalcular);
  const paso = pasoSiguiente(estado);
  return (
    <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[13px] text-amber-900" data-aviso="fuera-del-periodo">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="m-0 font-bold">{titulo ?? tituloFuera(personas.length)}</p>
            <button type="button" aria-expanded={abierto} aria-controls="lista-fuera-del-periodo" onClick={() => setAbierto(!abierto)} data-ver-fuera
              className="inline-flex items-center gap-1 font-semibold text-[#2563eb] hover:underline">
              {abierto ? "Ocultar" : "Ver quiénes y por qué"}
              <ChevronDown className={`h-4 w-4 transition-transform ${abierto ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
          </div>
          {paso ? <p className="m-0 mt-0.5">{paso}</p> : null}
          {abierto ? (
            <ul id="lista-fuera-del-periodo" className="m-0 mt-2 list-none divide-y divide-amber-200 border-t border-amber-200 p-0" data-lista-fuera>
              {personas.map((p) => (
                <li key={p.id_empleado} className="flex flex-col gap-1.5 py-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4" data-fuera={p.id_empleado}>
                  <div className="min-w-0">
                    <Link href={conVolver(`/panel/empleados/${p.id_empleado}`, volver)} className="font-semibold text-slate-900 hover:text-[#2563eb] hover:underline">{p.nombre}</Link>
                    {p.puesto ? <span className="text-slate-700"> · {p.puesto}</span> : null}
                    <ul className="m-0 mt-0.5 list-none p-0">
                      {(p.motivos ?? []).map((m, i) => <li key={`${m.codigo}-${i}`} data-motivo={m.codigo}>{m.texto}</li>)}
                    </ul>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-x-3 gap-y-1">
                    {(p.motivos ?? []).map((m, i) => {
                      const a = arregloDe(m, p.id_empleado, { puedeRecalcular });
                      if (!a) return null;
                      return a.recalcular
                        ? <button key={`${m.codigo}-${i}`} type="button" disabled={ocupado} onClick={alRecalcular} className="font-semibold text-[#2563eb] hover:underline disabled:opacity-50" data-arreglo="recalcular">{a.texto}</button>
                        : <Link key={`${m.codigo}-${i}`} href={m.arreglo === "nomina" ? a.href : conVolver(a.href, volver)} className="font-semibold text-[#2563eb] hover:underline" data-arreglo={m.arreglo}>{a.texto}</Link>;
                    })}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          {puedeRecalcular ? (
            <BotonTexto variante="primario" Icono={RefreshCw} disabled={ocupado} onClick={alRecalcular} className="mt-2" data-recalcular-fuera>
              Recalcular para que entren
            </BotonTexto>
          ) : null}
        </div>
      </div>
    </div>
  );
}
