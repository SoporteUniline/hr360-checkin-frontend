"use client";
// Calendario compartido de Permisos y Vacaciones del Panel de empleado (18/12/2026). Meses del primero al último con
// solicitudes; cada día del rango se pinta (aprobado lleno, pendiente claro; rechazadas y canceladas no). En Permisos, un
// color por tipo (lleno = aprobado, borde = pendiente). Al tocar un día
// se listan abajo las solicitudes de ese día. Reglas en src/lib/panelEmpleado/calendarioSolicitudes.mjs.
import { useMemo, useState } from "react";
import { CalendarDays, List } from "lucide-react";
import { Formato } from "@/components/tabla/estandar/Segmentado";
import { formatearFechaCorta as formatearFecha } from "@/lib/formatDate";
import {
  claveTipo,
  coloresDeTipos,
  diasPorTipo,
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
// Un color por tipo (Permisos, 18/12/2026): lleno = aprobado, solo el borde = pendiente. Clases fijas para Tailwind.
const LLENO = {
  azul: "bg-blue-600 text-white", verde: "bg-emerald-600 text-white", morado: "bg-violet-600 text-white", ambar: "bg-amber-500 text-amber-950",
  rosa: "bg-rose-600 text-white", cian: "bg-cyan-600 text-white", naranja: "bg-orange-600 text-white", fucsia: "bg-fuchsia-600 text-white",
};
const BORDE = {
  azul: "border-2 border-blue-600 bg-white text-blue-700", verde: "border-2 border-emerald-600 bg-white text-emerald-700",
  morado: "border-2 border-violet-600 bg-white text-violet-700", ambar: "border-2 border-amber-500 bg-white text-amber-700",
  rosa: "border-2 border-rose-600 bg-white text-rose-700", cian: "border-2 border-cyan-600 bg-white text-cyan-700",
  naranja: "border-2 border-orange-600 bg-white text-orange-700", fucsia: "border-2 border-fuchsia-600 bg-white text-fuchsia-700",
};
const PUNTO = {
  azul: "bg-blue-600", verde: "bg-emerald-600", morado: "bg-violet-600", ambar: "bg-amber-500",
  rosa: "bg-rose-600", cian: "bg-cyan-600", naranja: "bg-orange-600", fucsia: "bg-fuchsia-600",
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

function MesPequeno({ mesAnio, dias, elegido, onElegir, colorDe = null }) {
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
          const dia = dias.get(fecha);
          const tono = colorDe ? dia?.tono : dia;
          const base = "relative flex aspect-square min-h-[18px] items-center justify-center rounded-sm text-[10px] font-semibold leading-none sm:text-[11px]";
          if (!tono) return <div key={fecha} className={`${base} text-slate-500`}>{i + 1}</div>;
          // Por tipo: el relleno (o el borde, si está pendiente) es del primer tipo; un puntito por cada otro tipo del día.
          const color = colorDe ? colorDe(dia.tipos[0]) : null;
          const clase = color ? (tono === "aprobado" ? LLENO[color] : BORDE[color]) : TONO[tono];
          return (
            <button key={fecha} type="button" onClick={() => onElegir(elegido === fecha ? null : fecha)} data-dia={fecha} data-tono={tono}
              data-color={color ?? undefined} data-tipos={colorDe ? dia.tipos.join(",") : undefined}
              aria-pressed={elegido === fecha} aria-label={`Ver solicitudes del ${formatearFecha(fecha)}`}
              className={`${base} ${clase} ${elegido === fecha ? "ring-2 ring-slate-900 ring-offset-1" : ""} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900`}>
              {i + 1}
              {colorDe && dia.tipos.length > 1 ? (
                <span className="absolute -right-0.5 -top-0.5 flex gap-px" aria-hidden="true">
                  {dia.tipos.slice(1, 3).map((t) => <span key={t} className={`h-1.5 w-1.5 rounded-full ring-1 ring-white ${PUNTO[colorDe(t)]}`} />)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// `colorPorTipo` (Permisos): un color por tipo, lleno = aprobado y solo el borde = pendiente; leyenda con los tipos.
export default function CalendarioSolicitudes({ solicitudes = [], vacio = "No hay solicitudes para mostrar en el calendario.", colorPorTipo = false }) {
  const [elegido, setElegido] = useState(null);
  const colores = useMemo(() => (colorPorTipo ? coloresDeTipos(solicitudes) : []), [solicitudes, colorPorTipo]);
  const colorDe = useMemo(() => {
    if (!colorPorTipo) return null;
    const mapa = new Map(colores.map((c) => [c.clave, c.color]));
    return (clave) => mapa.get(clave) ?? "azul";
  }, [colores, colorPorTipo]);
  const dias = useMemo(() => (colorPorTipo ? diasPorTipo(solicitudes) : diasConSolicitudes(solicitudes)), [solicitudes, colorPorTipo]);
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
      {colorPorTipo ? (
        <div className="space-y-1.5 text-xs text-slate-600" data-leyenda-tipos>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {colores.map((c) => (
              <span key={c.clave} className="inline-flex items-center gap-1.5" data-leyenda-tipo={c.clave} data-color={c.color}>
                <span className={`h-3 w-3 shrink-0 rounded-sm ${PUNTO[c.color]}`} />{c.nombre}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-slate-500" />Lleno: aprobado</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm border-2 border-slate-500 bg-white" />Borde: pendiente</span>
            <span className="text-slate-400">Toca un día para ver el detalle.</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5"><span className={`h-3 w-3 rounded-sm ${TONO.aprobado}`} />Aprobado</span>
          <span className="inline-flex items-center gap-1.5"><span className={`h-3 w-3 rounded-sm ${TONO.pendiente}`} />Pendiente</span>
          <span className="text-slate-400">Toca un día para ver el detalle.</span>
        </div>
      )}
      <div className="rounded-[10px] border border-slate-200 bg-white p-2 sm:p-3 md:p-4">
        <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3 2xl:grid-cols-4">
          {meses.map((m) => <MesPequeno key={m} mesAnio={m} dias={dias} elegido={elegido} onElegir={setElegido} colorDe={colorDe} />)}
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
                    <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                      {colorDe ? <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${PUNTO[colorDe(claveTipo(s))]}`} aria-hidden="true" /> : null}
                      {s.tipo_permiso || s.tipo || s.motivo || "Solicitud"}
                    </div>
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
