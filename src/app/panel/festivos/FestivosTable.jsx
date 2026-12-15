"use client";

// Tabla de días festivos, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md; referencia:
// permisos/PermisosTable.jsx): TARJETA_TABLA con BarraTabla arriba (antes TablePagination abajo), filtros de columna
// (HeaderMultiFilter) y sus chips, una línea por festivo y Editar / Eliminar con AccionesFila fijas a la derecha.
// Misma lógica de filtros y paginación de siempre.

import { Inbox } from "lucide-react";
import useSWR from "swr";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import { useEffect, useMemo, useState } from "react";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
} from "@/components/tabla/estandar/estilos";
import HeaderMultiFilter from "@/components/tabla/HeaderMultiFilter";
import ActiveFilterChips from "@/components/tabla/ActiveFilterChips";

function formatDateDMYLocal(dateStr) {
  if (!dateStr) return "-";

  const [year, month, day] = dateStr.split("T")[0].split("-");

  if (!year || !month || !day) return "-";

  return `${day}/${month}/${year}`;
}

export default function FestivosTable({
  id_empresa,
  swrKey,
  onEdit,
  onDelete,
  onLoad,
}) {
  const [page, setPage] = useState(1);
  // 10 por página (10/50/100 de BarraTabla; antes 15 fijo).
  const [limit, setLimit] = useState(10);
  const [filterOptionsRows, setFilterOptionsRows] = useState([]);
  const [headerFilterMeta, setHeaderFilterMeta] = useState({
    active: false,
    total: 0,
  });
  const [unidadSeleccionada, setUnidadSeleccionada] = useState([]);
  const [fechaSeleccionada, setFechaSeleccionada] = useState([]);
  const [descripcionSeleccionada, setDescripcionSeleccionada] = useState([]);

  const url = swrKey
    ? `${swrKey}${swrKey.includes("?") ? "&" : "?"}page=${page}&limit=${limit}`
    : null;

  const { data, error, isLoading } = useSWR(url, fetcherWithToken, swr_config);

  const festivos = Array.isArray(data?.festivos) ? data.festivos : [];
  const sourceRows = useMemo(
    () =>
      Array.isArray(filterOptionsRows) && filterOptionsRows.length > 0
        ? filterOptionsRows
        : festivos,
    [filterOptionsRows, festivos],
  );

  const uniqueOptions = (values) =>
    [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

  const unidadOptions = useMemo(
    () =>
      uniqueOptions(
        sourceRows.map(
          (row) =>
            row.unidad_negocio || row.nombre_sucursal || row.sucursal || row.empresa_nombre,
        ),
      ),
    [sourceRows],
  );
  const fechaOptions = useMemo(
    () =>
      uniqueOptions(
        sourceRows.map((row) =>
          row.fecha ? formatDateDMYLocal(row.fecha) : null,
        ),
      ),
    [sourceRows],
  );
  const descripcionOptions = useMemo(
    () => uniqueOptions(sourceRows.map((row) => row.descripcion)),
    [sourceRows],
  );

  const filteredRowsAll = useMemo(
    () =>
      sourceRows.filter((row) => {
        const unidad =
          row.unidad_negocio || row.nombre_sucursal || row.sucursal || row.empresa_nombre;
        const fecha = row.fecha ? formatDateDMYLocal(row.fecha) : null;
        const descripcion = row.descripcion;
        const passUnidad =
          unidadSeleccionada.length === 0 ||
          unidadSeleccionada.includes(unidad);
        const passFecha =
          fechaSeleccionada.length === 0 || fechaSeleccionada.includes(fecha);
        const passDescripcion =
          descripcionSeleccionada.length === 0 ||
          descripcionSeleccionada.includes(descripcion);
        return passUnidad && passFecha && passDescripcion;
      }),
    [
      sourceRows,
      unidadSeleccionada,
      fechaSeleccionada,
      descripcionSeleccionada,
    ],
  );

  const hasActiveHeaderFilters =
    unidadSeleccionada.length > 0 ||
    fechaSeleccionada.length > 0 ||
    descripcionSeleccionada.length > 0;

  const displayedRows = useMemo(() => {
    if (!hasActiveHeaderFilters) return festivos;
    const offset = (page - 1) * limit;
    return filteredRowsAll.slice(offset, offset + limit);
  }, [hasActiveHeaderFilters, festivos, page, limit, filteredRowsAll]);

  const clearAllHeaderFilters = () => {
    setUnidadSeleccionada([]);
    setFechaSeleccionada([]);
    setDescripcionSeleccionada([]);
  };

  useEffect(() => {
    setHeaderFilterMeta({
      active: hasActiveHeaderFilters,
      total: filteredRowsAll.length,
    });
  }, [hasActiveHeaderFilters, filteredRowsAll.length]);

  useEffect(() => {
    if (!headerFilterMeta.active) return;
    const totalPages = Math.max(1, Math.ceil(headerFilterMeta.total / limit));
    if (page > totalPages) setPage(1);
  }, [headerFilterMeta, page, limit]);

  useEffect(() => {
    let isCancelled = false;

    const loadFilterOptionsRows = async () => {
      if (!swrKey) {
        if (!isCancelled) setFilterOptionsRows([]);
        return;
      }

      try {
        const pageSize = 500;
        const firstUrl = `${swrKey}${
          swrKey.includes("?") ? "&" : "?"
        }page=1&limit=${pageSize}`;
        const firstData = await fetcherWithToken(firstUrl);
        let allRows = Array.isArray(firstData?.festivos) ? firstData.festivos : [];
        const totalRows = Number(firstData?.total || allRows.length);
        const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));

        for (let currentPage = 2; currentPage <= totalPages; currentPage += 1) {
          const pageUrl = `${swrKey}${
            swrKey.includes("?") ? "&" : "?"
          }page=${currentPage}&limit=${pageSize}`;
          const pageData = await fetcherWithToken(pageUrl);
          if (Array.isArray(pageData?.festivos)) {
            allRows = [...allRows, ...pageData.festivos];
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
  }, [swrKey]);

  useEffect(() => {
    if (onLoad) {
      onLoad(festivos);
    }
  }, [festivos, onLoad]);

  let cuerpo;
  if (isLoading) {
    cuerpo = <p className={SIN_DATOS}>Cargando…</p>;
  } else if (error) {
    cuerpo = <p className={`${SIN_DATOS} !text-red-500`}>Error al cargar festivos</p>;
  } else if (festivos.length === 0) {
    cuerpo = (
      <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
        <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><Inbox className="h-5 w-5" /></span>
        <p className="m-0 text-[13px] text-slate-500">No se encontraron días festivos.</p>
      </div>
    );
  } else {
    cuerpo = (
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" data-tabla-festivos>
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th scope="col" className={TH_NOMBRE}>
                <span className="inline-flex items-center gap-1">
                  Unidad de negocio
                  <HeaderMultiFilter selected={unidadSeleccionada} onChange={setUnidadSeleccionada} options={unidadOptions} placeholder="" />
                </span>
              </th>
              <th scope="col" className={TH}>
                <span className="inline-flex items-center gap-1">
                  Fecha
                  <HeaderMultiFilter selected={fechaSeleccionada} onChange={setFechaSeleccionada} options={fechaOptions} placeholder="" />
                </span>
              </th>
              <th scope="col" className={`${TH} w-full`}>
                <span className="inline-flex items-center gap-1">
                  Descripción
                  <HeaderMultiFilter selected={descripcionSeleccionada} onChange={setDescripcionSeleccionada} options={descripcionOptions} placeholder="" />
                </span>
              </th>
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {displayedRows.map((festivo) => (
              <tr key={festivo.id} className={FILA} data-festivo={festivo.id}>
                <td className={CELDA_NOMBRE}>
                  {festivo.unidad_negocio || festivo.nombre_sucursal || festivo.sucursal || festivo.empresa_nombre || <span className={VACIO}>—</span>}
                </td>
                <td>{festivo.fecha ? formatDateDMYLocal(festivo.fecha) : <span className={VACIO}>—</span>}</td>
                <td>{festivo.descripcion}</td>
                <td className={CELDA_ACCIONES}>
                  <AccionesFila acciones={[
                    { accion: "editar", onClick: () => onEdit(festivo, festivos) },
                    { accion: "eliminar", onClick: () => onDelete(festivo.id) },
                  ]} />
                </td>
              </tr>
            ))}
            {displayedRows.length === 0 && (
              <tr>
                <td colSpan={4} className={SIN_DATOS}>No hay días festivos para los filtros seleccionados.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section className={TARJETA_TABLA} aria-label="Días festivos">
      <BarraTabla
        page={page}
        limit={limit}
        total={Number((headerFilterMeta.active ? headerFilterMeta.total : data?.total) ?? 0)}
        onPageChange={setPage}
        onLimitChange={setLimit}
      />
      <ActiveFilterChips
        groups={[
          { category: "Unidad de negocio", values: unidadSeleccionada, options: unidadOptions, onChange: setUnidadSeleccionada },
          { category: "Fecha", values: fechaSeleccionada, options: fechaOptions, onChange: setFechaSeleccionada },
          { category: "Descripción", values: descripcionSeleccionada, options: descripcionOptions, onChange: setDescripcionSeleccionada },
        ]}
        onClearAll={clearAllHeaderFilters}
      />
      {cuerpo}
    </section>
  );
}
