"use client";
// Calendario compartido de Permisos y Vacaciones del Panel de empleado (18/12/2026). Meses del primero al último con
// solicitudes; cada día del rango se pinta (aprobado lleno, pendiente claro; rechazadas y canceladas no). Al tocar un día
// se listan abajo las solicitudes de ese día. Reglas en src/lib/panelEmpleado/calendarioSolicitudes.mjs.
import { useMemo, useState } from "react";
import { CalendarDays, List } from "lucide-react";
import { Formato } from "@/components/tabla/estandar/Segmentado";
import { formatearFechaCorta as formatearFecha } from "@/lib/formatDate";
import {
  diasConSolicitudes,
  mesesDelCalendario,
  solicitudesDelDia,
  soloFecha,
} from "@/lib/panelEmpleado/calendarioSolicitudes.mjs";

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const TONO = {
  aprobado: "bg-brand text-white",
  pendiente: "bg-blue-100 text-blue-800",
};
const PILL = {
  aprobado: "border border-emerald-100 bg-emerald-50 text-emerald-700",
  pendiente: "border border-amber-100 bg-amber-50 text-amber-700",
};

export const VISTAS_SOLICITUDES = [
  { id: "calendario", texto: "Calendario", Icono: CalendarDays },
  { id: "tabla", texto: "Tabla", Icono: List },
];

/** Interruptor Calendario / Tabla, igual en Permisos y Vacaciones. */
export function SelectorVista({ valor, onElegir }) {
  // shrink-0 en su contenedor: en celular baja de renglón en vez de cortarse («Tal…»).
  return <div className="shrink-0"><Formato opciones={VISTAS_SOLICITUDES} valor={valor} onElegir={onElegir} etiqueta="Forma de ver" /></div>;
}

function MesPequeno({ mesAnio, dias, elegido, onElegir }) {
  const [anio, mes] = mesAnio.split("-").map(Number);
  const diasEnMes = new Date(anio, mes, 0).getDate();
  const huecos = (new Date(anio, mes - 1, 1).getDay() + 6) % 7;
  return (
    <div className="w-full rounded-[10px] border border-slate-200 bg-white p-2 sm:p-3" data-mes={mesAnio}>
      <div className="mb-2 text-center text-xs font-bold text-slate-900 sm:text-sm">{MESES[mes - 1]} {anio}</div>
      <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
          <div key={i} className="pb-1 text-center text-[9px] font-bold text-slate-400">{d}</div>
        ))}
        {Array.from({ length: huecos }).map((_, i) => <div key={`h${i}`} />)}
        {Array.from({ length: diasEnMes }).map((_, i) => {
          const fecha = `${mesAnio}-${String(i + 1).padStart(2, "0")}`;
          const tono = dias.get(fecha);
          const base = "flex aspect-square min-h-[18px] items-center justify-center rounded-sm text-[10px] font-semibold leading-none sm:text-[11px]";
          if (!tono) return <div key={fecha} className={`${base} text-slate-500`}>{i + 1}</div>;
          return (
            <button key={fecha} type="button" onClick={() => onElegir(elegido === fecha ? null : fecha)} data-dia={fecha} data-tono={tono}
              aria-pressed={elegido === fecha} aria-label={`Ver solicitudes del ${formatearFecha(fecha)}`}
              className={`${base} ${TONO[tono]} ${elegido === fecha ? "ring-2 ring-slate-900 ring-offset-1" : ""} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900`}>
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function CalendarioSolicitudes({ solicitudes = [], vacio = "No hay solicitudes para mostrar en el calendario." }) {
  const [elegido, setElegido] = useState(null);
  const dias = useMemo(() => diasConSolicitudes(solicitudes), [solicitudes]);
  const meses = useMemo(() => mesesDelCalendario(solicitudes), [solicitudes]);
  const delDia = useMemo(() => (elegido ? solicitudesDelDia(solicitudes, elegido) : []), [solicitudes, elegido]);

  if (!meses.length) {
    return (
      <div className="rounded-[10px] border border-slate-200 bg-white p-6 text-center" data-calendario-vacio>
        <p className="text-slate-500">{vacio}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-calendario-solicitudes>
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5"><span className={`h-3 w-3 rounded-sm ${TONO.aprobado}`} />Aprobado</span>
        <span className="inline-flex items-center gap-1.5"><span className={`h-3 w-3 rounded-sm ${TONO.pendiente}`} />Pendiente</span>
        <span className="text-slate-400">Toca un día para ver el detalle.</span>
      </div>
      <div className="rounded-[10px] border border-slate-200 bg-white p-2 sm:p-3 md:p-4">
        <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3 2xl:grid-cols-4">
          {meses.map((m) => <MesPequeno key={m} mesAnio={m} dias={dias} elegido={elegido} onElegir={setElegido} />)}
        </div>
      </div>
      {elegido ? (
        <div className="rounded-[10px] border border-slate-200 bg-white p-3 sm:p-4" data-detalle-dia={elegido} role="region" aria-label={`Solicitudes del ${formatearFecha(elegido)}`}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h5 className="text-[12.5px] font-bold text-slate-900">{formatearFecha(elegido)}</h5>
            <button type="button" onClick={() => setElegido(null)} className="min-h-9 px-2 text-xs font-semibold text-brand hover:underline">Quitar</button>
          </div>
          <ul className="divide-y divide-slate-100">
            {delDia.map((s) => {
              const tono = String(s.estado || "").toLowerCase().startsWith("aprob") ? "aprobado" : "pendiente";
              const inicio = soloFecha(s.fecha_inicio);
              const fin = soloFecha(s.fecha_fin) || inicio;
              return (
                <li key={s.id ?? `${inicio}-${s.tipo_permiso}`} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm" data-solicitud>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900">{s.tipo_permiso || s.tipo || s.motivo || "Solicitud"}</div>
                    <div className="text-xs text-slate-500">
                      {inicio === fin ? formatearFecha(inicio) : `${formatearFecha(inicio)} al ${formatearFecha(fin)}`}
                      {s.motivo && s.motivo !== (s.tipo_permiso || s.tipo) ? ` · ${s.motivo}` : ""}
                    </div>
                  </div>
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${PILL[tono]}`}>{s.estado}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
