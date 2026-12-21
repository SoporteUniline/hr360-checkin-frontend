"use client";
// (19/12/2026, INC-NOMINA-CFDI-001) Una nómina con recibos fiscales (CFDI) vigentes, en cancelación ante el SAT o sin
// confirmar no se puede cancelar: el SAT los seguiría teniendo vivos. Este aviso dice cuántos hay en cada estado y lleva a
// Timbrado de ESA nómina para revisarlos. La cuenta viene del backend (409 CFDI_VIGENTES o el `cfdi` del detalle).
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const FILAS = [
  ["vigentes", "Vigentes"],
  ["en_cancelacion", "Cancelación en proceso"],
  ["cancelados", "Cancelados"],
];

export default function AvisoCfdiVigentes({ cfdi, idPeriodo, alCerrar }) {
  const filas = [...FILAS, ...(cfdi?.sin_confirmar ? [["sin_confirmar", "Sin confirmar"]] : [])];
  return (
    <Dialog open={Boolean(cfdi)} onOpenChange={(v) => !v && alCerrar()}>
      <DialogContent className="sm:max-w-md" data-aviso-cfdi>
        <DialogHeader>
          <DialogTitle>No puedes cancelar esta nómina</DialogTitle>
          <DialogDescription>Esta nómina tiene recibos fiscales pendientes de cancelación ante el SAT.</DialogDescription>
        </DialogHeader>
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-[13px] text-gray-600">
              <tr><th className="px-3 py-2 font-medium">Estado</th><th className="px-3 py-2 text-right font-medium">Recibos</th></tr>
            </thead>
            <tbody>
              {filas.map(([clave, texto]) => (
                <tr key={clave} className="border-t border-gray-100" data-fila-cfdi={clave}>
                  <td className="px-3 py-2 text-gray-800">{texto}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-gray-900">{Number(cfdi?.[clave] ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {cfdi?.sin_confirmar ? (
          <p className="text-[13px] text-gray-600">«Sin confirmar»: se están timbrando o no se pudo saber su estado con el SAT. Revísalos en Timbrado y vuelve a intentarlo.</p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={alCerrar}>Cerrar</Button>
          <Button asChild><Link href={`/panel/nomina/${idPeriodo}/timbrado`} data-revisar-cfdi>Revisar recibos fiscales</Link></Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
