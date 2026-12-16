"use client";

// (16/12/2026, incidente «ChunkLoadError»: docs/incidentes/INC-descargas-cortadas-app.md) Red de seguridad: si una acción
// (Exportar, Descargar PDF, Imprimir…) no pudo descargar su código y la pantalla no mostró el error en su lugar, aquí
// sale el mensaje claro en vez de quedarse callada. No recarga ni toca la pantalla: lo capturado sigue igual.
// Las pantallas que muestran el error en su lugar lo atrapan antes y esto no aparece.
import { useEffect, useState } from "react";
import { ErrorCarga, TIPOS_CARGA, clasificarErrorCarga, esErrorDeCarga, instalarReintentoDeChunks, mensajeDeAccion, registrarCarga } from "@/lib/cargaSegura.mjs";

// Reintento (0.5 s, 1.5 s, 4 s) de cualquier archivo de código que webpack pida, desde que carga la aplicación: así una
// descarga cortada de una pantalla se reintenta ANTES de que React la dé por perdida. Solo descargas de código.
/* global __webpack_require__ */
if (typeof window !== "undefined" && typeof __webpack_require__ === "function") {
  const instalado = instalarReintentoDeChunks(__webpack_require__, {
    // Sin red al momento → sin_red; lo demás se registra como archivo cortado (la sonda de versión la hace la pantalla
    // o la acción que muestra el error).
    alResultado: ({ resultado, intentos, error }) => registrarCarga({
      tipo: clasificarErrorCarga(error ?? {}, { enLinea: navigator.onLine }) === TIPOS_CARGA.SIN_RED ? TIPOS_CARGA.SIN_RED : TIPOS_CARGA.CORTADO,
      resultado: `codigo_${resultado}`, intentos,
    }),
  });
  if (instalado) globalThis.__adamiaReintentoChunks = true;
}

export default function AvisoCargaFallida() {
  const [mensaje, setMensaje] = useState(null);
  useEffect(() => {
    const alRechazo = (e) => {
      const r = e.reason;
      if (!(r instanceof ErrorCarga) && !esErrorDeCarga(r)) return;
      e.preventDefault();
      setMensaje(mensajeDeAccion(r));
    };
    window.addEventListener("unhandledrejection", alRechazo);
    return () => window.removeEventListener("unhandledrejection", alRechazo);
  }, []);
  if (!mensaje) return null;
  return (
    <div role="alert" data-aviso-carga className="fixed inset-x-4 bottom-4 z-[60] mx-auto flex max-w-xl flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-[15px] text-slate-800 shadow-lg">
      <p className="min-w-0 flex-1">{mensaje}</p>
      <button type="button" className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 font-semibold" onClick={() => setMensaje(null)}>Cerrar</button>
    </div>
  );
}
