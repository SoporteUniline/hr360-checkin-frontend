"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * La barra de «Guardar y ver empleado» SIEMPRE A LA VISTA (29/11/2026, pedido del dueño: «el botón de guardar está
 * siempre visible desde cualquier pestaña»). La barra de los formularios en página es `sticky bottom-0`, pero el <main>
 * del panel (src/components/ui/sidebar) lleva overflow-hidden y no es él quien se desplaza, así que no se pega. No se
 * tocó el <main> del panel para no cambiar todas las pantallas.
 * (01/12/2026, homologación de formularios; docs/estandar-editar.md) Como los demás formularios, la hoja mide lo que su
 * contenido: la barra va EN SU LUGAR, justo después del último campo, y solo se fija abajo de la ventana (position:
 * fixed, con el ancho y la orilla izquierda de la página) cuando ese lugar queda debajo de la pantalla, es decir, cuando
 * el formulario es más alto que la pantalla. El hueco del mismo alto se queda siempre en su lugar, así nada brinca ni la
 * barra tapa el último campo. Se vuelve a medir al desplazarse, al cambiar el tamaño de la ventana o de la página
 * (cambiar de pestaña, plegar el menú lateral, girar el celular).
 */
export default function BarraFijaFicha({ children }) {
  const hueco = useRef(null);
  const barra = useRef(null);
  const [medida, setMedida] = useState(null); // { left, width, alto, fija }
  useLayoutEffect(() => {
    const medir = () => {
      const h = hueco.current?.getBoundingClientRect();
      const alto = barra.current?.getBoundingClientRect().height ?? 0;
      if (!h) return;
      // Su lugar natural: el hueco. Si su orilla de abajo queda fuera de la pantalla, la barra se fija abajo.
      const fija = h.top + alto > window.innerHeight + 0.5;
      setMedida((m) => (m && m.left === h.left && m.width === h.width && m.alto === alto && m.fija === fija ? m : { left: h.left, width: h.width, alto, fija }));
    };
    medir();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(medir) : null;
    if (ro) {
      if (hueco.current) ro.observe(hueco.current);
      if (barra.current) ro.observe(barra.current);
      // El alto de la página cambia al cambiar de pestaña o al abrir un contacto: también mueve el lugar de la barra.
      const pagina = hueco.current?.parentElement;
      if (pagina) ro.observe(pagina);
    }
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, { passive: true, capture: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", medir, { capture: true });
    };
  }, []);
  return (
    <div ref={hueco} data-hueco-barra data-barra-fija-activa={medida?.fija ? "" : undefined} style={{ height: medida ? medida.alto : undefined }}>
      <div ref={barra} data-barra-fija className="z-30 [&_[data-barra-formulario]]:static"
        style={medida?.fija ? { position: "fixed", bottom: 0, left: medida.left, width: medida.width } : undefined}>
        {children}
      </div>
    </div>
  );
}
