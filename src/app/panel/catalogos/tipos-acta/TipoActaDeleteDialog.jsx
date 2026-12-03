"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { VentanaChica } from "@/components/formulario";
import { ACTAS, RUTA_TIPOS_ACTA, mensajeServidor, textoActas } from "./rutas";

// Eliminar un tipo de acta. Solo se puede si ninguna acta lo usa (las actas son historial): con actas, la ventana lo
// explica (sin botón de eliminar) y manda a Actas administrativas. Si el servidor responde 409 (alguien levantó una
// mientras tanto), se muestra con cuántas.
export default function TipoActaDeleteDialog({ tipo, setTipo, alEliminar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [guardando, setGuardando] = useState(false);
  const [bloqueo, setBloqueo] = useState(null);

  useEffect(() => { setBloqueo(null); }, [tipo]);

  const actas = bloqueo ?? (Number(tipo?.usadas) || 0);
  const conActas = actas > 0;
  const cerrar = () => setTipo(null);

  const eliminar = async () => {
    if (conActas) return cerrar();
    setGuardando(true);
    try {
      await axios.delete(`${RUTA_TIPOS_ACTA}/${tipo.id_tipo_acta}`, { params: { id_empresa: tipo.id_empresa } });
      enqueueSnackbar("Tipo de acta eliminado correctamente", { variant: "success" });
      await alEliminar?.();
      cerrar();
    } catch (err) {
      if (err?.response?.status === 409) {
        setBloqueo(Number(err.response.data?.actas) || 1);
        await alEliminar?.();
      } else {
        enqueueSnackbar(mensajeServidor(err, "No se pudo eliminar el tipo de acta."), { variant: "error" });
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <VentanaChica
      abierta={Boolean(tipo)}
      alCambiar={(abierta) => { if (!abierta) cerrar(); }}
      titulo={conActas ? "No se puede eliminar" : "Eliminar tipo de acta"}
      alGuardar={eliminar}
      guardando={guardando}
      textoGuardar={conActas ? "Entendido" : "Eliminar"}
    >
      {conActas ? (
        <p className="m-0 text-[13px] text-slate-700" data-eliminar-bloqueado>
          El tipo <strong>«{tipo?.nombre_tipo}»</strong> está asignado a {textoActas(actas)}. Las actas son historial y no se
          quedan sin tipo: puedes cambiarle el nombre con Editar. Consulta las actas en{" "}
          <Link href={ACTAS} className="font-semibold text-brand underline-offset-2 hover:underline">Actas administrativas</Link>.
        </p>
      ) : (
        <p className="m-0 text-[13px] text-slate-700" data-eliminar-confirmar>
          ¿Eliminar el tipo de acta <strong>«{tipo?.nombre_tipo}»</strong>? Ya no aparecerá al levantar un acta. Esta acción no
          se puede deshacer.
        </p>
      )}
    </VentanaChica>
  );
}
