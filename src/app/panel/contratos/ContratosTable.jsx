"use client";

import React, { useEffect, useMemo } from "react";
import dayjs from "dayjs";
import Link from "next/link";
import { FileSpreadsheet, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import HeaderMultiFilter from "@/components/tabla/HeaderMultiFilter";
import ActiveFilterChips from "@/components/tabla/ActiveFilterChips";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import {
  BOTON_BARRA,
  CELDA_NOMBRE,
  DESPLAZA_TABLA,
  FILA,
  FILA_ENCABEZADO,
  SIN_DATOS,
  TARJETA_TABLA,
  TH,
  TH_NOMBRE,
  VACIO,
  etiqueta,
} from "@/components/tabla/estandar/estilos";
import { EstadoBadge } from "@/lib/estados";

// (01/12/2026) Estándar de listas ADAMIA (docs/estandar-listas.md): una línea por registro, columnas propias para
// Unidad/Empresa, Fin y Vigencia, menú «⋯» por fila y paginación arriba (BarraTabla).

// Registro de columnas para ColumnasSelector (storageKey "contratos-columnas-visibles"). El menú «⋯» siempre se ve.
export const COLUMNAS_CONTRATOS = [
  { key: "folio", label: "Folio" },
  { key: "empleado", label: "Empleado" },
  { key: "empresa", label: "Unidad / Empresa" },
  { key: "puesto", label: "Puesto" },
  { key: "tipo", label: "Tipo" },
  { key: "inicio", label: "Inicio" },
  { key: "fin", label: "Fin" },
  { key: "vigencia", label: "Vigencia" },
  { key: "estatus", label: "Estatus" },
];

// Filtros de encabezado (los controla la página para que la franja de indicadores y «Limpiar» los usen).
export const FILTROS_VACIOS = { folio: [], empleado: [], puesto: [], tipo: [], estatus: [] };

function formatDMY(value) {
  if (!value) return "";
  const d = dayjs(value, ["YYYY-MM-DD", "DD/MM/YYYY", "YYYY/MM/DD"], true);
  return d.isValid() ? d.format("DD/MM/YYYY") : String(value);
}

export function diasRestantes(fechaFin) {
  if (!fechaFin) return null;
  const fin = dayjs(fechaFin, ["YYYY-MM-DD", "DD/MM/YYYY"], true);
  if (!fin.isValid()) return null;
  return fin.startOf("day").diff(dayjs().startOf("day"), "day");
}

// Misma regla que el conteo de respaldo de la página: contratos activos con fecha de término.
export function vigenciaDe(c) {
  if ((c.estatus || "").toLowerCase() !== "activo") return null;
  const d = diasRestantes(c.fecha_fin);
  if (d === null) return null;
  if (d < 0) return "vencidos";
  if (d <= 30) return "por_vencer";
  return null;
}

function etiquetaVigencia(c) {
  const tipo = c.tipo_contrato || c.tipoContrato;
  const d = tipo === "indefinido" || !c.fecha_fin ? null : diasRestantes(c.fecha_fin);
  if (d === null) return <span className={etiqueta("neutro")}>Sin fecha de término</span>;
  if (d < 0) return <span className={etiqueta("error")}>Vencido</span>;
  if (d === 0) return <span className={etiqueta("error")}>Vence hoy</span>;
  const texto = `Vence en ${d} ${d === 1 ? "día" : "días"}`;
  if (d <= 7) return <span className={etiqueta("error")}>{texto}</span>;
  if (d <= 30) return <span className={etiqueta("aviso")}>{texto}</span>;
  return <span className={etiqueta("neutro")}>{texto}</span>;
}

const TIPOS = {
  indefinido: ["Indefinido", "info"],
  temporal: ["Temporal", "aviso"],
  obra_determinada: ["Obra determinada", "aviso"],
  capacitacion: ["Capacitación", "aviso"],
  prueba: ["Prueba", "aviso"],
  prestacion_servicios: ["Prestación de servicios", "violeta"],
};

function badgeTipo(tipo) {
  const [texto, tono] = TIPOS[tipo] || [tipo || "—", "neutro"];
  return <span className={etiqueta(tono)}>{texto}</span>;
}

const uniqueOptions = (values) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b)));
const getEmpleado = (c) => c.nombre_empleado || c.empleado_nombre || c.nombreEmpleado || "";
const getEmpresa = (c) => c.empresa || c.empresa_nombre || "";
const getFolio = (c) => String(c.folio || c.id || "");
const getTipo = (c) => c.tipo_contrato || c.tipoContrato;

/**
 * Tabla de Contratos.
 * - Filtros por encabezado (HeaderMultiFilter), búsqueda y vigencia se aplican sobre el universo cargado
 *   (`filterOptionsRows`) y se paginan en cliente; sin filtros se muestra la página del servidor (`items`).
 */
export default function ContratosTable({
  items = [],
  filterOptionsRows = [],
  loading,
  onEdit,
  onView,
  onDelete,
  onDuplicate,
  onCambiarEstatus,
  page = 1,
  limit = 10,
  total = 0,
  onPageChange,
  onLimitChange,
  onExportar,
  filtros = FILTROS_VACIOS,
  onFiltro,
  onLimpiarFiltros,
  busqueda = "",
  vigencia = "",
  visibles = COLUMNAS_CONTRATOS.map((c) => c.key),
  onHeaderFilteringMetaChange,
}) {
  const sourceRows = useMemo(
    () => (Array.isArray(filterOptionsRows) && filterOptionsRows.length > 0 ? filterOptionsRows : items),
    [filterOptionsRows, items],
  );

  const opciones = useMemo(
    () => ({
      folio: uniqueOptions(sourceRows.map(getFolio)),
      empleado: uniqueOptions(sourceRows.map(getEmpleado)),
      puesto: uniqueOptions(sourceRows.map((c) => c.puesto)),
      tipo: uniqueOptions(sourceRows.map(getTipo)),
      estatus: uniqueOptions(sourceRows.map((c) => c.estatus)),
    }),
    [sourceRows],
  );

  const texto = busqueda.trim().toLowerCase();
  const filteredRowsAll = useMemo(
    () =>
      sourceRows.filter((c) => {
        const pasa = (lista, valor) => lista.length === 0 || lista.includes(valor);
        if (!pasa(filtros.folio, getFolio(c))) return false;
        if (!pasa(filtros.empleado, getEmpleado(c))) return false;
        if (!pasa(filtros.puesto, c.puesto)) return false;
        if (!pasa(filtros.tipo, getTipo(c))) return false;
        if (!pasa(filtros.estatus, c.estatus)) return false;
        if (vigencia && vigenciaDe(c) !== vigencia) return false;
        if (texto) {
          const hay = [getFolio(c), getEmpleado(c), getEmpresa(c), c.puesto].some((v) =>
            String(v || "").toLowerCase().includes(texto),
          );
          if (!hay) return false;
        }
        return true;
      }),
    [sourceRows, filtros, vigencia, texto],
  );

  const hasActiveHeaderFilters =
    Object.values(filtros).some((v) => v.length > 0) || Boolean(vigencia) || Boolean(texto);

  const displayedRows = useMemo(() => {
    if (!hasActiveHeaderFilters) return items;
    const offset = (page - 1) * limit;
    return filteredRowsAll.slice(offset, offset + limit);
  }, [hasActiveHeaderFilters, items, page, limit, filteredRowsAll]);

  useEffect(() => {
    onHeaderFilteringMetaChange?.({
      active: hasActiveHeaderFilters,
      total: filteredRowsAll.length,
    });
  }, [hasActiveHeaderFilters, filteredRowsAll.length, onHeaderFilteringMetaChange]);

  const totalMostrado = hasActiveHeaderFilters ? filteredRowsAll.length : total;
  const ver = (key) => visibles.includes(key);
  const filtro = (key, label) => (
    <HeaderMultiFilter
      selected={filtros[key]}
      onChange={(v) => onFiltro?.(key, v)}
      options={opciones[key]}
      placeholder={label}
    />
  );

  // Encabezados y celdas en el orden del registro; la primera columna visible queda fija a la izquierda.
  const columnas = [
    { key: "folio", th: filtro("folio", "Folio") },
    { key: "empleado", th: filtro("empleado", "Empleado") },
    { key: "empresa", th: "Unidad / Empresa" },
    { key: "puesto", th: filtro("puesto", "Puesto") },
    { key: "tipo", th: filtro("tipo", "Tipo") },
    { key: "inicio", th: "Inicio" },
    { key: "fin", th: "Fin" },
    { key: "vigencia", th: "Vigencia" },
    { key: "estatus", th: filtro("estatus", "Estatus") },
  ].filter((col) => ver(col.key));
  const primera = columnas[0]?.key;

  const celda = (key, c, abrir) => {
    switch (key) {
      case "folio":
        return abrir(c.folio || c.id, "font-semibold text-[#1E40C4] underline-offset-2 hover:underline", true);
      case "empleado":
        return getEmpleado(c)
          ? abrir(getEmpleado(c), "font-semibold text-slate-800 hover:underline")
          : <span className={VACIO}>—</span>;
      case "empresa":
        return getEmpresa(c) || <span className={VACIO}>—</span>;
      case "puesto":
        return c.puesto || <span className={VACIO}>—</span>;
      case "tipo":
        return badgeTipo(getTipo(c));
      case "inicio":
        return formatDMY(c.fecha_inicio || c.fechaInicio) || <span className={VACIO}>—</span>;
      case "fin":
        return formatDMY(c.fecha_fin || c.fechaFin) || <span className={VACIO}>—</span>;
      case "vigencia":
        return etiquetaVigencia(c);
      case "estatus":
        return <EstadoBadge estado={c.estatus} className="text-[12px]" />;
      default:
        return null;
    }
  };

  const grupos = [
    ["folio", "Folio"],
    ["empleado", "Empleado"],
    ["puesto", "Puesto"],
    ["tipo", "Tipo"],
    ["estatus", "Estatus"],
  ].map(([key, category]) => ({
    category,
    values: filtros[key],
    options: opciones[key],
    onChange: (v) => onFiltro?.(key, v),
  }));

  const mensajeVacio = loading
    ? "Cargando contratos…"
    : !items || items.length === 0
      ? "No hay contratos registrados"
      : "No hay contratos para los filtros seleccionados.";

  return (
    <div className={TARJETA_TABLA}>
      <BarraTabla
        page={page}
        limit={limit}
        total={loading ? 0 : totalMostrado}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
        izquierda={
          onExportar ? (
            <Button variant="outline" onClick={onExportar} className={BOTON_BARRA}>
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              Exportar Excel
            </Button>
          ) : null
        }
      />
      <ActiveFilterChips groups={grupos} onClearAll={onLimpiarFiltros} />
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse">
          <thead>
            <tr className={FILA_ENCABEZADO}>
              {columnas.map((col) => (
                <th key={col.key} className={col.key === primera ? TH_NOMBRE : TH}>{col.th}</th>
              ))}
              <th className={`${TH} w-12`}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {!loading && displayedRows.map((c) => {
              const href = "/panel/contratos/" + (c.id || c.id_contrato);
              const abrir = (texto, className, marcaFolio = false) => onView
                ? <button type="button" onClick={() => onView(c)} className={className}>{texto}</button>
                : <Link href={href} className={className} data-abrir-contrato={marcaFolio ? c.id || c.id_contrato : undefined}>{texto}</Link>;
              return (
                <tr key={`ctr-${c.id || c.folio}`} className={FILA}>
                  {/* (27/11/2026) Folio y empleado abren la vista de detalle (/panel/contratos/[id]); el resto, en el menú. */}
                  {columnas.map((col) => (
                    <td key={col.key} className={col.key === primera ? CELDA_NOMBRE : undefined}>
                      {celda(col.key, c, abrir)}
                    </td>
                  ))}
                  <td className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button type="button" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label={`Más acciones del contrato ${c.folio || c.id}`}>
                          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="min-w-52">
                        {onView
                          ? <DropdownMenuItem onSelect={() => onView(c)}>Ver contrato</DropdownMenuItem>
                          : <DropdownMenuItem asChild><Link href={href}>Ver contrato</Link></DropdownMenuItem>}
                        <DropdownMenuItem onSelect={() => onEdit?.(c)}>Editar datos</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => onCambiarEstatus?.(c)}>Cambiar estatus</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => onDuplicate?.(c)}>Renovar (duplicar)</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-700" onSelect={() => onDelete?.(c)}>Eliminar</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              );
            })}
            {(loading || displayedRows.length === 0) && (
              <tr>
                <td className={SIN_DATOS} colSpan={columnas.length + 1}>{mensajeVacio}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
