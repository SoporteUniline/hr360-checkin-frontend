import { cn } from "@/lib/utils";

// Color del punto de cada tarjeta (los tokens de estado de globals.css; el color solo dice estado).
const PUNTO = {
  neutro: "bg-texto-apagado",
  info: "bg-brand",
  aviso: "bg-revisar",
  exito: "bg-paso-listo",
  error: "bg-peligro",
};

/**
 * Tarjetas de resumen que FILTRAN la lista (28/11/2026, ESTILO ADAMIA, mockup «EstiloAsistencias»; la primera lista
 * migrada es Permisos). Cada tarjeta: fondo #F5F6FB, radio 18, un punto de color, el texto y el número grande en Outfit.
 * La activa lleva borde azul de 2 px y aria-pressed. Picarla otra vez no la apaga: para ver todo está «Todos».
 *
 * Props:
 *   tarjetas  [{ clave, texto, valor, punto: "neutro" | "info" | "aviso" | "exito" | "error" }]
 *   activa    clave de la tarjeta elegida.
 *   alElegir  (clave) => void
 *   etiqueta  aria-label del grupo («Filtrar por estado»).
 */
export default function TarjetasFiltro({ tarjetas = [], activa = null, alElegir, etiqueta = "Filtrar", className = "" }) {
  return (
    <div role="group" aria-label={etiqueta} data-tarjetas-filtro
      className={cn("grid grid-cols-2 gap-2.5 sm:gap-3.5", tarjetas.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3", className)}>
      {tarjetas.map((t) => {
        const elegida = t.clave === activa;
        return (
          <button key={t.clave} type="button" aria-pressed={elegida} data-tarjeta-filtro={t.clave} onClick={() => alElegir?.(t.clave)}
            className={cn("flex min-w-0 flex-col items-start gap-1 rounded-[18px] border-2 bg-suave px-4 py-3 text-left transition-colors lg:px-[18px] lg:py-4",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              elegida ? "border-brand" : "border-transparent hover:border-borde-campo")}>
            <span className="flex min-w-0 items-center gap-2 text-boton font-semibold text-texto-apagado">
              <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", PUNTO[t.punto] ?? PUNTO.neutro)} />
              <span className="truncate">{t.texto}</span>
            </span>
            <span className="font-titulo text-[28px] font-bold leading-tight text-navy lg:text-[34px]" data-valor-tarjeta>{t.valor ?? "—"}</span>
          </button>
        );
      })}
    </div>
  );
}
