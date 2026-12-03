"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { VentanaChica } from "@/components/formulario";
import { BIBLIOTECA, RUTA_CATEGORIAS } from "./rutas";

// Eliminar una categoría de documentos. Solo se puede si ningún documento la usa: con documentos, la ventana lo explica
// (sin botón de eliminar) y manda a la biblioteca para moverlos. Si el servidor responde 409 (alguien subió uno mientras
// tanto), se muestra su mensaje con cuántos tiene.
const textoDocumentos = (n) => `${n} ${n === 1 ? "documento" : "documentos"}`;

export default function CategoriaDocumentoDeleteDialog({ categoria, setCategoria, alEliminar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [guardando, setGuardando] = useState(false);
  const [bloqueo, setBloqueo] = useState(null);

  useEffect(() => { setBloqueo(null); }, [categoria]);

  const documentos = bloqueo ?? (Number(categoria?.documentos) || 0);
  const conDocumentos = documentos > 0;
  const cerrar = () => setCategoria(null);

  const eliminar = async () => {
    if (conDocumentos) return cerrar();
    setGuardando(true);
    try {
      await axios.delete(`${RUTA_CATEGORIAS}/${categoria.id_categoria}`);
      enqueueSnackbar("Categoría eliminada correctamente", { variant: "success" });
      await alEliminar?.();
      cerrar();
    } catch (err) {
      if (err?.response?.status === 409) {
        setBloqueo(Number(err.response.data?.documentos) || 1);
        await alEliminar?.();
      } else {
        enqueueSnackbar(err?.response?.data?.error || "No se pudo eliminar la categoría.", { variant: "error" });
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <VentanaChica
      abierta={Boolean(categoria)}
      alCambiar={(abierta) => { if (!abierta) cerrar(); }}
      titulo={conDocumentos ? "No se puede eliminar" : "Eliminar categoría"}
      alGuardar={eliminar}
      guardando={guardando}
      textoGuardar={conDocumentos ? "Entendido" : "Eliminar"}
    >
      {conDocumentos ? (
        <div className="space-y-2 text-[13px] text-slate-700" data-eliminar-bloqueado>
          <p className="m-0">
            La categoría <strong>«{categoria?.nombre}»</strong> tiene {textoDocumentos(documentos)}. Para eliminarla, primero
            cámbialos a otra categoría (Editar en cada documento) o elimínalos en la{" "}
            <Link href={BIBLIOTECA} className="font-semibold text-brand underline-offset-2 hover:underline">Biblioteca documental</Link>.
          </p>
        </div>
      ) : (
        <p className="m-0 text-[13px] text-slate-700" data-eliminar-confirmar>
          ¿Eliminar la categoría <strong>«{categoria?.nombre}»</strong>? Ya no aparecerá en la biblioteca. Esta acción no se
          puede deshacer.
        </p>
      )}
    </VentanaChica>
  );
}
