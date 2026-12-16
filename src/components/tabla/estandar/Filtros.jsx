"use client";

// Barra de filtros del panel (decisiones definitivas del dueño, 16/12/2026; docs/sistema-diseno.md §10, regla 3):
// filtros y buscadores CON CAJA, exactamente como la de Permisos (src/app/panel/permisos/page.jsx), en una fila debajo del
// encabezado y sin tarjeta alrededor. 36 px desde md y 44 px en celular (regla 6). Usa estas piezas en lugar de armar
// <select> o <input type="search"> con clases propias (el candado lo detecta: regla «filtro-propio»).
//
//   <FilaFiltros etiqueta="Filtros de envíos" data-filtros-revisar>
//     <Buscador valor={q} alCambiar={setQ} placeholder="Buscar persona…" etiqueta="Buscar persona" />
//     <FiltroLista etiqueta="Checklist" valor={ck} alCambiar={setCk} opciones={[{ value: "", label: "Todos los checklists" }, …]} />
//     <FiltroSegmentado etiqueta="Qué proyectos ver" valor={v} alCambiar={setV} opciones={[{ value: "activos", label: "Activos" }, …]} />
//     <BotonLimpiar alLimpiar={limpiar} deshabilitado={!hayFiltros} />
//     <FinFiltros>{indicador a la derecha (p. ej. «5 checklists por revisar»)}</FinFiltros>
//   </FilaFiltros>
// Lista de un catálogo o de más de 7 opciones: ListaConBuscador con className={CONTROL_FILTRO} (como «Tipo de permiso»).
import { RotateCcw, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import ListaConBuscador from "@/components/formulario/ListaConBuscador";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CONTROL_FILTRO, FILA_FILTROS, SELECT_FILTRO_NATIVO } from "./estilos";

const ACTIVO = "border-blue-300 text-[#1d4ed8]";
// En celular cada filtro ocupa su renglón completo (mockup «PilotoCelular»): nada de cajas de anchos distintos.
const ANCHO_MOVIL = "max-md:w-full max-md:max-w-none";

export function FilaFiltros({ etiqueta = "Filtros", className = "", children, ...resto }) {
  return <div role="search" aria-label={etiqueta} className={cn(FILA_FILTROS, className)} data-fila-filtros {...resto}>{children}</div>;
}

export function Buscador({ valor, alCambiar, placeholder = "Buscar…", etiqueta = placeholder, className = "", ...resto }) {
  return (
    <label className={cn(BUSCADOR, "max-md:max-w-none max-md:basis-full", className)}>
      <span className="sr-only">{etiqueta}</span>
      <Search aria-hidden="true" className={BUSCADOR_ICONO} />
      <Input type="search" value={valor} onChange={(e) => alCambiar(e.target.value)} placeholder={placeholder} className={BUSCADOR_CAMPO} data-filtro-caja {...resto} />
    </label>
  );
}

/**
 * Lista nativa corta y fija (7 opciones o menos, o una lista ya acotada). opciones: [{ value, label }]; la primera suele ser «Todos…».
 * inicial: el valor con el que abre la pantalla (p. ej. «Últimos 30 días»); solo se marca en azul si se cambió. Sin filtro
 * («Todos…», valor vacío) el texto va en gris, igual que el texto por omisión de FiltroCatalogo y de «Tipo de permiso».
 */
export function FiltroLista({ valor, alCambiar, opciones = [], etiqueta, inicial = opciones[0]?.value ?? "", className = "", ...resto }) {
  const activo = valor != null && String(valor) !== String(inicial);
  const sinFiltro = valor === "" || valor == null;
  return (
    <select aria-label={etiqueta} value={valor} onChange={(e) => alCambiar(e.target.value)}
      className={cn(SELECT_FILTRO_NATIVO, ANCHO_MOVIL, sinFiltro && !activo && "text-slate-400", activo && ACTIVO, className)} data-filtro-caja data-activo={activo ? "" : undefined} {...resto}>
      {opciones.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/**
 * Lista de un CATÁLOGO o de más de 7 opciones (checklist, sucursal, persona): ListaConBuscador con la caja de los filtros,
 * igual que «Tipo de permiso» en Permisos. todos: el texto de «sin filtro» («Todos los checklists»).
 */
export function FiltroCatalogo({ id, valor, alCambiar, opciones = [], etiqueta, todos, buscar = "Buscar…", className = "", ...resto }) {
  return (
    <ListaConBuscador id={id} opciones={opciones} valor={valor} onCambio={alCambiar} vacio={todos} opcionVacia={valor ? todos : null}
      buscar={buscar} aria-label={etiqueta} className={cn(CONTROL_FILTRO, ANCHO_MOVIL, valor && ACTIVO, className)} data-filtro-caja {...resto} />
  );
}

/** Dos o tres vistas excluyentes (Activos · Archivados): mismo control segmentado que «Registros por página». */
export function FiltroSegmentado({ valor, alCambiar, opciones = [], etiqueta, ...resto }) {
  return (
    <div role="group" aria-label={etiqueta} className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 max-md:flex max-md:w-full" data-filtro-caja {...resto}>
      {opciones.map((o) => (
        <button key={o.value} type="button" aria-pressed={valor === o.value} onClick={() => alCambiar(o.value)}
          className={`h-11 min-w-11 rounded-[10px] px-3 max-md:flex-1 text-[13px] font-semibold transition-colors md:h-8 ${valor === o.value ? "bg-white text-[#1d4ed8] shadow-[0_1px_2px_rgba(15,23,42,.08)]" : "text-slate-500 hover:text-slate-900"}`}>{o.label}</button>
      ))}
    </div>
  );
}

export function BotonLimpiar({ alLimpiar, deshabilitado = false }) {
  return (
    <Button variant="ghost" onClick={alLimpiar} disabled={deshabilitado} data-accion="limpiar" className={cn(BOTON_LIMPIAR, "max-md:h-11")}>
      <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
    </Button>
  );
}

/** Lo que va al final de la fila, pegado a la derecha (un indicador, «Columnas»). */
export function FinFiltros({ children, className = "" }) {
  return <div className={cn("flex items-center gap-2.5 md:ml-auto", className)}>{children}</div>;
}
