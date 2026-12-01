"use client";

// Tabla de catálogo simple (Nombre + Unidad de negocio), ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md;
// referencia: permisos/PermisosTable.jsx). Une las tres tablas casi idénticas de Departamentos, Puestos y Estado civil
// (antes DepartamentosTable / PositionsTable / EstadoCivilTable con la misma lógica copiada); cada una queda como un
// envoltorio que solo dice qué campo leer. Misma lógica de siempre:
//   - la página del servidor (`${swrKey}&page=&limit=`) cuando no hay filtros;
//   - con filtros (buscador, o los filtros de columna HeaderMultiFilter de Nombre y Unidad), se filtra sobre TODAS las
//     filas (se piden de 500 en 500, igual que antes) y se pagina aquí;
//   - Editar / Eliminar por fila con AccionesFila (columna fija a la derecha); el alta («Nuevo …») va en el encabezado.
// Dibuja la fila de filtros (sin tarjeta) y la tarjeta de la tabla con BarraTabla arriba (10/50/100 y «1–10 de N»).
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { Inbox, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import HeaderMultiFilter from "@/components/tabla/HeaderMultiFilter";
import ActiveFilterChips from "@/components/tabla/ActiveFilterChips";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO,
  FILA_FILTROS, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
} from "@/components/tabla/estandar/estilos";

const unidadDe = (row) => row?.unidad_negocio || row?.nombre_sucursal || row?.empresa_nombre;
const unicos = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
const normal = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * swrKey: ruta del catálogo (con `?id_empresa=`). campoLista: arreglo de la respuesta («departamentos», «puestos»,
 * «estados_civiles»). campoNombre / campoId: campos de la fila. plural / singular: textos («departamentos»).
 * onEdit(fila, filasDeLaPagina), onDelete(id), onLoad(todas), onTotalChange(total): los mismos de antes.
 */
export default function TablaCatalogo({
  id_empresa, swrKey, campoLista, campoNombre = "nombre", campoId, plural, etiqueta,
  onEdit, onDelete, onTotalChange, onLoad,
}) {
  const showEmpresa = id_empresa === "all";
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [filterOptionsRows, setFilterOptionsRows] = useState([]);
  const [nombreSeleccionado, setNombreSeleccionado] = useState([]);
  const [empresaSeleccionada, setEmpresaSeleccionada] = useState([]);
  const [texto, setTexto] = useState("");

  const url = swrKey ? `${swrKey}${swrKey.includes("?") ? "&" : "?"}page=${page}&limit=${limit}` : null;
  const { data, error, isLoading } = useSWR(url, fetcherWithToken, swr_config);

  const pagina = useMemo(() => (Array.isArray(data?.[campoLista]) ? data[campoLista] : []), [data, campoLista]);
  const sourceRows = useMemo(
    () => (Array.isArray(filterOptionsRows) && filterOptionsRows.length > 0 ? filterOptionsRows : pagina),
    [filterOptionsRows, pagina],
  );

  const nombreOptions = useMemo(() => unicos(sourceRows.map((row) => row[campoNombre])), [sourceRows, campoNombre]);
  const empresaOptions = useMemo(() => unicos(sourceRows.map(unidadDe)), [sourceRows]);

  const q = normal(texto);
  const filteredRowsAll = useMemo(
    () => sourceRows.filter((row) => {
      const passNombre = nombreSeleccionado.length === 0 || nombreSeleccionado.includes(row[campoNombre]);
      const passEmpresa = !showEmpresa || empresaSeleccionada.length === 0 || empresaSeleccionada.includes(unidadDe(row));
      const passTexto = !q || normal(row[campoNombre]).includes(q) || normal(unidadDe(row)).includes(q);
      return passNombre && passEmpresa && passTexto;
    }),
    [sourceRows, nombreSeleccionado, empresaSeleccionada, showEmpresa, campoNombre, q],
  );

  const hayFiltros = nombreSeleccionado.length > 0 || (showEmpresa && empresaSeleccionada.length > 0) || Boolean(q);
  const total = hayFiltros ? filteredRowsAll.length : Number(data?.total ?? pagina.length);

  const displayedRows = useMemo(() => {
    if (!hayFiltros) return pagina;
    const offset = (page - 1) * limit;
    return filteredRowsAll.slice(offset, offset + limit);
  }, [hayFiltros, pagina, page, limit, filteredRowsAll]);

  const limpiar = () => {
    setNombreSeleccionado([]);
    setEmpresaSeleccionada([]);
    setTexto("");
  };

  useEffect(() => {
    if (data?.total && onTotalChange) onTotalChange(data.total);
  }, [data?.total, onTotalChange]);

  // Con filtros, si la página quedó fuera del total, regresa a la 1.
  useEffect(() => {
    if (!hayFiltros) return;
    const totalPages = Math.max(1, Math.ceil(filteredRowsAll.length / limit));
    if (page > totalPages) setPage(1);
  }, [hayFiltros, filteredRowsAll.length, page, limit]);

  useEffect(() => { setPage(1); }, [nombreSeleccionado, empresaSeleccionada, limit, texto]);

  useEffect(() => {
    setPage(1);
    setNombreSeleccionado([]);
    setEmpresaSeleccionada([]);
  }, [id_empresa]);

  // Todas las filas (para los filtros), de 500 en 500.
  useEffect(() => {
    let isCancelled = false;
    const cargar = async () => {
      if (!swrKey) {
        if (!isCancelled) setFilterOptionsRows([]);
        return;
      }
      try {
        const pageSize = 500;
        const sep = swrKey.includes("?") ? "&" : "?";
        const firstData = await fetcherWithToken(`${swrKey}${sep}page=1&limit=${pageSize}`);
        let allRows = Array.isArray(firstData?.[campoLista]) ? firstData[campoLista] : [];
        const totalRows = Number(firstData?.total || allRows.length);
        const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
        for (let currentPage = 2; currentPage <= totalPages; currentPage += 1) {
          const pageData = await fetcherWithToken(`${swrKey}${sep}page=${currentPage}&limit=${pageSize}`);
          if (Array.isArray(pageData?.[campoLista])) allRows = [...allRows, ...pageData[campoLista]];
        }
        if (!isCancelled) setFilterOptionsRows(allRows);
      } catch (_) {
        if (!isCancelled) setFilterOptionsRows([]);
      }
    };
    cargar();
    return () => { isCancelled = true; };
  }, [swrKey, campoLista]);

  useEffect(() => {
    if (onLoad) onLoad(sourceRows);
  }, [sourceRows, onLoad]);

  let cuerpo;
  if (isLoading) {
    cuerpo = <p className={SIN_DATOS}>Cargando {plural}…</p>;
  } else if (error) {
    cuerpo = <p className={`${SIN_DATOS} !text-red-500`}>Error al cargar {plural}</p>;
  } else {
    cuerpo = (
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" data-tabla-catalogo={campoLista}>
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th scope="col" className={TH_NOMBRE}>
                <span className="inline-flex items-center gap-1">
                  {etiqueta}
                  <HeaderMultiFilter selected={nombreSeleccionado} onChange={setNombreSeleccionado} options={nombreOptions} placeholder="" />
                </span>
              </th>
              {showEmpresa ? (
                <th scope="col" className={TH}>
                  <span className="inline-flex items-center gap-1">
                    Unidad de negocio
                    <HeaderMultiFilter selected={empresaSeleccionada} onChange={setEmpresaSeleccionada} options={empresaOptions} placeholder="" />
                  </span>
                </th>
              ) : null}
              <th scope="col" className={`${TH} w-full`} aria-hidden="true" />
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {displayedRows.map((row) => (
              <tr key={row[campoId]} className={FILA} data-fila-catalogo={row[campoId]}>
                <td className={CELDA_NOMBRE}>{row[campoNombre]}</td>
                {showEmpresa ? <td>{unidadDe(row) || <span className={VACIO}>—</span>}</td> : null}
                <td />
                <td className={CELDA_ACCIONES}>
                  <AccionesFila acciones={[
                    { accion: "editar", onClick: () => onEdit(row, pagina) },
                    { accion: "eliminar", onClick: () => onDelete(row[campoId]) },
                  ]} />
                </td>
              </tr>
            ))}
            {displayedRows.length === 0 ? (
              <tr>
                <td colSpan={showEmpresa ? 4 : 3}>
                  <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
                    <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><Inbox className="h-5 w-5" /></span>
                    <p className="m-0 text-[13px] text-slate-500">
                      {hayFiltros ? `No hay ${plural} para los filtros seleccionados.` : `No se encontraron ${plural}.`}
                    </p>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <div role="search" aria-label={`Filtros de ${plural}`} className={FILA_FILTROS}>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar {plural}</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar…"
            title={`Busca por nombre${showEmpresa ? " o unidad de negocio" : ""}`} className={BUSCADOR_CAMPO} data-buscar-catalogo />
        </label>
        <Button variant="ghost" onClick={limpiar} disabled={!hayFiltros} className={BOTON_LIMPIAR} data-accion="limpiar">
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>

      <section className={TARJETA_TABLA} aria-label={etiqueta}>
        <BarraTabla page={page} limit={limit} total={total} onPageChange={setPage} onLimitChange={setLimit} />
        <ActiveFilterChips
          groups={[
            { category: etiqueta, values: nombreSeleccionado, options: nombreOptions, onChange: setNombreSeleccionado },
            ...(showEmpresa
              ? [{ category: "Unidad de negocio", values: empresaSeleccionada, options: empresaOptions, onChange: setEmpresaSeleccionada }]
              : []),
          ]}
          onClearAll={() => { setNombreSeleccionado([]); setEmpresaSeleccionada([]); }}
        />
        {cuerpo}
      </section>
    </>
  );
}
