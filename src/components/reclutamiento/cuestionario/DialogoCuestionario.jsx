"use client";

// Cuestionario de una vacante en diálogo (OT-004 · F2b): WhatsApp › Enlaces de vacantes lo abre en lugar del editor
// «Entrevista» de antes. Pantalla completa en teléfono. Mismo componente que la ficha de la vacante.
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DIALOGO_PANTALLA_COMPLETA } from "@/components/whatsapp/controles";
import CuestionarioVacante from "./CuestionarioVacante";

export default function DialogoCuestionario({ abierto, onCambiar, idVacante, titulo, empresa, vacantes = [] }) {
  return (
    <Dialog open={abierto} onOpenChange={onCambiar}>
      <DialogContent className={`${DIALOGO_PANTALLA_COMPLETA} sm:max-w-4xl`} data-dialogo-cuestionario="">
        <DialogHeader className="border-b border-gray-200 px-4 py-3 pr-14 text-left">
          <DialogTitle>Cuestionario · {titulo}</DialogTitle>
          <DialogDescription>Las preguntas marcadas para WhatsApp son las que hace el asistente.</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {abierto && idVacante ? <CuestionarioVacante idVacante={idVacante} empresa={empresa} vacantes={vacantes} /> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
