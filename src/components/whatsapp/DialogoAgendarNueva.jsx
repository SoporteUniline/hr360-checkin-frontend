"use client";

// «Agendar entrevista» (botón de Entrevistas, mockup aprobado por el dueño el 17/12/2026): paso 1 vacante y candidato
// (conversaciones de WhatsApp de esa vacante), paso 2 horario libre (mismo SelectorHorario que la ficha y el chat).
// Crea la cita con el mismo POST /citas que «Agendar aquí»; el agente manda la confirmación por WhatsApp.
// Candidatos sin WhatsApp (página o bolsa) llegan con la agenda universal (F3 del rediseño).
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fechaHoraCorta } from "@/lib/whatsapp/agenda.mjs";
import { mensajeErrorApi } from "@/lib/whatsapp/reglas.mjs";
import { nombreContacto } from "@/lib/whatsapp/telefono.mjs";
import { crearCita } from "./api";
import { SelectorHorario } from "./citas";
import { CLASE_ENTRADA, DIALOGO_PANTALLA_COMPLETA } from "./controles";
import { SelectorCandidatoVacante } from "./DialogoAgendarAqui";

const PASO = "rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold";

export default function DialogoAgendarNueva({ abierto, onCerrar, idEmpresa, vacantes = [], idVacanteInicial = "", hoy, onListo }) {
  const id = useId();
  const [paso, setPaso] = useState(1);
  const [idVacante, setIdVacante] = useState("");
  const [elegida, setElegida] = useState("");
  const [nombre, setNombre] = useState("");
  const [inicio, setInicio] = useState("");
  const [hayLibres, setHayLibres] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState("");
  useEffect(() => {
    if (abierto) {
      setPaso(1);
      setIdVacante(String(idVacanteInicial || ""));
      setElegida("");
      setNombre("");
      setInicio("");
      setAviso("");
    }
  }, [abierto, idVacanteInicial]);
  const vacante = vacantes.find((v) => String(v.id_vacante) === String(idVacante)) ?? null;
  const siguiente = () => {
    if (!idVacante) { setAviso("Elige la vacante."); return; }
    if (!elegida) { setAviso("Elige al candidato."); return; }
    setAviso("");
    setPaso(2);
  };
  const agendar = async () => {
    if (!inicio) { setAviso("Elige un horario."); return; }
    setGuardando(true);
    setAviso("");
    try {
      const r = await crearCita({ id_conversacion: Number(elegida), id_vacante: Number(idVacante), inicio });
      await onListo?.(r);
    } catch (e) {
      setAviso(mensajeErrorApi(e, "No se pudo agendar la entrevista."));
      if (e?.response?.status === 409) setInicio("");
    } finally {
      setGuardando(false);
    }
  };
  return (
    <Dialog open={abierto} onOpenChange={(v) => { if (!v && !guardando) onCerrar(); }}>
      <DialogContent className={`${DIALOGO_PANTALLA_COMPLETA} sm:max-w-xl ${paso === 2 ? "md:max-w-4xl" : ""}`} data-agendar-nueva>
        <DialogHeader className="border-b border-gray-200 px-5 pb-3 pt-[max(1rem,env(safe-area-inset-top))] pr-14 text-left">
          <DialogTitle>Agendar entrevista</DialogTitle>
          <DialogDescription>
            {paso === 1 ? "El agente le manda al candidato la confirmación por WhatsApp." : `${nombre} · ${vacante?.titulo || "vacante"}`}
          </DialogDescription>
          <ol className="m-0 flex list-none gap-2 p-0 pt-1" aria-label="Pasos">
            <li className={`${PASO} ${paso === 1 ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-800"}`} aria-current={paso === 1 ? "step" : undefined}>
              {paso === 1 ? "1 Candidato" : "✓ Candidato"}
            </li>
            <li className={`${PASO} ${paso === 2 ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-500"}`} aria-current={paso === 2 ? "step" : undefined}>2 Horario</li>
          </ol>
        </DialogHeader>
        <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto px-5 py-4">
          {paso === 1 ? (
            <>
              <label htmlFor={`${id}-vacante`} className="text-sm font-semibold text-gray-800">Vacante</label>
              <select id={`${id}-vacante`} value={idVacante} onChange={(e) => { setIdVacante(e.target.value); setElegida(""); setAviso(""); }}
                className={`${CLASE_ENTRADA} h-11 md:h-9`}>
                <option value="">Elige la vacante</option>
                {vacantes.map((v) => <option key={v.id_vacante} value={v.id_vacante}>{v.titulo}</option>)}
              </select>
              {idVacante ? (
                <SelectorCandidatoVacante idEmpresa={idEmpresa} idVacante={idVacante} valor={elegida}
                  onCambiar={(v, c) => { setElegida(v); setNombre(nombreContacto(c?.contacto)); setAviso(""); }} />
              ) : null}
              <p className="text-[12.5px] text-gray-500">
                ¿No aparece? Solo se puede agendar a quien escribió por WhatsApp a esta vacante. Para los de la página o la bolsa
                llegará con la agenda universal.
              </p>
            </>
          ) : (
            <SelectorHorario idVacante={idVacante} hoy={hoy} valor={inicio} onCambiar={(v) => { setInicio(v); setAviso(""); }}
              onEstado={setHayLibres} tituloVacante={vacante?.titulo || ""} idEmpresa={idEmpresa} />
          )}
        </div>
        <div className="grid gap-2 border-t border-gray-200 bg-white px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          {aviso ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-[13px] text-red-800">{aviso}</p> : null}
          <div className="flex items-center justify-end gap-2">
            {paso === 2 && inicio ? <span className="mr-auto hidden text-[13px] font-medium text-gray-700 sm:inline" data-horario-elegido>{fechaHoraCorta(inicio)}</span> : null}
            {paso === 1 ? (
              <>
                <Button type="button" variant="outline" onClick={onCerrar} className="min-h-11 flex-1 sm:flex-none md:min-h-9">Cancelar</Button>
                <Button type="button" onClick={siguiente} className="min-h-11 flex-1 sm:flex-none md:min-h-9">Siguiente</Button>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={() => { setPaso(1); setInicio(""); setAviso(""); }} disabled={guardando} className="min-h-11 flex-1 sm:flex-none md:min-h-9">Atrás</Button>
                <Button type="button" onClick={agendar} loading={guardando} disabled={!hayLibres && !inicio} className="min-h-11 flex-1 sm:flex-none md:min-h-9">Agendar</Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
