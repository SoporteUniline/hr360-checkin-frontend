"use client";

// (05/12/2026) «Nueva nómina» en tres pasos (maqueta aprobada «Nómina en 3 pasos»): Fechas → Revisar asistencia →
// Generar. El estado va en la URL (?paso=&periodicidad=&desde=&hasta=&empresa=): recargar, «Atrás» y «← Volver a la
// nómina» (desde Asistencias, la ficha de un empleado, Revisar sueldos…) regresan al mismo paso con las mismas fechas.
import { Suspense } from "react";
import AsistenteNomina from "@/components/nomina/asistente/AsistenteNomina";

export default function NuevaNominaPage() {
  return (
    <Suspense fallback={<p role="status" className="m-4 text-[13px] text-slate-500">Cargando…</p>}>
      <AsistenteNomina />
    </Suspense>
  );
}
