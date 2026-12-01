"use client";

import { demoCompartida } from "@/lib/demo-compartida.mjs";
import useEmpleadosData from "@/hooks/useEmpleadosData";
import EmpleadosTable from "./EmpleadosTable";
import LoadingTable from "@/components/LoadingTable";
import ErrorPage from "@/components/ErrorPage";
import { useEffect, useState } from "react";
import { cargarListadoEmpleados, fetcherWithToken } from "@/lib/fetcher";

const EMPTY_FILTERS = {};

export default function EmpleadosDataContainer({
  camposConfigurados = [],
  camposFiltros = EMPTY_FILTERS,
  idEmpresa,
  page,
  limit,
  filtroNombre,
  departamento,
  estado,
  setPage,
  // (01/12/2026, estándar de listas) Registros por página (10/50/100) en la barra de la tabla; la pestaña de estado
  // vive en page.jsx y los conteos por estado suben con onConteosEstado.
  setLimit,
  estadoTab,
  onConteosEstado,
  abrirFormulario,
  // (29/11/2026) El lápiz «Editar» de cada renglón va a /panel/empleados/[id]/editar.
  editarEmpleado,
  fechaDesde,
  resetFilters,
  visibleColumns,
  limpiarFiltrosToken,
  refreshSincronizacionToken,
  onEmployeeChanged,
}) {
  const [filterOptionsRows, setFilterOptionsRows] = useState([]);
  const [headerFilterMeta, setHeaderFilterMeta] = useState({
    active: false,
    total: 0,
  });
  const [cachedData, setCachedData] = useState(null);

  const { data, error, isLoading, mutate } = useEmpleadosData(
    idEmpresa,
    page,
    limit,
    filtroNombre,
    departamento,
    estado,
    fechaDesde,
    camposFiltros,
  );

  useEffect(() => {
    if (data) setCachedData(data);
  }, [data]);

  useEffect(() => {
    let isCancelled = false;

    const loadFilterOptionsRows = async () => {
      if (!idEmpresa) {
        if (!isCancelled) setFilterOptionsRows([]);
        return;
      }

      try {
        const countParams = new URLSearchParams({
          empresa: String(idEmpresa),
          page: "1",
          limit: "1",
        });

        if (filtroNombre) countParams.append("nombre", filtroNombre);
        if (departamento) countParams.append("departamento", departamento);
        if (estado) countParams.append("estado", estado);
        if (fechaDesde) countParams.append("fechaDesde", fechaDesde);

        if (Object.keys(camposFiltros).length) countParams.append("campos", JSON.stringify(camposFiltros));

        if (demoCompartida) {
          const { data: filas } = await cargarListadoEmpleados(`/checador/empleados?${countParams}`);
          if (!isCancelled) setFilterOptionsRows(filas);
          return;
        }

        const countData = await fetcherWithToken(
          `/checador/empleados?${countParams.toString()}`,
        );

        const total = Number(countData?.total || 0);

        if (total === 0) {
          if (!isCancelled) setFilterOptionsRows([]);
          return;
        }

        const allParams = new URLSearchParams(countParams);
        allParams.set("limit", String(total));

        const allData = await fetcherWithToken(
          `/checador/empleados?${allParams.toString()}`,
        );

        if (!isCancelled) {
          setFilterOptionsRows(
            Array.isArray(allData?.data) ? allData.data : [],
          );
        }
      } catch (fetchError) {
        if (!isCancelled) setFilterOptionsRows([]);
      }
    };

    loadFilterOptionsRows();

    return () => {
      isCancelled = true;
    };
  }, [
    idEmpresa,
    filtroNombre,
    departamento,
    estado,
    fechaDesde,
    refreshSincronizacionToken,
    camposFiltros,
  ]);

  const effectiveData = data || cachedData;

  useEffect(() => {
    if (!headerFilterMeta.active) return;
    const totalPages = Math.max(1, Math.ceil(headerFilterMeta.total / limit));
    if (page > totalPages) setPage(1);
  }, [headerFilterMeta, page, limit, setPage]);

  // Antes estos dos casos devolvían el elemento suelto y page.jsx no lo pintaba (destructura { ui }).
  if (isLoading && !effectiveData)
    return { ui: <LoadingTable rows={10} />, data: null, mutate };
  if (error)
    return {
      ui: <ErrorPage message={error?.message || "Error al cargar empleados"} />,
      data: null,
      mutate,
    };

  const empleados = effectiveData?.data || [];

  return {
    ui: (
      <EmpleadosTable
        camposConfigurados={camposConfigurados}
        empleados={empleados}
        filterOptionsRows={filterOptionsRows}
        abrirFormulario={abrirFormulario}
        editarEmpleado={editarEmpleado}
        mutate={mutate}
        page={page}
        limit={limit}
        resetFilters={resetFilters}
        onHeaderFilteringMetaChange={setHeaderFilterMeta}
        visibleColumns={visibleColumns}
        limpiarFiltrosToken={limpiarFiltrosToken}
        onEmployeeChanged={onEmployeeChanged}
        estadoTab={estadoTab}
        onConteosEstado={onConteosEstado}
        // La paginación va arriba, en la barra de la tabla (ya no hay TablePagination abajo).
        total={
          headerFilterMeta.active
            ? headerFilterMeta.total
            : effectiveData?.total || 0
        }
        onPageChange={setPage}
        onLimitChange={setLimit}
      />
    ),
    data: effectiveData,
    mutate,
  };
}
