"use client";

import { useState } from "react";
import { useSnackbar } from "notistack";
import { categoriasApi } from "@/lib/expedienteApi";
import { VentanaChica } from "@/components/formulario";
import { mensajeServidor } from "./rutas";

// Eliminar una categoría del expediente: lo mismo que el bote de «Configurar categorías» del expediente. El servidor la
// da de baja (queda Inactiva): ya no se ofrece al subir documentos y los documentos que ya la tienen no se borran. Se
// puede volver a activar. Las de sistema no se eliminan (no se ofrece; el servidor responde 400).
// (03/12/2026) Dice cuántos documentos la usan (campo `documentos` de la lista); eliminar sigue igual (no se bloquea).
const textoDocumentos = (n) => `${n} ${n === 1 ? "documento" : "documentos"}`;
export default function CategoriaExpedienteDeleteDialog({ categoria, setCategoria, alEliminar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [guardando, setGuardando] = useState(false);
  const cerrar = () => setCategoria(null);

  const eliminar = async () => {
    setGuardando(true);
    try {
      await categoriasApi.eliminar(categoria.id);
      enqueueSnackbar("Categoría eliminada (quedó inactiva)", { variant: "success" });
      await alEliminar?.();
      cerrar();
    } catch (err) {
      enqueueSnackbar(mensajeServidor(err, "No se pudo eliminar la categoría."), { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <VentanaChica
      abierta={Boolean(categoria)}
      alCambiar={(abierta) => { if (!abierta) cerrar(); }}
      titulo="Eliminar categoría"
      alGuardar={eliminar}
      guardando={guardando}
      textoGuardar="Eliminar"
    >
      <p className="m-0 text-[13px] text-slate-700" data-eliminar-confirmar>
        ¿Eliminar la categoría <strong>«{categoria?.nombre}»</strong>? Ya no aparecerá al subir documentos al expediente. Los
        documentos que ya están en ella no se borran y puedes volver a activarla cuando quieras.
      </p>
      {categoria?.documentos != null ? (
        <p className="m-0 text-[13px] text-slate-700" data-eliminar-documentos={Number(categoria.documentos) || 0}>
          {Number(categoria.documentos)
            ? <>La usan <strong>{textoDocumentos(Number(categoria.documentos))}</strong> en los expedientes; se quedan con esta categoría.</>
            : "Ningún documento la usa."}
        </p>
      ) : null}
    </VentanaChica>
  );
}
