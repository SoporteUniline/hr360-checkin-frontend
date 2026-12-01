"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Pestañas del formulario del empleado. (01/12/2026, estándar de editar; docs/estandar-editar.md) Se ven como PestanasFicha
 * de la ficha (src/components/ficha/estandar/Ficha.jsx): 14 px, subrayado azul de 2 px bajo la elegida, sin íconos; si
 * una pestaña tiene datos que corregir lleva un círculo ROJO con cuántos (y «tiene N datos que corregir» para el lector
 * de pantalla). Se queda este componente (y no el de la ficha) por lo que el formulario necesita: errores por pestaña,
 * aria-controls a cada panel y el teclado. En celular la fila se desplaza a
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
      className={cn("flex min-w-0 max-w-full gap-1 overflow-x-auto overscroll-x-contain border-b border-slate-200 [scrollbar-width:none]", className)}>
      {pestanas.map((p) => {
        const n = errores[p.clave] ?? 0;
        const elegida = actual === p.clave;
        return (
          <button key={p.clave} id={`pestana-ficha-${p.clave}`} type="button" role="tab" aria-selected={elegida} aria-controls={idPanel(p.clave)}
            tabIndex={elegida ? 0 : -1} onClick={() => alElegir(p.clave)} data-pestana={p.clave} data-con-error={n ? "" : undefined}
            className={cn("-mb-px flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[14px] transition-colors",
              elegida ? "border-[#2563eb] font-semibold text-[#2563eb]" : "border-transparent text-slate-500 hover:text-slate-900",
              n && !elegida && "text-red-600")}>
            {p.texto}
            {n ? (
              <span data-error-pestana={p.clave} data-chico className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11.5px] font-bold leading-none text-white">
                {n}<span className="sr-only"> {n === 1 ? "dato que corregir" : "datos que corregir"}</span>
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
