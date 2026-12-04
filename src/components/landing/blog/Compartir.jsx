"use client";

// Botones para compartir un artículo del blog: WhatsApp, LinkedIn y copiar el enlace (docs/blog-automatico.md).
import { useState } from "react";
import { enlacesCompartir } from "@/lib/blog/publico.mjs";

export default function Compartir({ url, titulo }) {
  const [copiado, setCopiado] = useState(false);
  const e = enlacesCompartir(url, titulo);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      window.prompt("Copia el enlace:", url);
    }
  };
  return (
    <div className="compartir" role="group" aria-label="Compartir este artículo">
      <span>Compartir:</span>
      <a href={e.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a href={e.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
      <button type="button" onClick={copiar} aria-live="polite">{copiado ? "Enlace copiado" : "Copiar enlace"}</button>
    </div>
  );
}
