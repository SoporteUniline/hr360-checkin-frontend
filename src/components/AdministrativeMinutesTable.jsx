"use client";

import { fetcherWithToken } from "@/lib/fetcher";
import dayjs from "dayjs";
import "dayjs/locale/es";
import React, { useEffect, useMemo, useState } from "react";
import HeaderMultiFilter from "@/components/tabla/HeaderMultiFilter";
import ActiveFilterChips from "@/components/tabla/ActiveFilterChips";
import { ESTATUS_ACTA, etiquetaEstatus } from "@/lib/actasEstatus.mjs";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE,
  VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { compararNombres } from "@/lib/ordenEmpleados.mjs";

// Tono de cada estatus con las etiquetas del estándar (antes claseEstatus de actasEstatus.mjs).
const TONO_ESTATUS = { borrador: "neutro", elaborada: "info", notificada: "exito", cerrada: "error", cancelada: "neutro" };

dayjs.locale("es");

/**
 * Tabla de Actas Administrativas.
 *
 * Relación:
 * - Usada por `src/app/panel/actas-administrativas/page.jsx`.
 * - Los botones "Ver/Editar/Eliminar" se manejan en el padre para centralizar modales y refetch.
 * - ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): TARJETA_TABLA con `barra` (BarraTabla) arriba,
 *   una línea por acta a 13 px, nombre fijo a la izquierda y AccionesFila fija a la derecha. Clic en la fila = Ver.
 *   Estado y Gravedad pueden venir controlados desde la página (la ResumenFranja filtra con ellos).
 */
export const AdministrativeTable = ({
  actas,
  page,
  limit,
  onView,
  onEdit,
  onDelete,
  onPageChange,
  onHeaderFilterMetaChange,
  barra = null,
  estatus = null,
  onEstatusChange = null,
  gravedad = null,
  onGravedadChange = null,
}) => {
  const [filterOptionsRows, setFilterOptionsRows] = useState([]);
  const [empresaSeleccionada, setEmpresaSeleccionada] = useState([]);
  const [folioSeleccionado, setFolioSeleccionado] = useState([]);
  const [empleadoSeleccionado, setEmpleadoSeleccionado] = useState([]);
  const [tipoActaSeleccionado, setTipoActaSeleccionado] = useState([]);
  const [gravedadInterna, setGravedadInterna] = useState([]);
  const gravedadSeleccionada = gravedad ?? gravedadInterna;
  const setGravedadSeleccionada = onGravedadChange ?? setGravedadInterna;
  const [fechaSeleccionada, setFechaSeleccionada] = useState([]);
  const [estatusInterno, setEstatusInterno] = useState([]);
  const estatusSeleccionado = estatus ?? estatusInterno;
  const setEstatusSeleccionado = onEstatusChange ?? setEstatusInterno;

  const safeActas = Array.isArray(actas) ? actas : [];
  const sourceRows = useMemo(
    () =>
      Array.isArray(filterOptionsRows) && filterOptionsRows.length > 0
        ? filterOptionsRows
        : safeActas,
    [filterOptionsRows, safeActas],
  );

  const normalize = (value) => String(value || "").trim();
  const employeeLabel = (row) =>
    normalize(
      `${row.nombre_empleado || ""} ${row.apellido_paterno_empleado || ""} ${
        row.apellido_materno_empleado || ""
      }`,
    );
  const formattedDate = (value) =>
    value ? dayjs(value).format("DD/MM/YYYY") : "";
  const uniqueOptions = (values) =>
    [...new Set(values.filter(Boolean))].sort(compararNombres); // A→Z (español, sin acentos ni mayúsculas)

  const empresaOptions = useMemo(
    () =>
      uniqueOptions(
        sourceRows.map((row) =>
          normalize(
            row.unidad_negocio || row.nombre_sucursal || row.nombre_empresa,
          ),
        ),
      ),
    [sourceRows],
  );
  const folioOptions = useMemo(
    () => uniqueOptions(sourceRows.map((row) => normalize(row.folio))),
    [sourceRows],
  );
  const empleadoOptions = useMemo(
    () => uniqueOptions(sourceRows.map((row) => employeeLabel(row))),
    [sourceRows],
  );
  const tipoActaOptions = useMemo(
    () => uniqueOptions(sourceRows.map((row) => normalize(row.nombre_tipo_acta))),
    [sourceRows],
  );
  const gravedadOptions = useMemo(
    () =>
      uniqueOptions(
        sourceRows.map((row) => normalize(row.gravedad_tipo?.toUpperCase())),
      ),
    [sourceRows],
  );
  const fechaOptions = useMemo(
    () => uniqueOptions(sourceRows.map((row) => formattedDate(row.fecha_incidente))),
    [sourceRows],
  );
  // Siempre los cinco estatus (borrador y cancelada incluidos), más cualquier otro que traiga el servidor.
  const estatusOptions = useMemo(
    () => [...new Set([...ESTATUS_ACTA.map((e) => e.value), ...sourceRows.map((row) => normalize(row.estatus).toLowerCase()).filter(Boolean)])],
    [sourceRows],
  );

  const filteredRowsAll = useMemo(
    () =>
      sourceRows.filter((row) => {
        const passEmpresa =
          empresaSeleccionada.length === 0 ||
          empresaSeleccionada.includes(
            normalize(row.unidad_negocio || row.nombre_sucursal || row.nombre_empresa),
          );
        const passFolio =
          folioSeleccionado.length === 0 ||
          folioSeleccionado.includes(normalize(row.folio));
        const passEmpleado =
          empleadoSeleccionado.length === 0 ||
          empleadoSeleccionado.includes(employeeLabel(row));
        const passTipoActa =
          tipoActaSeleccionado.length === 0 ||
          tipoActaSeleccionado.includes(normalize(row.nombre_tipo_acta));
        const passGravedad =
          gravedadSeleccionada.length === 0 ||
          gravedadSeleccionada.includes(normalize(row.gravedad_tipo?.toUpperCase()));
        const passFecha =
          fechaSeleccionada.length === 0 ||
          fechaSeleccionada.includes(formattedDate(row.fecha_incidente));
        const passEstatus =
          estatusSeleccionado.length === 0 ||
          estatusSeleccionado.includes(normalize(row.estatus).toLowerCase());

        return (
          passEmpresa &&
          passFolio &&
          passEmpleado &&
          passTipoActa &&
          passGravedad &&
          passFecha &&
          passEstatus
        );
      }),
    [
      sourceRows,
      empresaSeleccionada,
      folioSeleccionado,
      empleadoSeleccionado,
      tipoActaSeleccionado,
      gravedadSeleccionada,
      fechaSeleccionada,
      estatusSeleccionado,
    ],
  );

  const hasActiveHeaderFilters =
    empresaSeleccionada.length > 0 ||
    folioSeleccionado.length > 0 ||
    empleadoSeleccionado.length > 0 ||
    tipoActaSeleccionado.length > 0 ||
    gravedadSeleccionada.length > 0 ||
    fechaSeleccionada.length > 0 ||
    estatusSeleccionado.length > 0;

  const displayedRows = useMemo(() => {
    if (!hasActiveHeaderFilters) return safeActas;
    const offset = (page - 1) * limit;
    return filteredRowsAll.slice(offset, offset + limit);
  }, [hasActiveHeaderFilters, safeActas, filteredRowsAll, page, limit]);

  const clearAllHeaderFilters = () => {
    setEmpresaSeleccionada([]);
    setFolioSeleccionado([]);
    setEmpleadoSeleccionado([]);
    setTipoActaSeleccionado([]);
    setGravedadSeleccionada([]);
    setFechaSeleccionada([]);
    setEstatusSeleccionado([]);
  };

  useEffect(() => {
    onHeaderFilterMetaChange?.({
      active: hasActiveHeaderFilters,
      total: filteredRowsAll.length,
    });
  }, [hasActiveHeaderFilters, filteredRowsAll.length, onHeaderFilterMetaChange]);

  useEffect(() => {
    if (!hasActiveHeaderFilters) return;
    const totalPages = Math.max(1, Math.ceil(filteredRowsAll.length / limit));
    if (page > totalPages) onPageChange?.(1);
  }, [hasActiveHeaderFilters, filteredRowsAll.length, page, limit, onPageChange]);

  useEffect(() => {
    onPageChange?.(1);
  }, [
    empresaSeleccionada,
    folioSeleccionado,
    empleadoSeleccionado,
    tipoActaSeleccionado,
    gravedadSeleccionada,
    fechaSeleccionada,
    estatusSeleccionado,
    limit,
    onPageChange,
  ]);

  useEffect(() => {
    let isCancelled = false;

    const loadFilterOptionsRows = async () => {
      try {
        const pageSize = 500;
        const firstUrl = `/checador/administrativeMinutes?page=1&limit=${pageSize}`;
        const firstData = await fetcherWithToken(firstUrl);
        let allRows = Array.isArray(firstData?.data) ? firstData.data : [];
        const totalRows = Number(firstData?.total || allRows.length);
        const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));

        for (let currentPage = 2; currentPage <= totalPages; currentPage += 1) {
          const pageData = await fetcherWithToken(
            `/checador/administrativeMinutes?page=${currentPage}&limit=${pageSize}`,
          );
          if (Array.isArray(pageData?.data)) {
            allRows = [...allRows, ...pageData.data];
          }
        }

        if (!isCancelled) setFilterOptionsRows(allRows);
      } catch (_) {
        if (!isCancelled) setFilterOptionsRows([]);
      }
    };

    loadFilterOptionsRows();

    return () => {
      isCancelled = true;
    };
  }, []);

  const hasRows = displayedRows.length > 0;
  // Encabezado de columna con su filtro (HeaderMultiFilter de siempre), con las clases del estándar.
  const th = (selected, onChange, options, placeholder, extra = {}, clase = TH) => (
    <th scope="col" className={clase}>
      <HeaderMultiFilter selected={selected} onChange={onChange} options={options} placeholder={placeholder} {...extra} />
    </th>
  );
  return (
    <section className={TARJETA_TABLA} aria-label="Actas administrativas" data-tabla-actas>
      {barra}
      <ActiveFilterChips
        groups={[
          { category: "Unidad de negocio", values: empresaSeleccionada, options: empresaOptions, onChange: setEmpresaSeleccionada },
          { category: "Folio", values: folioSeleccionado, options: folioOptions, onChange: setFolioSeleccionado },
          { category: "Empleado", values: empleadoSeleccionado, options: empleadoOptions, onChange: setEmpleadoSeleccionado },
          { category: "Tipo", values: tipoActaSeleccionado, options: tipoActaOptions, onChange: setTipoActaSeleccionado },
          { category: "Gravedad", values: gravedadSeleccionada, options: gravedadOptions, onChange: setGravedadSeleccionada },
          { category: "Fecha", values: fechaSeleccionada, options: fechaOptions, onChange: setFechaSeleccionada },
          { category: "Estado", values: estatusSeleccionado, options: estatusOptions, onChange: setEstatusSeleccionado, formatOption: etiquetaEstatus },
        ]}
        onClearAll={clearAllHeaderFilters}
      />
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" data-tabla-actas-estandar>
          <thead>
            <tr className={FILA_ENCABEZADO}>
              {th(empleadoSeleccionado, setEmpleadoSeleccionado, empleadoOptions, "Empleado", {}, TH_NOMBRE)}
              {th(folioSeleccionado, setFolioSeleccionado, folioOptions, "Folio")}
              {th(empresaSeleccionada, setEmpresaSeleccionada, empresaOptions, "Unidad de negocio")}
              {th(tipoActaSeleccionado, setTipoActaSeleccionado, tipoActaOptions, "Tipo de acta")}
              {th(gravedadSeleccionada, setGravedadSeleccionada, gravedadOptions, "Gravedad")}
              {th(fechaSeleccionada, setFechaSeleccionada, fechaOptions, "Fecha incidente")}
              {th(estatusSeleccionado, setEstatusSeleccionado, estatusOptions, "Estado", { formatOption: etiquetaEstatus })}
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {!hasRows ? (
              <tr><td colSpan={8} className={SIN_DATOS}>No hay registros de actas administrativas.</td></tr>
            ) : null}
            {displayedRows.map((acta) => (
              <tr key={acta.id_acta} data-acta={acta.id_acta} className={FILA_CLIC} onClick={() => onView?.(acta)}>
                <td className={CELDA_NOMBRE}>{employeeLabel(acta) || <span className={VACIO}>—</span>}</td>
                <td className="font-semibold">{acta.folio}</td>
                <td>{acta.unidad_negocio || acta.nombre_sucursal || acta.nombre_empresa || <span className={VACIO}>—</span>}</td>
                <td>{acta.nombre_tipo_acta}</td>
                <td>
                  {acta.gravedad_tipo ? (
                    <span className={etiqueta(acta.gravedad_tipo === "grave" ? "error" : "aviso")}>{acta.gravedad_tipo?.toUpperCase()}</span>
                  ) : <span className={VACIO}>—</span>}
                </td>
                <td>{dayjs(acta.fecha_incidente).format("DD/MM/YYYY")}</td>
                <td>
                  <span data-estatus-acta={String(acta.estatus || "").toLowerCase()} className={etiqueta(TONO_ESTATUS[String(acta.estatus || "").toLowerCase()])}>
                    {etiquetaEstatus(acta.estatus)}
                  </span>
                </td>
                <td className={CELDA_ACCIONES}>
                  {/* Ver (detalle + PDF y cambio de estatus), Editar (página por pasos) y Eliminar (confirmación). */}
                  <AccionesFila acciones={[
                    { accion: "ver", onClick: () => onView?.(acta) },
                    { accion: "editar", onClick: () => onEdit?.(acta) },
                    { accion: "eliminar", onClick: () => onDelete?.(acta) },
                  ]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default AdministrativeTable;
