"use client";

// Filtros del Reporte de horas en UN renglón, con SOLO LÍNEA ABAJO (29/11/2026, rediseño ADAMIA, mockup «ReporteHoras»;
// variante «linea» de src/components/formulario): Unidad de negocio y Puesto con buscador (catálogos), Periodo de pago
// (lista corta y fija), Personas (abre la ventana de selección múltiple) y Fechas (la ventana de rango de siempre).
// Ya no hay «Generar reporte»: la página vuelve a pedir el reporte sola al cambiar cualquiera (useReporteHoras).
// En celular van en una columna.
import { CalendarDays, Search } from "lucide-react";
import { CampoFormulario, EstiloCampos, Lista, ListaConBuscador } from "@/components/formulario";
import { cn } from "@/lib/utils";

const PERIODOS = ["Semanal", "Catorcenal", "Quincenal", "Mensual", "Diario", "Por hora"].map((p) => ({ value: p, label: p }));
// «Todas» / «Todos» es un valor elegido (no un hueco por llenar): en el color del texto, no gris de «sin elegir».
const TODAS = "[&>span:first-child]:text-texto";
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
    <EstiloCampos variante="linea">
      <section role="search" aria-label="Filtros del reporte" data-filtros-reporte
        className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
        <CampoFormulario id="rh-unidad" etiqueta="Unidad de negocio">
          {(p) => (
            <ListaConBuscador {...p} opciones={unidades} valor={unidad} onCambio={alCambiarUnidad} vacio="Todas" opcionVacia="Todas"
              buscar="Buscar unidad…" sinResultados="No hay esa unidad." data-filtro="unidad" className={cn(p.className, TODAS)} />
          )}
        </CampoFormulario>
        <CampoFormulario id="rh-puesto" etiqueta="Puesto">
          {(p) => (
            <ListaConBuscador {...p} opciones={puestos.map((c) => ({ value: c, label: c }))} valor={puesto} onCambio={alCambiarPuesto}
              vacio="Todos" opcionVacia="Todos" buscar="Buscar puesto…" sinResultados="No hay ese puesto." data-filtro="puesto" className={cn(p.className, TODAS)} />
          )}
        </CampoFormulario>
        <CampoFormulario id="rh-periodo" etiqueta="Periodo de pago">
          {(p) => <Lista {...p} opciones={PERIODOS} valor={periodo} onCambio={alCambiarPeriodo} vacio="Todos" data-filtro="periodo" />}
        </CampoFormulario>
        <CampoFormulario id="rh-personas" etiqueta="Personas">
          {(p) => (
            <button type="button" {...p} onClick={alAbrirPersonas} disabled={personasDeshabilitado} data-filtro="personas"
              className={cn(p.className, BOTON, personasElegidas && "font-semibold text-seleccion-texto")}>
              <span className="min-w-0 flex-1 truncate">{textoPersonas}</span>
              <Search aria-hidden="true" className="size-[18px] shrink-0 text-texto-secundario" />
            </button>
          )}
        </CampoFormulario>
        <CampoFormulario id="rh-fechas" etiqueta="Fechas">
          {(p) => (
            <button type="button" {...p} onClick={alAbrirFechas} data-filtro="fechas" className={cn(p.className, BOTON, "font-semibold text-seleccion-texto")}>
              <span className="min-w-0 flex-1 truncate">{textoFechas}</span>
              <CalendarDays aria-hidden="true" className="size-[18px] shrink-0 text-texto-secundario" />
            </button>
          )}
        </CampoFormulario>
      </section>
    </EstiloCampos>
  );
}
