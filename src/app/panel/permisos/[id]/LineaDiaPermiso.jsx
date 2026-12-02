"use client";

// (02/12/2026, maqueta «¿A qué sales?» · Lo que ve RH) Línea del día del permiso «Sale y regresa»: lo que pidió (violeta
// punteado), lo que realmente estuvo fuera (violeta lleno) y su comida (naranja). Los datos: lineaDiaPermiso() de
// src/lib/asistencia/permisoHoras.mjs con `tiempo_real` del backend.
import { lineaDiaPermiso } from "@/lib/asistencia/permisoHoras.mjs";

const ESTILO = {
  pedido: "z-10 border-2 border-dashed border-violet-500 bg-white text-violet-800",
  real: "z-20 bg-violet-600 text-white",
  comida: "z-0 bg-amber-500 text-amber-950",
};

export default function LineaDiaPermiso({ permiso, tiempoReal }) {
  const linea = lineaDiaPermiso(permiso, tiempoReal);
  if (!linea) return null;
  return (
    <div data-linea-dia-permiso>
      <div className="relative h-12 rounded-xl bg-slate-50" role="img"
        aria-label={linea.segmentos.map((s) => s.titulo).join(" · ")}>
        {linea.segmentos.map((s, i) => (
          <span key={i} title={s.titulo} data-segmento={s.tipo}
            className={`absolute top-2 flex h-8 items-center justify-center overflow-hidden whitespace-nowrap rounded-lg px-1 text-[11.5px] font-semibold ${ESTILO[s.tipo]}`}
            style={{ left: `${s.izq}%`, width: `${s.ancho}%` }}>
            <span className="truncate">{s.texto}</span>
          </span>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11.5px] tabular-nums text-slate-600" aria-hidden="true">
        {linea.marcas.map((m, i) => <span key={m.min} className={i % 2 ? "max-sm:invisible" : ""}>{m.texto}</span>)}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-700">
        <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="inline-block h-3 w-5 rounded border-2 border-dashed border-violet-500 bg-white" />Lo que pidió</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="inline-block h-3 w-5 rounded bg-violet-600" />Lo que realmente estuvo fuera</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="inline-block h-3 w-5 rounded bg-amber-500" />Su comida (no cuenta)</span>
      </p>
    </div>
  );
}
