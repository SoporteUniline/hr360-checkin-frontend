"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Pestañas de la ficha del empleado, ESTILO ADAMIA (29/11/2026; las mismas del detalle del contrato y de Nómina): una
 * fila de pestañas con línea azul de 3 px bajo la elegida, texto 600/700 y, si una pestaña tiene datos que corregir, un
 * círculo ROJO con cuántos (y «tiene N datos que corregir» para el lector de pantalla). En celular la fila se desplaza a
 * lo ancho sin mover la página y la pestaña elegida se acomoda a la vista. Teclado: ← → entre pestañas (role="tablist").
 *
 * Props: pestanas [{ clave, texto, icono? }], actual, errores { clave: n }, alElegir(clave), idPanel(clave) → id del panel.
 */
export default function PestanasFicha({ pestanas, actual, errores = {}, alElegir, idPanel = (c) => `panel-ficha-${c}`, className = "" }) {
  const fila = useRef(null);
  useEffect(() => {
    const boton = fila.current?.querySelector(`[data-pestana="${actual}"]`);
    if (boton && fila.current.scrollWidth > fila.current.clientWidth) boton.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [actual]);
  const mover = (e) => {
    const i = pestanas.findIndex((p) => p.clave === actual);
    const j = e.key === "ArrowRight" ? (i + 1) % pestanas.length : e.key === "ArrowLeft" ? (i - 1 + pestanas.length) % pestanas.length : null;
    if (j == null) return;
    e.preventDefault();
    alElegir(pestanas[j].clave);
    document.getElementById(`pestana-ficha-${pestanas[j].clave}`)?.focus();
  };
  return (
    <div ref={fila} role="tablist" aria-label="Secciones de la ficha" onKeyDown={mover} data-pestanas-ficha
      className={cn("flex min-w-0 max-w-full gap-1 overflow-x-auto overscroll-x-contain border-b border-borde [scrollbar-width:thin]", className)}>
      {pestanas.map((p) => {
        const n = errores[p.clave] ?? 0;
        const Icono = p.icono;
        const elegida = actual === p.clave;
        return (
          <button key={p.clave} id={`pestana-ficha-${p.clave}`} type="button" role="tab" aria-selected={elegida} aria-controls={idPanel(p.clave)}
            tabIndex={elegida ? 0 : -1} onClick={() => alElegir(p.clave)} data-pestana={p.clave} data-con-error={n ? "" : undefined}
            className={cn("flex h-[50px] shrink-0 items-center gap-2 whitespace-nowrap border-b-[3px] px-3.5 text-boton",
              elegida ? "border-brand font-bold text-seleccion-texto" : "border-transparent font-semibold text-texto-apagado hover:text-texto",
              n && !elegida && "text-peligro-texto")}>
            {Icono ? <Icono className="size-[18px] shrink-0" aria-hidden="true" /> : null}
            {p.texto}
            {n ? (
              <span data-error-pestana={p.clave} data-chico className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-peligro px-1.5 text-[15px] font-bold leading-none text-white">
                {n}<span className="sr-only"> {n === 1 ? "dato que corregir" : "datos que corregir"}</span>
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
