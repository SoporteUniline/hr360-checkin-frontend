"use client";

// Franja de indicadores del estándar ADAMIA (01/12/2026): la de Asistencias (ResumenAsistencia.jsx) hecha genérica.
// Una cifra grande con su etiqueta, una barra repartida por segmentos y la leyenda; barra y leyenda filtran al hacer clic.
// Props:
//  - cifra, etiqueta: el número principal (p. ej. «36», «55 %») y su texto en dos líneas (string o nodo).
//  - segmentos: [{ id, label, n, color, activo, onClick, extra?, enBarra? }] (enBarra=false: solo en la leyenda).
//  - cargando: muestra «—».
export default function ResumenFranja({ cifra, etiqueta, segmentos = [], cargando = false, titulo = null, children = null }) {
  const hayActivo = segmentos.some((s) => s.activo);
  const enBarra = segmentos.filter((s) => s.enBarra !== false && Number(s.n) > 0);
  const total = enBarra.reduce((a, s) => a + Number(s.n), 0);
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-gray-100 bg-white px-6 py-4 shadow-sm" data-resumen-franja>
      <div className="flex items-baseline gap-3">
        <div className="text-[38px] font-bold leading-none tracking-tight tabular-nums text-brand">{cargando ? "—" : cifra}</div>
        <div className="text-[13px] font-semibold leading-tight text-gray-600" title={titulo || undefined}>{etiqueta}</div>
      </div>
      <div className="min-w-[280px] flex-1">
        <div className="flex h-3.5 gap-0.5 overflow-hidden rounded-full">
          {enBarra.map((s) => s.onClick ? (
            // (16/12/2026, regla 6) La barra es un atajo con el ratón: en celular no se toca (14 px no llega a 44) y el
            // teclado y los lectores usan la leyenda, que hace lo mismo.
            <button key={s.id} type="button" onClick={s.onClick} title={`${s.label}: ${s.n} — clic para filtrar`} aria-hidden="true" tabIndex={-1}
              style={{ flex: Number(s.n), backgroundColor: s.color }}
              className={`min-w-[8px] transition-opacity hover:brightness-105 max-md:pointer-events-none ${hayActivo && !s.activo ? "opacity-25" : ""}`} />
          ) : (
            <div key={s.id} title={`${s.label}: ${s.n}`} style={{ flex: Number(s.n), backgroundColor: s.color }}
              className={`min-w-[8px] ${hayActivo ? "opacity-25" : ""}`} />
          ))}
          {total === 0 && <div className="flex-1 bg-gray-100" aria-hidden="true" />}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 max-md:gap-y-0">
          {segmentos.map((s) => {
            const contenido = (
              <>
                <span className="h-2 w-2 rounded-[3px]" style={{ backgroundColor: s.color }} />
                {s.label} <b className="font-bold tabular-nums text-gray-900">{cargando ? "—" : s.n}</b>
                {s.extra}
                {s.activo && <span className="text-[10px] font-bold text-blue-400">✕ quitar</span>}
              </>
            );
            // Leyenda: 44 px de alto en celular (regla 6), la misma línea en escritorio.
            const base = "inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold max-md:min-h-11";
            const extra = s.dato ? { "data-segmento": s.dato } : {};
            if (!s.onClick) return <span key={s.id} className={`${base} text-gray-600`} {...extra}>{contenido}</span>;
            return (
              <button key={s.id} type="button" onClick={s.onClick} aria-pressed={Boolean(s.activo)} {...extra}
                className={`${base} transition-colors ${s.activo ? "text-brand shadow-[0_1.5px_0_0_#2563eb]" : "text-gray-600 hover:text-gray-900"}`}>
                {contenido}
              </button>
            );
          })}
          {children}
        </div>
      </div>
    </div>
  );
}
