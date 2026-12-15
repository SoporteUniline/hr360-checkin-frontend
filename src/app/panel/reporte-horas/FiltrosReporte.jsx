"use client";

// Filtros del Reporte de horas en UN renglón (29/11/2026, rediseño ADAMIA): Unidad de negocio y Puesto con buscador
// (catálogos), Periodo de pago (lista corta y fija), Personas (abre la ventana de selección múltiple) y Fechas (la ventana
// de rango de siempre). Ya no hay «Generar reporte»: la página vuelve a pedir el reporte sola al cambiar cualquiera
// (useReporteHoras).
// (01/12/2026, propuesta de homologación; docs/estandar-listas.md «Filtros») Antes iban con etiqueta arriba y solo línea
// abajo; ahora son la fila de filtros del estándar (FILA_FILTROS): cajas de 36 px y 13 px, sin etiquetas encima. La
// etiqueta sigue para el lector de pantalla (sr-only) y en el `title`; cuando no hay nada elegido el texto dice qué
// filtra («Todas las unidades», «Todos los puestos», «Todos los periodos»). Mismos valores y mismos avisos a la página.
// En celular van en una columna.
import { CalendarDays, Users } from "lucide-react";
import { CampoFormulario, Lista, ListaConBuscador } from "@/components/formulario";
import { FILA_FILTROS } from "@/components/tabla/estandar/estilos";
import { cn } from "@/lib/utils";

const PERIODOS = ["Semanal", "Catorcenal", "Quincenal", "Mensual", "Diario", "Por hora"].map((p) => ({ value: p, label: p }));
// Cada filtro: una columna en celular, dos en tableta y en escritorio repartidos en un renglón (entre 150 y 240 px).
const CAMPO = "w-full sm:w-[calc(50%-5px)] lg:w-auto lg:min-w-[150px] lg:max-w-[240px] lg:flex-1 [&>label]:sr-only";
// Como los filtros de las listas: texto seminegrita gris oscuro («Todas» es un valor elegido, no un hueco por llenar).
const CONTROL = "font-semibold text-gray-700 [&>span:first-child]:text-gray-700";
const BOTON = "flex cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-not-allowed";

/**
 * Props: unidad / unidades / alCambiarUnidad, puesto / puestos / alCambiarPuesto, periodo / alCambiarPeriodo,
 * textoPersonas / alAbrirPersonas / personasDeshabilitado / personasElegidas, textoFechas / alAbrirFechas.
 */
export default function FiltrosReporte({
  unidad, unidades, alCambiarUnidad,
  puesto, puestos, alCambiarPuesto,
  periodo, alCambiarPeriodo,
  textoPersonas, alAbrirPersonas, personasDeshabilitado = false, personasElegidas = false,
  textoFechas, alAbrirFechas,
}) {
  return (
    <section role="search" aria-label="Filtros del reporte" data-filtros-reporte className={cn(FILA_FILTROS, "lg:flex-nowrap")}>
      <CampoFormulario id="rh-unidad" etiqueta="Unidad de negocio" className={CAMPO}>
        {(p) => (
          <ListaConBuscador {...p} opciones={unidades} valor={unidad} onCambio={alCambiarUnidad} vacio="Todas las unidades" opcionVacia="Todas"
            buscar="Buscar unidad…" sinResultados="No hay esa unidad." data-filtro="unidad" title="Unidad de negocio" className={cn(p.className, CONTROL)} />
        )}
      </CampoFormulario>
      <CampoFormulario id="rh-puesto" etiqueta="Puesto" className={CAMPO}>
        {(p) => (
          <ListaConBuscador {...p} opciones={puestos.map((c) => ({ value: c, label: c }))} valor={puesto} onCambio={alCambiarPuesto}
            vacio="Todos los puestos" opcionVacia="Todos" buscar="Buscar puesto…" sinResultados="No hay ese puesto." data-filtro="puesto" title="Puesto"
            className={cn(p.className, CONTROL)} />
        )}
      </CampoFormulario>
      <CampoFormulario id="rh-periodo" etiqueta="Periodo de pago" className={CAMPO}>
        {(p) => (
          <Lista {...p} opciones={PERIODOS} valor={periodo} onCambio={alCambiarPeriodo} vacio="Todos los periodos" data-filtro="periodo" title="Periodo de pago"
            className={cn(p.className, CONTROL)} />
        )}
      </CampoFormulario>
      <CampoFormulario id="rh-personas" etiqueta="Personas" className={CAMPO}>
        {(p) => (
          <button type="button" {...p} onClick={alAbrirPersonas} disabled={personasDeshabilitado} data-filtro="personas" title="Personas"
            className={cn(p.className, BOTON, CONTROL, personasElegidas && "text-[#2563eb] [&>span:first-child]:text-[#2563eb]")}>
            <span className="min-w-0 flex-1 truncate">{textoPersonas}</span>
            <Users aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
          </button>
        )}
      </CampoFormulario>
      <CampoFormulario id="rh-fechas" etiqueta="Fechas" className={CAMPO}>
        {(p) => (
          <button type="button" {...p} onClick={alAbrirFechas} data-filtro="fechas" title="Fechas" className={cn(p.className, BOTON, CONTROL)}>
            <span className="min-w-0 flex-1 truncate">{textoFechas}</span>
            <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
          </button>
        )}
      </CampoFormulario>
    </section>
  );
}
