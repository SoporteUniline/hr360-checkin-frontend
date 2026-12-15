"use client";

// «No contactar» (ficha y menú «⋯» de la lista): marcarlo pide el motivo (opcional) en una VentanaChica; quitarlo es
// directo. Misma llamada de siempre: PATCH /checador/ventas/prospectos/:id { no_contactar, no_contactar_motivo }.
import { useCallback, useState } from "react";
import { enqueueSnackbar } from "notistack";
import { pedir } from "@/lib/ventas/api";
import { VentanaNoContactar } from "./piezas";

export function useNoContactar({ alCambiar }) {
  const [pendiente, setPendiente] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = useCallback(async (prospecto, valor, motivo = null) => {
    setEnviando(true);
    try {
      await pedir(`/checador/ventas/prospectos/${prospecto.id}`, { metodo: "PATCH", cuerpo: { no_contactar: valor, ...(valor ? { no_contactar_motivo: motivo || null } : {}) } });
      enqueueSnackbar(valor ? "Marcado «No contactar»." : "Se quitó «No contactar».", { variant: "success" });
      setPendiente(null);
      await alCambiar?.(prospecto, valor);
    } catch (err) {
      enqueueSnackbar(err.message, { variant: "error" });
    } finally {
      setEnviando(false);
    }
  }, [alCambiar]);

  const cambiar = useCallback((prospecto, valor) => {
    if (valor) setPendiente(prospecto);
    else enviar(prospecto, false);
  }, [enviar]);

  const ventana = pendiente ? (
    <VentanaNoContactar key={pendiente.id} prospecto={pendiente} enviando={enviando}
      onCancelar={() => setPendiente(null)} onConfirmar={(motivo) => enviar(pendiente, true, motivo)} />
  ) : null;
  return { cambiar, ventana };
}
