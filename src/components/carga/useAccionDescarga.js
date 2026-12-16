"use client";

// (16/12/2026, INC descargas cortadas) Una acción que descarga código al pulsarla (Exportar a Excel, Descargar PDF…):
// el botón dice «Preparando…» mientras tanto, no se puede pulsar dos veces y, si el código no llega, el mensaje claro
// queda EN EL LUGAR de la acción («No se pudo preparar el Excel. Revisa tu conexión y vuelve a intentarlo.») y el botón
// vuelve a servir. El resto de la pantalla y lo capturado no se tocan. Solo para descargas: no la uses para guardar.
import { useCallback, useRef, useState } from "react";
import { mensajeDeAccion } from "@/lib/cargaSegura.mjs";

export function useAccionDescarga() {
  const [ocupada, setOcupada] = useState(null); // clave de la acción en curso
  const [error, setError] = useState(null); // { clave, mensaje }
  const enCurso = useRef(false);
  const ejecutar = useCallback(async (clave, accion, porDefecto = "No se pudo preparar el archivo. Vuelve a intentarlo.") => {
    if (enCurso.current) return;
    enCurso.current = true;
    setOcupada(clave);
    setError(null);
    try {
      await accion();
    } catch (e) {
      console.error(e);
      setError({ clave, mensaje: mensajeDeAccion(e, porDefecto) });
    } finally {
      enCurso.current = false;
      setOcupada(null);
    }
  }, []);
  const limpiar = useCallback(() => setError(null), []);
  return { ocupada, error, ejecutar, limpiar };
}
