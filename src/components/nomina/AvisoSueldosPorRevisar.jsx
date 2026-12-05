// (27/11/2026, docs/contratos.md del backend) El sueldo vive en el contrato vigente. Si la ficha de alguien dice otro,
// la nómina no se crea ni se autoriza hasta que RH decida cuál es el correcto en «Revisar sueldos». Ver sí se puede.
// (01/12/2026, homologación) Con el trazo de AvisoFicha: 13 px, ícono de aviso y el botón de 36 px.
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { dinero } from "@/lib/nomina/nomina.mjs";
import { conVolver } from "@/lib/nomina/volver.mjs";

const POR = { Mensual: "al mes", Quincenal: "a la quincena", Catorcenal: "a la catorcena", Semanal: "a la semana", Diario: "al día", "Por hora": "por hora" };

/**
 * personas: [{ motivo, id_empleado, nombre, folio, … }]. motivo «diferencia»: sueldo_ficha, periodo_ficha,
 * contrato_en_periodo_ficha. motivo «periodicidad_por_confirmar» (27/11/2026): periodicidad_guardada (el contrato se paga
 * como mensual hasta que RH la confirme). accion: «crear» | «autorizar».
 * (05/12/2026) `onRevisar`: «Revisar sueldos» abre la revisión aquí mismo (el asistente «Nueva nómina», sin salir);
 * sin él es un enlace a la página con `volver` (la ruta de la nómina) para regresar con «← Volver a la nómina».
 */
export default function AvisoSueldosPorRevisar({ personas = [], accion = "autorizar", volver = null, onRevisar = null }) {
  if (!personas.length) return null;
  const periodicidad = personas.filter((p) => p.motivo === "periodicidad_por_confirmar");
  const diferencia = personas.filter((p) => p.motivo !== "periodicidad_por_confirmar");
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[13px] text-amber-900" data-aviso="sueldos-por-revisar">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
      <div className="min-w-0">
      <p className="m-0 font-bold">No se puede {accion} esta nómina: hay sueldos por revisar.</p>
      {diferencia.length ? (
        <>
          <p className="m-0 mt-1">El sueldo de la ficha no coincide con el del contrato vigente de:</p>
          <ul className="m-0 mt-1 list-disc pl-5">
            {diferencia.map((p) => (
              <li key={p.id_empleado}>
                <b>{p.nombre}</b>: ficha {dinero(p.sueldo_ficha)} {POR[p.periodo_ficha] ?? ""} · contrato{p.folio ? ` ${p.folio}` : ""} {dinero(p.contrato_en_periodo_ficha)} {POR[p.periodo_ficha] ?? ""}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {periodicidad.length ? (
        <>
          <p className="m-0 mt-1">Periodicidad por confirmar (su contrato se está pagando como mensual):</p>
          <ul className="m-0 mt-1 list-disc pl-5" data-periodicidad-por-confirmar>
            {periodicidad.map((p) => (
              <li key={p.id_empleado}>
                <b>{p.nombre}</b>: contrato{p.folio ? ` ${p.folio}` : ""} dice «{p.periodicidad_guardada ?? "sin periodicidad"}»
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {onRevisar ? (
        <button type="button" onClick={onRevisar} data-revisar-sueldos-aqui className="mt-2 inline-flex h-9 items-center rounded-xl bg-[#2563eb] px-3.5 text-[13px] font-semibold text-white hover:bg-[#1d4ed8]">
          Revisar sueldos
        </button>
      ) : (
        <Link href={conVolver("/panel/contratos/revisar-sueldos", volver)} className="mt-2 inline-flex h-9 items-center rounded-xl bg-[#2563eb] px-3.5 text-[13px] font-semibold text-white no-underline hover:bg-[#1d4ed8]">
          Revisar sueldos
        </Link>
      )}
      </div>
    </div>
  );
}
