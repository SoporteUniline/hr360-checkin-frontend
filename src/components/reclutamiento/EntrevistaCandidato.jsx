"use client";

// Entrevista (cita) desde la ficha del candidato (17/12/2026, pedido del dueño: «no solo desde el chat se agenda,
// también desde ahí»). Reusa la tarjeta y los diálogos del chat (CitaChat) con la conversación de WhatsApp del
// candidato: mismas acciones (Agendar · Mover · Cancelar · Asistió / No asistió · Confirmar) y mismo API (/citas).
// Solo aplica a quien llegó por WhatsApp: la cita va ligada a su conversación porque la confirmación le llega por ahí.
import { useState } from "react";
import useSWR from "swr";
import { CalendarPlus, Download, FileText } from "lucide-react";
import { useSnackbar } from "notistack";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import CitaChat from "@/components/whatsapp/CitaChat";
import { bajar } from "@/components/whatsapp/CamposEntrevista";
import { obtener, rutaConversacion } from "@/components/whatsapp/api";
import { citasDelChat } from "@/lib/whatsapp/adjuntos.mjs";
import { hoyMx } from "@/lib/whatsapp/agenda.mjs";

const AVISOS = {
  agendar: "Entrevista agendada. El agente le manda la confirmación por WhatsApp.",
  mover: "Entrevista movida. El agente le avisa del cambio por WhatsApp.",
  cancelar: "Entrevista cancelada.",
  confirmar: "Entrevista confirmada.",
  asistio: "Asistencia registrada.",
  no_asistio: "Quedó registrado que no asistió.",
};

// Archivos que el candidato subió con el formulario de la entrevista de WhatsApp (INE, comprobante…). Se descargan con la
// sesión (mismo camino que el chat: GET /conversaciones/:id/archivos/:idPregunta); nunca hay un enlace público.
function ArchivosWhatsapp({ campos }) {
  const { enqueueSnackbar } = useSnackbar();
  const archivos = campos.filter((c) => c.archivo);
  if (!archivos.length) return null;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white px-5 py-4" data-archivos-whatsapp="">
      <h3 className="m-0 text-[15px] font-semibold text-slate-900">Archivos que mandó por WhatsApp</h3>
      <ul className="mt-2 grid gap-1">
        {archivos.map((c) => (
          <li key={c.id} className="flex min-w-0 flex-wrap items-center gap-x-2 text-[13px]">
            <span className="text-slate-500">{c.texto}:</span>
            <button type="button" data-archivo-campo={c.id}
              onClick={() => bajar(c.archivo).catch(() => enqueueSnackbar("No se pudo descargar el archivo.", { variant: "error" }))}
              className="inline-flex min-h-11 min-w-0 items-center gap-1.5 font-semibold text-blue-700 underline underline-offset-2 md:min-h-8">
              <FileText className="size-4 shrink-0" aria-hidden="true" />
              <span className="[overflow-wrap:anywhere]">{c.archivo.nombre}</span>
              <Download className="size-3.5 shrink-0" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Devuelve el botón «Agendar entrevista» (para el encabezado de la ficha), la tarjeta «Entrevista» y los archivos.
export function useEntrevistaCandidato(idConversacion) {
  const { enqueueSnackbar } = useSnackbar();
  const [dialogo, setDialogo] = useState("");
  const { data: hilo, mutate } = useSWR(idConversacion ? rutaConversacion(idConversacion) : null, obtener, {
    revalidateOnFocus: false,
  });
  const conversacion = hilo?.conversacion ?? null;
  if (!conversacion) return { boton: null, tarjeta: null, archivos: null };
  const { activa, ultima } = citasDelChat(hilo);
  const puedeAgendar = !activa && !!conversacion.vacante?.id_vacante;
  const alCambiar = async (accion) => {
    await mutate();
    if (AVISOS[accion]) enqueueSnackbar(AVISOS[accion], { variant: "success", autoHideDuration: 4000 });
  };
  return {
    boton: puedeAgendar ? (
      <BotonTexto accion="crear" etiqueta="Agendar entrevista" Icono={CalendarPlus} variante="primario"
        onClick={() => setDialogo("agendar")} data-agendar-entrevista="" />
    ) : null,
    archivos: <ArchivosWhatsapp campos={hilo?.entrevista?.campos ?? []} />,
    tarjeta: (
      <div className="overflow-hidden rounded-2xl border border-slate-200" data-entrevista-candidato="">
        <CitaChat conversacion={conversacion} activa={activa} ultima={ultima} hoy={hoyMx(new Date())} onCambio={alCambiar}
          enFicha dialogo={dialogo} onDialogo={setDialogo} />
      </div>
    ),
  };
}
