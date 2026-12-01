import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { etiqueta } from "@/components/tabla/estandar/estilos";

/**
 * Lista de datos del resumen: etiqueta gris a la izquierda y valor a la derecha. Las filas sin valor no se muestran.
 * `faltan` agrega al final la fila «Falta» con una pastilla roja por dato (o «Nada» en verde si está completo).
 */
function Datos({ filas, faltan, nota }) {
  const visibles = filas.filter((f) => f && f.valor !== null && f.valor !== undefined && f.valor !== "");
  return (
    <>
      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2.5 px-4 py-3 text-[13px]">
        {visibles.map((f) => (
          <div key={f.etiqueta} className="contents" data-resumen={f.clave ?? f.etiqueta}>
            <dt data-chico className="text-slate-700">{f.etiqueta}</dt>
            <dd className={cn("m-0 break-words text-right font-semibold tabular-nums text-slate-900", f.destacado && "font-bold text-slate-900")}>{f.valor}</dd>
          </div>
        ))}
        {faltan ? (
          <div className="contents" data-resumen="falta">
            <dt data-chico className="text-slate-700">Falta</dt>
            <dd className="m-0 flex flex-wrap justify-end gap-1.5">
              {faltan.length
                ? faltan.map((t) => <span key={t} data-chico data-estado="error" className={etiqueta("error")}>{t}</span>)
                : <span data-chico data-estado="exito" className={etiqueta("exito")}>Nada</span>}
            </dd>
          </div>
        ) : null}
      </dl>
      {nota ? <p data-chico className="m-0 border-t border-slate-100 px-4 py-2.5 text-[12.5px] text-slate-700">{nota}</p> : null}
    </>
  );
}

/**
 * Panel de RESUMEN de un formulario en página (28/11/2026, mockup v3 aprobado; docs/sistema-diseno.md): lo más
 * importante de lo capturado, para no tener que regresar a otro paso a revisarlo, y lo que falta en pastillas rojas.
 *   Desde 1200 px: tarjeta de 320 px (w-resumen) a la derecha del formulario, pegada arriba al bajar.
 *   Menos de 1200 px: un bloque plegable «Resumen» debajo del formulario (cerrado; se abre con un toque).
 * Va en el prop `resumen` de PaginaFormulario, que lo acomoda. Solo MUESTRA datos: los cálculos se hacen afuera, con
 * las reglas del módulo (p. ej. src/lib/contratos/resumenContrato.mjs), nunca aquí.
 *
 * Props:
 *   titulo   «Resumen» por omisión.
 *   filas    [{ etiqueta, valor, destacado?, clave? }]: las que no tienen valor no se muestran. destacado = más grande.
 *   faltan   lista de textos («CLABE», «Tipo de contrato») o null para no mostrar la fila «Falta».
 *   nota     una línea gris al pie (opcional), p. ej. qué se calcula al guardar.
 *
 * Ejemplo:
 *   <PaginaFormulario … resumen={<ResumenFormulario filas={[{ etiqueta: "Persona", valor: "Persona Uno Demo" },
 *     { etiqueta: "Por quincena", valor: "$6,000.00", destacado: true }]} faltan={["CLABE"]} />}>
 */
export default function ResumenFormulario({ titulo = "Resumen", filas = [], faltan = null, nota = null, franja = true }) {
  // (01/12/2026, estándar de editar) Sin franja gris: encabezado blanco con línea abajo. `franja` se acepta para no romper.
  const fondo = "bg-white";
  const id = useId();
  return (
    <>
      <aside aria-labelledby={id} data-resumen-formulario className="hidden w-resumen shrink-0 self-start overflow-hidden rounded-xl border border-slate-200 bg-white min-[75rem]:sticky min-[75rem]:top-4 min-[75rem]:block">
        <div className={`border-b border-slate-100 ${fondo} px-4 py-2.5`}>
          <h2 id={id} className="m-0 text-[15px] font-bold leading-snug text-slate-900">{titulo}</h2>
        </div>
        <Datos filas={filas} faltan={faltan} nota={nota} />
      </aside>
      <details data-resumen-plegable className="group overflow-hidden rounded-xl border border-slate-200 bg-white min-[75rem]:hidden">
        <summary className={`flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 ${fondo} px-4 py-2.5 text-[13px] font-bold text-slate-900 [&::-webkit-details-marker]:hidden`}>
          <span>
            {titulo}
            {faltan?.length ? <span className="font-semibold text-red-600"> · Falta {faltan.length === 1 ? "1 dato" : `${faltan.length} datos`}</span> : null}
          </span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <Datos filas={filas} faltan={faltan} nota={nota} />
      </details>
    </>
  );
}
