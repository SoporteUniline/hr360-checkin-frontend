import { cn } from "@/lib/utils";

/**
 * Selector «suave» de vistas o pestañas (28/11/2026, ESTILO ADAMIA, mockup «EstiloAsistencias»): fondo #F5F6FB con radio
 * 12 y la opción elegida en blanco con sombra leve. Son pestañas (role="tab"): cambian lo que se ve, no filtran.
 *
 * Props: opciones [{ valor, texto, icono? }], valor, alCambiar(valor), etiqueta (aria-label), idPanel (aria-controls).
 */
export default function SelectorSuave({ opciones = [], valor, alCambiar, etiqueta = "Vista", idPanel = undefined, className = "" }) {
  const mover = (e) => {
    const i = opciones.findIndex((o) => o.valor === valor);
    const j = e.key === "ArrowRight" ? (i + 1) % opciones.length : e.key === "ArrowLeft" ? (i - 1 + opciones.length) % opciones.length : null;
    if (j == null) return;
    e.preventDefault();
    alCambiar?.(opciones[j].valor);
    e.currentTarget.querySelectorAll("[role=tab]")[j]?.focus();
  };
  return (
    <div role="tablist" aria-label={etiqueta} onKeyDown={mover} data-selector-suave
      className={cn("inline-flex gap-1 self-start rounded-[12px] bg-suave p-1", className)}>
      {opciones.map(({ valor: v, texto, icono: Icono }) => {
        const elegida = v === valor;
        return (
          <button key={v} type="button" role="tab" aria-selected={elegida} aria-controls={idPanel} tabIndex={elegida ? 0 : -1}
            data-vista-opcion={v} onClick={() => alCambiar?.(v)}
            className={cn("inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[9px] px-4 text-boton transition-colors lg:min-h-boton lg:flex-none",
              elegida ? "bg-white font-bold text-navy shadow-[0_1px_2px_rgba(11,16,51,0.08)]" : "font-medium text-texto-apagado hover:text-texto")}>
            {Icono ? <Icono aria-hidden="true" className="size-[18px]" /> : null}
            {texto}
          </button>
        );
      })}
    </div>
  );
}
