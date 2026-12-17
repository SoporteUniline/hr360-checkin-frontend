"use client";

// «Ver CV» de la ficha del candidato (R1, 17/12/2026). Pide el CV al panel con la sesión (GET …/postulaciones/:id/cv) y lo
// abre en otra pestaña (un PDF se ve ahí; otro formato se descarga). La pestaña se abre en el clic para que el navegador
// no la bloquee y luego recibe el archivo. La URL de almacenamiento nunca llega al navegador.
import { useState } from "react";
import { FileText } from "lucide-react";
import { useSnackbar } from "notistack";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { obtenerCv } from "@/lib/reclutamiento/api";
import { mensajeError } from "@/lib/reclutamiento/adaptador.mjs";

export default function BotonVerCv({ idPostulacion, nombre = "" }) {
  const { enqueueSnackbar } = useSnackbar();
  const [abriendo, setAbriendo] = useState(false);
  const abrir = async () => {
    const pestana = window.open("", "_blank");
    setAbriendo(true);
    try {
      const blob = await obtenerCv(idPostulacion);
      const url = URL.createObjectURL(blob);
      if (pestana && !pestana.closed) pestana.location.href = url;
      else {
        // Sin pestaña (bloqueada): se descarga aquí mismo.
        const a = document.createElement("a");
        a.href = url;
        a.download = `CV ${nombre || "candidato"}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      pestana?.close();
      enqueueSnackbar(mensajeError(e, "No se pudo abrir el currículum."), { variant: "error", autoHideDuration: 6000 });
    } finally {
      setAbriendo(false);
    }
  };
  return (
    <BotonTexto accion="ver" etiqueta={abriendo ? "Abriendo CV…" : "Ver CV"} Icono={FileText} variante="secundario" onClick={abrir}
      disabled={abriendo} data-ver-cv="" />
  );
}
