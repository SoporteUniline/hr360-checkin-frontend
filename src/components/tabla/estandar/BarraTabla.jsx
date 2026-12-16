"use client";

// Barra de herramientas sobre la tabla del estándar ADAMIA (01/12/2026): acciones a la izquierda (Exportar Excel…) y, a la
// derecha, registros por página, lo que se pase en `derecha` (Columnas, Vista guardada…) y la paginación arriba
// («1–10 de 36» con páginas numeradas). Misma banda que Asistencias (AsistenciaTable.jsx:688).
// (16/12/2026, decisiones definitivas, regla 6) Bajo md (celular) cada botón mide 44 px para el dedo; desde md, 32 px.
// En celular solo ‹ › y «1–10 de N» (los números de página no caben a 44 px). Es LA paginación del panel: siempre encima de la tabla (regla de listas), nunca abajo.
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BARRA_TABLA } from "./estilos";

function paginas(actual, total) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const ini = Math.max(1, Math.min(actual - 2, total - 4));
  return Array.from({ length: 5 }, (_, i) => ini + i);
}

export default function BarraTabla({ page = 1, limit = 10, total = 0, onPageChange, onLimitChange, tamanos = [10, 50, 100], izquierda = null, derecha = null }) {
  const totalPaginas = Math.max(1, Math.ceil(total / (limit || 1)));
  const desde = total ? (page - 1) * limit + 1 : 0;
  const hasta = Math.min(total, page * limit);
  const ir = (p) => onPageChange?.(Math.min(totalPaginas, Math.max(1, p)));
  const boton = "grid h-11 min-w-11 md:h-8 md:min-w-8 place-items-center rounded-lg px-2 text-[13px] font-semibold tabular-nums transition-colors";
  return (
    <div className={BARRA_TABLA} data-barra-tabla>
      <div className="flex flex-wrap items-center gap-2">{izquierda}</div>
      <div className="flex flex-wrap items-center gap-2 md:gap-2.5">
        {onLimitChange ? (
          <div role="group" aria-label="Registros por página" className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            {tamanos.map((n) => (
              <button key={n} type="button" aria-pressed={limit === n} onClick={() => { onLimitChange(n); onPageChange?.(1); }}
                className={`h-11 min-w-11 rounded-[10px] px-2 md:h-8 md:min-w-0 md:px-3 text-[13px] font-semibold tabular-nums transition-colors ${limit === n ? "bg-white text-[#1d4ed8] shadow-[0_1px_2px_rgba(15,23,42,.08)]" : "text-slate-500 hover:text-slate-900"}`}>{n}</button>
            ))}
          </div>
        ) : null}
        {derecha}
        <span className="whitespace-nowrap text-[13px] text-slate-500 tabular-nums" data-rango>{desde}–{hasta} de {total}</span>
        {/* En celular, si no cabe en el renglón, las flechas bajan pegadas a la derecha. */}
        <nav aria-label="Paginación" className="flex items-center gap-1 max-md:ml-auto">
          <button type="button" onClick={() => ir(page - 1)} disabled={page <= 1} aria-label="Anterior"
            className={`${boton} border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40`}><ChevronLeft className="h-4 w-4" /></button>
          {paginas(page, totalPaginas).map((p) => (
            <button key={p} type="button" onClick={() => ir(p)} aria-current={p === page ? "page" : undefined}
              className={`${boton} max-md:hidden ${p === page ? "bg-blue-50 text-[#1d4ed8]" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}>{p}</button>
          ))}
          <button type="button" onClick={() => ir(page + 1)} disabled={page >= totalPaginas} aria-label="Siguiente"
            className={`${boton} border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40`}><ChevronRight className="h-4 w-4" /></button>
        </nav>
      </div>
    </div>
  );
}
