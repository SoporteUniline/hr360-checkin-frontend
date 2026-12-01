"use client";

// Controles segmentados del estándar ADAMIA (01/12/2026), copiados de Asistencias (registro-asistencia/page.jsx):
//  - Pestanas: pestañas del encabezado (PestanasAsistencia) con su contador azul.
//  - Formato: interruptor azul del formato de la lista (FormatoRegistros: Tabla / Calendario / …).
export function Pestanas({ opciones = [], valor, onElegir, etiqueta = "Vistas" }) {
  return (
    <div role="tablist" aria-label={etiqueta} className="inline-flex gap-1 rounded-[10px] bg-[#e8ebf3] p-1">
      {opciones.map(({ id, texto, n, ayuda }) => {
        const activa = valor === id;
        return (
          <button key={id} type="button" role="tab" aria-selected={activa} title={ayuda} onClick={() => onElegir(id)}
            className={`min-h-9 whitespace-nowrap rounded-lg px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
              activa ? "bg-white font-semibold text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,.08)]" : "font-medium text-slate-600 hover:text-slate-900"}`}>
            {texto}
            {Number(n) > 0 && <span className="ml-1.5 inline-block rounded-full bg-[#2563EB] px-1.5 text-[11.5px] font-bold leading-[18px] text-white">{n}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Formato({ opciones = [], valor, onElegir, etiqueta = "Formato" }) {
  return (
    <div role="group" aria-label={etiqueta} className="inline-flex overflow-hidden rounded-xl border border-gray-200">
      {opciones.map(({ id, texto, Icono }) => (
        <button key={id} type="button" aria-pressed={valor === id} onClick={() => onElegir(id)}
          className={`flex items-center justify-center gap-1.5 px-3 py-2 text-[13px] font-semibold transition-colors ${valor === id ? "bg-[#2563EB] text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}>
          {Icono ? <Icono className="h-4 w-4" aria-hidden="true" /> : null}
          {texto}
        </button>
      ))}
    </div>
  );
}
