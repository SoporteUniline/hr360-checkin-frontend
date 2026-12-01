"use client";

// Video de un módulo (29/11/2026). Silenciado y en bucle; solo se descarga y reproduce cuando entra en pantalla, y se
// pausa al salir. Con «reducir movimiento» no arranca solo: muestra el póster y los controles.
import { useEffect, useRef, useState } from "react";

export default function VideoModulo({ src, poster, ancho, alto, etiqueta }) {
  const ref = useRef(null);
  const [quieto, setQuieto] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return undefined;
    const reducir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setQuieto(Boolean(reducir));
    if (reducir || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!v.getAttribute("src")) { v.setAttribute("src", src); v.load(); }
        v.play().catch(() => {});
      } else if (!v.paused) v.pause();
    }, { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, [src]);

  return (
    <video ref={ref} poster={poster} width={ancho} height={alto} muted loop playsInline preload="none"
      controls={quieto} aria-label={etiqueta} {...(quieto ? { src } : {})} />
  );
}
