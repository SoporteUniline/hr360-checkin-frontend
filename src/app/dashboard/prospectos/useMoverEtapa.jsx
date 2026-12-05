"use client";

// Cambiar de etapa (tablero, menú «Mover a…» y ficha). Si el cambio pide algo (motivo de Perdido o mensualidad de
// Ganado con comisión de porcentaje) abre la ventana; si el servidor lo pide de todos modos, también.
import { useCallback, useState } from "react";
import { enqueueSnackbar } from "notistack";
import { pedir } from "@/lib/ventas/api";
import { NOMBRE_ETAPA, pideAlMover } from "@/lib/ventas/reglas.mjs";
import { VentanaEtapa } from "./piezas";

export function useMoverEtapa({ partners = [], alCambiar }) {
  const [pendiente, setPendiente] = useState(null); // { prospecto, etapa, pide }
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const enviar = useCallback(async (prospecto, etapa, extra = {}) => {
    setEnviando(true);
    setError("");
    try {
      const r = await pedir(`/checador/ventas/prospectos/${prospecto.id}/etapa`, { metodo: "POST", cuerpo: { etapa, ...extra } });
      setPendiente(null);
      const nota = r.seguimientos ? ` Se crearon ${r.seguimientos} seguimientos.` : r.comisiones ? ` Comisión programada (${r.comisiones}).` : "";
      enqueueSnackbar(`${prospecto.empresa || prospecto.nombre} pasó a ${NOMBRE_ETAPA[etapa]}.${nota}`, { variant: "success" });
      await alCambiar?.(prospecto, etapa);
    } catch (e) {
      const campo = e.datos?.campo;
      if (campo === "motivo_perdido" || campo === "monto_mensual") {
        setPendiente({ prospecto, etapa, pide: campo === "motivo_perdido" ? "motivo" : "monto" });
        setError(e.message);
      } else {
        enqueueSnackbar(e.message, { variant: "error" });
        setPendiente(null);
      }
    } finally {
      setEnviando(false);
    }
  }, [alCambiar]);

  const mover = useCallback((prospecto, etapa) => {
    if (!prospecto || !etapa || prospecto.etapa === etapa) return;
    const pide = pideAlMover(prospecto, etapa, partners);
    if (pide) { setError(""); setPendiente({ prospecto, etapa, pide }); return; }
    enviar(prospecto, etapa);
  }, [partners, enviar]);

  const ventana = pendiente ? (
    <VentanaEtapa
      key={`${pendiente.prospecto.id}-${pendiente.etapa}-${pendiente.pide}`}
      prospecto={pendiente.prospecto}
      etapa={pendiente.etapa}
      pide={pendiente.pide}
      enviando={enviando}
      error={error}
      onCancelar={() => { setPendiente(null); setError(""); }}
      onConfirmar={(extra) => enviar(pendiente.prospecto, pendiente.etapa, extra)}
    />
  ) : null;
  return { mover, ventana, enviando };
}
