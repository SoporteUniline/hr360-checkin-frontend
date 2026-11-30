"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * La barra de «Guardar y ver empleado» SIEMPRE A LA VISTA (29/11/2026, pedido del dueño: «el botón de guardar está
 * siempre visible desde cualquier pestaña»). La barra de los formularios en página es `sticky bottom-0`, pero el <main>
 * del panel (src/components/ui/sidebar) lleva overflow-hidden y no es él quien se desplaza, así que no se pega: en el
 * contrato hay que bajar hasta el final para verla. Aquí se fija a la ventana (position: fixed) con el mismo ancho y la
 * misma orilla izquierda que la página (se miden con ResizeObserver: cambian al plegar el menú lateral o al girar el
 * celular), y un hueco del mismo alto al final de la página para que no tape el último campo. No se tocó el <main> del
 * panel para no cambiar todas las pantallas.
 */
export default function BarraFijaFicha({ children }) {
  const hueco = useRef(null);
  const barra = useRef(null);
  const [medida, setMedida] = useState(null); // { left, width, alto }
  useLayoutEffect(() => {
    const medir = () => {
      const h = hueco.current?.getBoundingClientRect();
      const alto = barra.current?.getBoundingClientRect().height ?? 0;
      if (!h) return;
      setMedida((m) => (m && m.left === h.left && m.width === h.width && m.alto === alto ? m : { left: h.left, width: h.width, alto }));
    };
    medir();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(medir) : null;
    if (ro) {
      if (hueco.current) ro.observe(hueco.current);
      if (barra.current) ro.observe(barra.current);
    }
    window.addEventListener("resize", medir);
    return () => { ro?.disconnect(); window.removeEventListener("resize", medir); };
  }, []);
  return (
    <>
      <div ref={hueco} aria-hidden="true" data-hueco-barra style={{ height: medida ? medida.alto : 0 }} />
      <div ref={barra} data-barra-fija className="z-30 [&_[data-barra-formulario]]:static"
        style={medida ? { position: "fixed", bottom: 0, left: medida.left, width: medida.width } : undefined}>
        {children}
      </div>
    </>
  );
}
