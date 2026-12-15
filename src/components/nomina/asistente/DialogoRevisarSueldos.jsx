"use client";

// (05/12/2026) «Revisar sueldos» dentro de la nómina, en una ventana: antes el botón llevaba a otra pantalla y se perdía la
// nómina que se estaba armando. Es el mismo contenido de /panel/contratos/revisar-sueldos (components/contratos/
// RevisarSueldos.jsx: mismas decisiones y mismos endpoints); al cerrar se sigue en el mismo paso con las mismas fechas.
import RevisarSueldos from "@/components/contratos/RevisarSueldos";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";

export default function DialogoRevisarSueldos({ idEmpresa, volver, alCerrar, alResolver }) {
  return (
    <Dialog open onOpenChange={(v) => !v && alCerrar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[min(1040px,96vw)]" data-dialogo-revisar-sueldos>
        <DialogHeader>
          <DialogTitle>Revisar sueldos</DialogTitle>
          <DialogDescription>Decide aquí cuál sueldo es el correcto. Al cerrar sigues en la nueva nómina, en el mismo paso y con las mismas fechas.</DialogDescription>
        </DialogHeader>
        <RevisarSueldos idEmpresa={idEmpresa} alResolver={alResolver} volver={volver} />
        <DialogFooter>
          <BotonTexto variante="primario" Icono={false} onClick={alCerrar} data-listo-sueldos>Listo, seguir con la nómina</BotonTexto>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
