"use client";

// Lee la lista pública de precios (GET /checador/precios/publico, sin sesión). Mientras carga o si falla, regresa los
// precios de hoy ($60 / $15): Contratar, el cotizador y /precios nunca se quedan sin precio. (03/12/2026)
import { useEffect, useState } from "react";
import axios from "@/lib/axios";
import { PRECIOS_OMISION, RUTA_PUBLICA, normalizarPublico } from "./precios.mjs";

export default function usePreciosPublicos() {
  const [estado, setEstado] = useState({ precios: { ...PRECIOS_OMISION }, cargando: true, delServidor: false });
  useEffect(() => {
    let vivo = true;
    axios.get(RUTA_PUBLICA, { timeout: 8000 })
      .then((r) => { if (vivo) setEstado({ precios: normalizarPublico(r?.data), cargando: false, delServidor: true }); })
      .catch(() => { if (vivo) setEstado({ precios: { ...PRECIOS_OMISION }, cargando: false, delServidor: false }); });
    return () => { vivo = false; };
  }, []);
  return estado;
}
