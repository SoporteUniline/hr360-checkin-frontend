"use client";

// Etiqueta del permiso por horas del día: «Permiso · por reponer 3 h» con el detalle en el título.
// (02/12/2026, maqueta «¿A qué sales?») «Sale y regresa» con lo real: la línea «Permiso 10:00–11:00 a.m. · salió 11:15 a.m. a
// 12:20 p.m. (1 h 05 min)» y la etiqueta «+5 min más de lo pedido» (ámbar) o «Dentro de lo pedido» (verde).
import { etiquetaPermisoHoras, realSaleRegresa } from "@/lib/asistencia/permisoHoras.mjs";

const TONOS = {
  azul: "border-sky-200 bg-sky-50 text-sky-800",
  verde: "border-emerald-200 bg-emerald-50 text-emerald-800",
  ambar: "border-amber-200 bg-amber-50 text-amber-800",
};

export default function EtiquetaPermisoHoras({ permiso, className = "" }) {
  const real = realSaleRegresa(permiso);
  if (real) {
    const e = etiquetaPermisoHoras(permiso);
    return (
      <span className={`flex max-w-full flex-col items-start gap-1 ${className}`} data-permiso-real title={e?.texto}>
        <span className="whitespace-normal text-[12px] leading-snug text-slate-700" data-permiso-real-texto>{real.texto}</span>
        {real.etiqueta ? (
          <span data-permiso-real-etiqueta={real.etiqueta.tono}
            className={`inline-flex max-w-full items-center truncate rounded-full border px-2 py-0.5 text-[11px] font-semibold ${TONOS[real.etiqueta.tono]}`}>
            {real.etiqueta.texto}
          </span>
        ) : null}
      </span>
    );
  }
  const e = etiquetaPermisoHoras(permiso);
  if (!e) return null;
  return (
    <span title={e.detalle} className={`inline-flex max-w-full items-center truncate rounded-full border px-2 py-0.5 text-[11px] font-semibold ${TONOS[e.tono]} ${className}`}>
      {e.texto}
    </span>
  );
}
