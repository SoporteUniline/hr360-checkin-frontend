/* eslint-disable react-hooks/exhaustive-deps */
"use client";

/**
 * Página: Panel de Vacaciones
 * - Replica la UI/UX esencial de Vacaciones.html en Next.js + shadcn/ui
 * - Conecta con backend: /api/checador/vacaciones/...
 * - Respeta el manejo por empresa: toma id_empresa desde AuthContext
 *
 * Relacionado con:
 * - Sidebar: src/components/Sidebar/nav-main.jsx (botón "Panel Vacaciones")
 * - Backend: redlab_back/modules/attendance/controllers/vacacionesController.js
 *            redlab_back/modules/attendance/routes/vacacionesRoutes.js
 */

import { NombreEmpleado } from "@/components/empleado/FichaEmpleado";
import React, { useEffect, useMemo, useState } from "react";
import axios from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import styles from "./vacaciones-theme.module.css";
import { formatDateDMY } from "@/lib/formatDate";
import AccesosRapidos from "@/components/AccesosRapidos";
import {
  CalendarDays,
  ChevronRight,
  ClipboardList,
  MoreHorizontal,
  RotateCcw,
  Search,
} from "lucide-react";
import { Combobox } from "@/components/Combobox";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { Pestanas } from "@/components/tabla/estandar/Segmentado";
import {
  BOTON_LIMPIAR,
  BUSCADOR,
  BUSCADOR_CAMPO,
  BUSCADOR_ICONO,
  CELDA_NOMBRE,
  DESPLAZA_TABLA,
  FILA,
  FILA_CLIC,
  FILA_ENCABEZADO,
  FILA_FILTROS,
  SELECT_FILTRO,
  SIN_DATOS,
  TARJETA_TABLA,
  TH,
  TH_NOMBRE,
  etiqueta,
} from "@/components/tabla/estandar/estilos";
import { enqueueSnackbar } from "notistack";

// Valor centinela de los Select (Radix no admite value="")
const TODOS = "__todos__";

function numberFormat(n) {
  try {
    return new Intl.NumberFormat("es-MX").format(n ?? 0);
  } catch {
    return String(n ?? 0);
  }
}

export default function VacacionesPage() {
  // Empresa actual (todo se maneja por empresa)
  const { dataUser } = useAuth();

  // Cerca de los otros useState
  const [unidadActiva, setUnidadActiva] = useState("all");
  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();
  const empresaActiva =
    unidadActiva === "all"
      ? "all"
      : String(unidadById[unidadActiva]?.id_empresa || "all");
  const empresaDetalleParam =
    empresaActiva && empresaActiva !== "all" ? Number(empresaActiva) : null;

  // Estado de datos
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState([]); // [{ id_empleado, nombre_completo, empresa, departamento, dias_* }]

  // Filtros (cliente)
  const [filterEmpleado, setFilterEmpleado] = useState("");
  const [filterDepartamento, setFilterDepartamento] = useState("");
  const [filterEstado, setFilterEstado] = useState(""); // "" | "con" | "sin"

  const [vistaPanel, setVistaPanel] = useState("resumen");

  // Paginación (cliente)
  // - Controla la paginación de BarraTabla (arriba de la tabla: 10/50/100 y «1–10 de N»)
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Buscador con sugerencias (typeahead)
  // - Lista de empleados coincidentes para seleccionar rápidamente
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [hoveredSuggestionIndex, setHoveredSuggestionIndex] = useState(-1);

  // Diálogos de detalle
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTitle, setDialogTitle] = useState("");
  const [detalleLoading, setDetalleLoading] = useState(false);
  const [detalleData, setDetalleData] = useState(null); // Respuesta del backend para cargados/tomados

  // Desplegable por fila (nuevo estilo)
  // - Controla qué empleado está expandido y qué pestaña se muestra (cargados|tomados)
  // - Cachea las respuestas por empleado para evitar refetch innecesario
  const [expandedRow, setExpandedRow] = useState(null);
  const [expandedTab, setExpandedTab] = useState("cargados");
  const [rowLoading, setRowLoading] = useState(false);
  const [cacheCargados, setCacheCargados] = useState({});
  const [cacheTomados, setCacheTomados] = useState({});

  const [cambiosMasivos, setCambiosMasivos] = useState({});
  const [guardandoMasivos, setGuardandoMasivos] = useState(false);

  // Cargar reporte principal
  useEffect(() => {
    const fetchData = async () => {
      if (!dataUser) return; // Ya no dependemos de idEmpresa fijo
      setLoading(true);
      try {
        const res = await axios.get(
          `/checador/vacaciones/reporte`,
          {
            params: { empresa: empresaActiva }, // Enviamos el estado dinámico
          },
        );
        setData(res.data || []);
      } catch (err) {
        setError("Error al cargar datos");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [empresaActiva, dataUser]); // Escucha cambios de empresa

  // Listas derivadas (departamentos únicos)
  const departamentos = useMemo(() => {
    const set = new Set(
      (data || [])
        .map((d) => d?.departamento)
        .filter((x) => x && x !== "Sin departamento"),
    );
    return Array.from(set).sort();
  }, [data]);

  // Filtrado cliente
  const datosFiltrados = useMemo(() => {
    let arr = data || [];

    if (filterEmpleado) {
      const v = filterEmpleado.toLowerCase();
      arr = arr.filter((d) => d?.nombre_completo?.toLowerCase().includes(v));
    }
    if (filterDepartamento) {
      arr = arr.filter((d) => d?.departamento === filterDepartamento);
    }
    if (filterEstado === "con") {
      arr = arr.filter((d) => (d?.dias_cargados ?? 0) > 0);
    } else if (filterEstado === "sin") {
      arr = arr.filter((d) => (d?.dias_cargados ?? 0) === 0);
    }
    return arr;
  }, [data, filterEmpleado, filterDepartamento, filterEstado]);

  // Sugerencias del buscador (máx 8 resultados)
  const sugerencias = useMemo(() => {
    if (!filterEmpleado) return [];
    const v = filterEmpleado.toLowerCase();
    return (data || [])
      .filter((d) => d?.nombre_completo?.toLowerCase().includes(v))
      .slice(0, 8);
  }, [filterEmpleado, data]);

  // Paginación derivada y recortes
  const totalRegistros = datosFiltrados.length;
  const totalPaginas = Math.max(1, Math.ceil(totalRegistros / rowsPerPage));
  const datosPagina = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    const end = start + rowsPerPage;
    return datosFiltrados.slice(start, end);
  }, [datosFiltrados, currentPage, rowsPerPage]);

  // Asegura que al cambiar filtros o tamaño de página, volvamos a página 1
  useEffect(() => {
    setCurrentPage(1);
  }, [filterEmpleado, filterDepartamento, filterEstado, rowsPerPage]);

  // Si el total de páginas cambia y la actual queda fuera de rango, la ajustamos
  useEffect(() => {
    if (currentPage > totalPaginas) {
      setCurrentPage(totalPaginas);
    }
  }, [totalPaginas]);

  // Selección desde sugerencias
  const handleSelectEmpleado = (emp) => {
    if (!emp) return;
    setFilterEmpleado(emp?.nombre_completo || "");
    setIsSuggestionsOpen(false);
    setCurrentPage(1);
  };

  // Cerrar el desplegable al cambiar filtros/paginación para evitar estados inconsistentes
  useEffect(() => {
    setExpandedRow(null);
  }, [
    filterEmpleado,
    filterDepartamento,
    filterEstado,
    currentPage,
    rowsPerPage,
  ]);

  // KPIs
  const kpis = useMemo(() => {
    const total = datosFiltrados.length;
    const conV = datosFiltrados.filter(
      (d) => (d?.dias_cargados ?? 0) > 0,
    ).length;
    const sinV = total - conV;
    const totalDias = datosFiltrados.reduce(
      (acc, d) => acc + (d?.dias_disponibles ?? 0),
      0,
    );
    return { total, conV, sinV, totalDias };
  }, [datosFiltrados]);

  // Helpers para nuevo panel desplegable
  const toggleExpand = async (idEmpleado, tab = "cargados") => {
    // Si ya está abierto y clickean la misma pestaña, colapsa
    if (expandedRow === idEmpleado && expandedTab === tab) {
      setExpandedRow(null);
      return;
    }
    setExpandedRow(idEmpleado);
    setExpandedTab(tab);
    // Carga perezosa
    await ensureRowDetalle(tab, idEmpleado);
  };

  const ensureRowDetalle = async (tipo, idEmpleado) => {
    const cache =
      tipo === "cargados"
        ? cacheCargados?.[idEmpleado]
        : cacheTomados?.[idEmpleado];
    if (cache) return;
    setRowLoading(true);
    try {
      const url = `/checador/vacaciones/${tipo}/${idEmpleado}`;
      const res = await axios.get(url, {
        params: empresaDetalleParam
          ? { empresa: empresaDetalleParam, id_empresa: empresaDetalleParam }
          : {},
      });
      if (tipo === "cargados") {
        setCacheCargados((prev) => ({ ...prev, [idEmpleado]: res.data }));
      } else {
        setCacheTomados((prev) => ({ ...prev, [idEmpleado]: res.data }));
      }
    } catch {
      if (tipo === "cargados") {
        setCacheCargados((prev) => ({ ...prev, [idEmpleado]: null }));
      } else {
        setCacheTomados((prev) => ({ ...prev, [idEmpleado]: null }));
      }
    } finally {
      setRowLoading(false);
    }
  };

  useEffect(() => {
    if (expandedRow) {
      // Asegura que al cambiar de pestaña se carguen datos si faltan
      ensureRowDetalle(expandedTab, expandedRow);
    }
  }, [expandedTab, expandedRow, empresaDetalleParam]);

  // Click sobre la fila: si está abierta, plegar SIEMPRE; si está cerrada, abrir con "cargados"
  const handleRowClick = async (idEmpleado) => {
    if (expandedRow === idEmpleado) {
      setExpandedRow(null);
      return;
    }
    setExpandedRow(idEmpleado);
    setExpandedTab("cargados");
    await ensureRowDetalle("cargados", idEmpleado);
  };

  const mesesCortos = [
    "Ene",
    "Feb",
    "Mar",
    "Abr",
    "May",
    "Jun",
    "Jul",
    "Ago",
    "Sep",
    "Oct",
    "Nov",
    "Dic",
  ];
  const rangoVacaciones = (vacaciones = []) => {
    if (!vacaciones.length) return "-";
    const fechas = vacaciones
      .map((v) => new Date(`${v.fecha}T00:00:00`))
      .sort((a, b) => a - b);
    const a = fechas[0];
    const b = fechas[fechas.length - 1];
    if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
      return `${mesesCortos[a.getMonth()]} ${a.getFullYear()}`;
    }
    return `${mesesCortos[a.getMonth()]} - ${
      mesesCortos[b.getMonth()]
    } ${b.getFullYear()}`;
  };
  const mesesLargos = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ];
  const diasSemana = [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
  ];
  const formatSpanishDate = (iso) => {
    const d = new Date(`${iso}T00:00:00`);
    return { day: d.getDate(), weekday: diasSemana[d.getDay()] };
  };
  const groupVacacionesByYearMonth = (vacaciones = []) => {
    const map = {};
    vacaciones.forEach((v) => {
      const date = new Date(`${v.fecha}T00:00:00`);
      const year = date.getFullYear();
      const month = date.getMonth();
      const key = `${year}-${month}`;
      if (!map[key]) map[key] = { year, month, vacaciones: [] };
      map[key].vacaciones.push({ ...v, _date: date });
    });
    const groups = Object.values(map);
    groups.forEach((g) => g.vacaciones.sort((a, b) => b._date - a._date));
    groups.sort((a, b) => b.year - a.year || b.month - a.month);
    return groups;
  };

  // Badges de colores según guía (días cargados/tomados/disponibles)
  const BadgeNum = ({ bg, text, children }) => (
    <span
      className="inline-flex min-w-7 justify-center rounded-lg px-2 py-0.5 text-[12px] font-semibold tabular-nums"
      style={{ backgroundColor: bg, color: text }}
    >
      {children}
    </span>
  );
  const badgeCargados = (n) => (
    <BadgeNum bg="#dbeafe" text="#1e40af">
      {numberFormat(n)}
    </BadgeNum>
  );
  const badgeTomados = (n) => (
    <BadgeNum bg="#fef3c7" text="#92400e">
      {numberFormat(n)}
    </BadgeNum>
  );
  const badgeDisponibles = (n) => {
    if ((n ?? 0) === 0)
      return (
        <BadgeNum bg="#fee2e2" text="#991b1b">
          {numberFormat(n)}
        </BadgeNum>
      );
    if ((n ?? 0) < 5)
      return (
        <BadgeNum bg="#fef3c7" text="#92400e">
          {numberFormat(n)}
        </BadgeNum>
      );
    return (
      <BadgeNum bg="#d1fae5" text="#065f46">
        {numberFormat(n)}
      </BadgeNum>
    );
  };

  // Acciones de detalle (cargados/tomados)
  const abrirDetalleCargados = async (idEmpleado) => {
    setDialogOpen(true);
    setDialogTitle("Días Cargados");
    await cargarDetalle("cargados", idEmpleado);
  };
  const abrirDetalleTomados = async (idEmpleado) => {
    setDialogOpen(true);
    setDialogTitle("Días Tomados");
    await cargarDetalle("tomados", idEmpleado);
  };
  const cargarDetalle = async (tipo, idEmpleado) => {
    setDetalleLoading(true);
    setDetalleData(null);
    try {
      const url = `/checador/vacaciones/${tipo}/${idEmpleado}`;
      const res = await axios.get(url, {
        params: empresaDetalleParam
          ? { empresa: empresaDetalleParam, id_empresa: empresaDetalleParam }
          : {},
      });
      setDetalleData(res.data);
    } catch {
      setDetalleData(null);
    } finally {
      setDetalleLoading(false);
    }
  };

  const limpiarFiltros = () => {
    setFilterEmpleado("");
    setFilterDepartamento("");
    setFilterEstado("");
    setUnidadActiva("all");
  };

  const cambiosPendientes = useMemo(() => {
    return Object.entries(cambiosMasivos)
      .map(([idEmpleado, valor]) => {
        const empleado = data.find(
          (e) => Number(e.id_empleado) === Number(idEmpleado),
        );

        if (!empleado) return null;

        const nuevo = Number(valor);
        const anterior = Number(empleado.dias_disponibles ?? 0);

        if (!Number.isInteger(nuevo) || nuevo === anterior) {
          return null;
        }

        return {
          id_empleado: Number(idEmpleado),
          dias_disponibles: nuevo,
        };
      })
      .filter(Boolean);
  }, [cambiosMasivos, data]);

  const guardarCambiosMasivos = async () => {
    if (cambiosPendientes.length === 0) return;

    setGuardandoMasivos(true);

    try {
      const { data: resultado } = await axios.patch(
        `/checador/vacaciones/masivas`,
        {
          cambios: cambiosPendientes,
        },
      );

      const res = await axios.get(
        `/checador/vacaciones/reporte`,
        {
          params: { empresa: empresaActiva },
        },
      );

      setData(res.data || []);
      setCambiosMasivos({});

      const actualizados = resultado?.actualizados ?? cambiosPendientes.length;

      enqueueSnackbar(
        `${actualizados} ${
          actualizados === 1 ? "empleado actualizado" : "empleados actualizados"
        } correctamente`,
        {
          variant: "success",
        },
      );
    } catch (error) {
      console.error("Error guardando vacaciones masivas:", error);

      enqueueSnackbar(
        error?.response?.data?.error ||
          "No se pudieron guardar los cambios de vacaciones",
        {
          variant: "error",
        },
      );
    } finally {
      setGuardandoMasivos(false);
    }
  };

  // Detalle de días cargados (periodos) dentro del panel insertado bajo la fila
  const renderDetalleCargados = (emp) => {
    const periodos = cacheCargados[emp.id_empleado]?.periodos ?? [];
    if (periodos.length === 0) {
      return <div className={SIN_DATOS}>No tiene periodos registrados</div>;
    }
    return (
      <table className="w-full max-w-3xl border-collapse rounded-xl bg-white">
        <thead>
          <tr className={FILA_ENCABEZADO}>
            <th className={TH}>Año</th>
            <th className={`${TH} text-center`}>Días</th>
            <th className={TH}>Inicio</th>
            <th className={TH}>Fin</th>
            <th className={`${TH} text-center`}>Estado</th>
          </tr>
        </thead>
        <tbody>
          {periodos.map((p) => (
            <tr key={`${p.id}-${p.anios}`} className={FILA}>
              <td className="font-semibold text-slate-800">Año {p?.anios}</td>
              <td className="text-center">{numberFormat(p?.dias)} días</td>
              <td>{p?.fecha_inicio ? formatDateDMY(p.fecha_inicio) : "-"}</td>
              <td>{p?.fecha_fin ? formatDateDMY(p.fecha_fin) : "-"}</td>
              <td className="text-center">
                <span className={etiqueta(p?.estado === "Activa" ? "exito" : "neutro")}>{p?.estado}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  // Detalle de días tomados: totales, período y los días agrupados por año y mes
  const renderDetalleTomados = (emp) => {
    const info = cacheTomados[emp.id_empleado];
    const vacaciones = info?.vacaciones ?? [];
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <span className="text-slate-500">
            Total días{" "}
            <b className="font-bold tabular-nums text-slate-900">{numberFormat(info?.total ?? vacaciones.length ?? 0)}</b>
          </span>
          <span className="text-slate-500">
            Período <b className="font-semibold text-slate-900">{rangoVacaciones(vacaciones)}</b>
          </span>
        </div>
        {vacaciones.length === 0 ? (
          <div className={SIN_DATOS}>No ha tomado vacaciones</div>
        ) : (
          <table className="w-full max-w-3xl border-collapse rounded-xl bg-white">
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th className={TH}>Día</th>
                <th className={TH}>Día de la semana</th>
                <th className={TH}>Notas</th>
              </tr>
            </thead>
            <tbody>
              {groupVacacionesByYearMonth(vacaciones).map((g) => (
                <React.Fragment key={`${g.year}-${g.month}`}>
                  <tr className="border-b border-gray-100 bg-slate-50/60">
                    <td colSpan={3} className="px-3 py-1.5 text-[12px] font-bold text-slate-600">
                      {mesesLargos[g.month]} {g.year}
                    </td>
                  </tr>
                  {g.vacaciones.map((v) => {
                    const f = formatSpanishDate(v.fecha);
                    return (
                      <tr key={v.id} className={FILA}>
                        <td className="font-semibold text-slate-800">{f.day}</td>
                        <td>
                          <span className={etiqueta("info")}>{f.weekday}</span>
                        </td>
                        <td className="text-slate-500">{v.notas || "Sin notas"}</td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  };

  const tabDetalle = (id, texto) => (
    <button
      type="button"
      aria-pressed={expandedTab === id}
      onClick={() => setExpandedTab(id)}
      className={`px-3 py-1.5 text-[13px] font-semibold transition-colors ${
        expandedTab === id ? "bg-[#2563EB] text-white" : "bg-white text-gray-600 hover:bg-gray-50"
      }`}
    >
      {texto}
    </button>
  );

  const colorDisponibles = (n) => (n === 0 ? "#991b1b" : n < 5 ? "#92400e" : "#065f46");

  const barraTabla = (
    <BarraTabla
      page={currentPage}
      limit={rowsPerPage}
      total={totalRegistros}
      onPageChange={setCurrentPage}
      onLimitChange={setRowsPerPage}
    />
  );

  return (
    <div className={`${styles.vacacionesTheme} space-y-5`}>
      <div>
        <EncabezadoPagina
          icono={CalendarDays}
          titulo="Panel de vacaciones"
          subtitulo="Control de días cargados, tomados y disponibles por empleado."
          acciones={
            <Pestanas
              etiqueta="Vistas de vacaciones"
              valor={vistaPanel}
              onElegir={setVistaPanel}
              opciones={[
                { id: "resumen", texto: "Panel", ayuda: "Días cargados, tomados y disponibles" },
                { id: "masivas", texto: "Masivas", ayuda: "Editar días disponibles de varios empleados" },
              ]}
            />
          }
        />
      </div>

      {/* Indicadores */}
      {vistaPanel === "resumen" && (
        <ResumenFranja
          cargando={loading}
          cifra={numberFormat(kpis.totalDias)}
          etiqueta={
            <>
              Días disponibles
              <br />
              del equipo
            </>
          }
          segmentos={[
            {
              id: "con",
              label: "Con vacaciones",
              n: kpis.conV,
              color: "#22c55e",
              activo: filterEstado === "con",
              onClick: () => setFilterEstado((prev) => (prev === "con" ? "" : "con")),
            },
            {
              id: "sin",
              label: "Sin vacaciones",
              n: kpis.sinV,
              color: "#94a3b8",
              activo: filterEstado === "sin",
              onClick: () => setFilterEstado((prev) => (prev === "sin" ? "" : "sin")),
            },
          ]}
        >
          <span className="px-1 text-xs font-semibold text-gray-500">
            Total empleados{" "}
            <b className="font-extrabold tabular-nums text-gray-900">{loading ? "—" : numberFormat(kpis.total)}</b>
          </span>
        </ResumenFranja>
      )}

      {/* Filtros */}
      <div className={FILA_FILTROS}>
        {/* Búsqueda de Empleado (Typeahead) */}
        <div className={BUSCADOR}>
          <Search className={BUSCADOR_ICONO} />
          <Input
            className={BUSCADOR_CAMPO}
            placeholder="Buscar empleado…"
            value={filterEmpleado}
            onChange={(e) => {
              setFilterEmpleado(e.target.value);
              setIsSuggestionsOpen(true);
              setHoveredSuggestionIndex(0);
            }}
            onFocus={() => setIsSuggestionsOpen(!!filterEmpleado)}
            onBlur={() => setTimeout(() => setIsSuggestionsOpen(false), 120)}
            onKeyDown={(e) => {
              if (!isSuggestionsOpen || sugerencias.length === 0) return;
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setHoveredSuggestionIndex((prev) => (prev + 1 >= sugerencias.length ? 0 : prev + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setHoveredSuggestionIndex((prev) => (prev - 1 < 0 ? sugerencias.length - 1 : prev - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                handleSelectEmpleado(sugerencias[hoveredSuggestionIndex] || sugerencias[0]);
              } else if (e.key === "Escape") {
                setIsSuggestionsOpen(false);
              }
            }}
          />
          {/* Sugerencias flotantes */}
          {isSuggestionsOpen && sugerencias.length > 0 && (
            <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 overflow-hidden rounded-xl border bg-white shadow-lg">
              <ul className="max-h-60 overflow-auto py-1">
                {sugerencias.map((emp, idx) => (
                  <li
                    key={emp.id_empleado}
                    onMouseDown={() => handleSelectEmpleado(emp)}
                    onMouseEnter={() => setHoveredSuggestionIndex(idx)}
                    className={`cursor-pointer px-3 py-2 text-[13px] ${
                      idx === hoveredSuggestionIndex ? "bg-blue-50 text-blue-700" : "text-gray-700"
                    }`}
                  >
                    {emp.nombre_completo}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <Combobox
          className={`${SELECT_FILTRO} justify-between bg-white`}
          options={[{ value: "all", label: "Todas las unidades de negocio" }, ...unidadOptions]}
          value={unidadActiva}
          onChange={(value) => setUnidadActiva(value || "all")}
          placeholder="Unidad de negocio"
          emptyText="No hay unidades disponibles."
        />

        <Select
          value={filterDepartamento || TODOS}
          onValueChange={(v) => setFilterDepartamento(v === TODOS ? "" : v)}
        >
          <SelectTrigger className={SELECT_FILTRO} aria-label="Departamento">
            <SelectValue placeholder="Departamento" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos los departamentos</SelectItem>
            {departamentos.map((d) => (
              <SelectItem key={d} value={d}>
                {d}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filterEstado || TODOS}
          onValueChange={(v) => setFilterEstado(v === TODOS ? "" : v)}
        >
          <SelectTrigger className={SELECT_FILTRO} aria-label="Estado vacaciones">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos los estados</SelectItem>
            <SelectItem value="con">Con vacaciones</SelectItem>
            <SelectItem value="sin">Sin vacaciones</SelectItem>
          </SelectContent>
        </Select>

        <Button onClick={limpiarFiltros} variant="ghost" className={BOTON_LIMPIAR}>
          <RotateCcw className="mr-1.5 h-4 w-4" />
          Limpiar
        </Button>
      </div>

      {vistaPanel === "resumen" ? (
        <div className={TARJETA_TABLA}>
          {barraTabla}
          {loading ? (
            <div className={SIN_DATOS}>Cargando datos...</div>
          ) : error ? (
            <div className="py-12 text-center text-sm text-red-500">{error}</div>
          ) : datosFiltrados.length === 0 ? (
            <div className={SIN_DATOS}>No se encontraron resultados</div>
          ) : (
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th className={TH_NOMBRE}>Empleado</th>
                    <th className={TH}>Departamento</th>
                    <th className={`${TH} text-center`}>Días cargados</th>
                    <th className={`${TH} text-center`}>Días tomados</th>
                    <th className={`${TH} text-center`}>Días disponibles</th>
                    <th className={`${TH} w-12`}>
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {datosPagina.map((emp) => {
                    const dDisp = emp?.dias_disponibles ?? 0;
                    const abierta = expandedRow === emp.id_empleado;
                    return (
                      <React.Fragment key={`emp-${emp.id_empleado}`}>
                        <tr className={FILA_CLIC} onClick={() => handleRowClick(emp.id_empleado)} aria-expanded={abierta}>
                          <td className={CELDA_NOMBRE}>
                            <span className="inline-flex items-center gap-1.5">
                              <ChevronRight
                                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${abierta ? "rotate-90" : ""}`}
                              />
                              <NombreEmpleado id={emp.id_empleado}>{emp.nombre_completo}</NombreEmpleado>
                            </span>
                          </td>
                          <td>{emp.departamento}</td>
                          <td className="text-center">{badgeCargados(emp.dias_cargados)}</td>
                          <td className="text-center">{badgeTomados(emp.dias_tomados)}</td>
                          <td className="text-center">{badgeDisponibles(dDisp)}</td>
                          <td className="text-right" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu modal={false}>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8"
                                  title="Más acciones"
                                  aria-label={`Más acciones de ${emp.nombre_completo}`}
                                >
                                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="min-w-44">
                                <DropdownMenuItem onSelect={() => toggleExpand(emp.id_empleado, "cargados")}>
                                  <ClipboardList aria-hidden="true" /> Ver días cargados
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => toggleExpand(emp.id_empleado, "tomados")}>
                                  <CalendarDays aria-hidden="true" /> Ver días tomados
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                        {abierta ? (
                          <tr className="border-b border-gray-100">
                            <td colSpan={6} className="bg-slate-50/60 px-6 py-4 text-[13px] text-slate-700">
                              <div className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-2">
                                <div
                                  role="group"
                                  aria-label="Detalle de vacaciones"
                                  className="inline-flex overflow-hidden rounded-xl border border-gray-200"
                                >
                                  {tabDetalle("cargados", "Días cargados")}
                                  {tabDetalle("tomados", "Días tomados")}
                                </div>
                                {/* Resumen del empleado */}
                                <span className="text-slate-500">
                                  Cargados{" "}
                                  <b className="font-bold tabular-nums text-slate-900">{numberFormat(emp.dias_cargados)}</b>
                                </span>
                                <span className="text-slate-500">
                                  Tomados{" "}
                                  <b className="font-bold tabular-nums text-slate-900">{numberFormat(emp.dias_tomados)}</b>
                                </span>
                                <span className="text-slate-500">
                                  Disponibles{" "}
                                  <b className="font-bold tabular-nums" style={{ color: colorDisponibles(dDisp) }}>
                                    {numberFormat(dDisp)}
                                  </b>
                                </span>
                              </div>
                              {rowLoading ? (
                                <div className="py-8 text-center text-slate-400">Cargando...</div>
                              ) : expandedTab === "cargados" ? (
                                renderDetalleCargados(emp)
                              ) : (
                                renderDetalleTomados(emp)
                              )}
                            </td>
                          </tr>
                        ) : null}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className={TARJETA_TABLA}>
            {barraTabla}
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th className={TH_NOMBRE}>Empleado</th>
                    <th className={TH}>Departamento</th>
                    <th className={`${TH} text-center`}>Días disponibles</th>
                  </tr>
                </thead>
                <tbody>
                  {datosPagina.map((emp) => (
                    <tr key={emp.id_empleado} className={FILA}>
                      <td className={CELDA_NOMBRE}>
                        <NombreEmpleado id={emp.id_empleado}>{emp.nombre_completo}</NombreEmpleado>
                      </td>
                      <td>{emp.departamento}</td>
                      <td className="text-center">
                        <Input
                          type="number"
                          step="1"
                          value={cambiosMasivos[emp.id_empleado] ?? emp.dias_disponibles ?? 0}
                          onChange={(e) => {
                            const value = e.target.value;
                            setCambiosMasivos((prev) => ({
                              ...prev,
                              [emp.id_empleado]: value,
                            }));
                          }}
                          className="mx-auto h-8 w-24 rounded-lg text-center text-[13px]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {cambiosPendientes.length > 0 && (
            <div className="fixed bottom-5 right-5 z-50 flex items-center gap-4 rounded-xl border border-gray-200 bg-white/95 px-4 py-3 shadow-[0_12px_35px_rgba(15,23,42,0.18)] backdrop-blur">
              <div className="hidden sm:block min-w-[145px] text-sm text-slate-500">
                <span className="font-bold text-[#2563EB]">
                  {cambiosPendientes.length}
                </span>{" "}
                cambio{cambiosPendientes.length === 1 ? "" : "s"} pendiente
                {cambiosPendientes.length === 1 ? "" : "s"}
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={guardandoMasivos}
                  onClick={() => setCambiosMasivos({})}
                >
                  Descartar
                </Button>

                <Button
                  disabled={guardandoMasivos}
                  onClick={guardarCambiosMasivos}
                  size="lg"
                >
                  {guardandoMasivos ? "Guardando..." : "Guardar cambios"}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Diálogo de detalles */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="p-0 overflow-hidden max-w-[95vw] sm:max-w-2xl">
          <DialogHeader className="p-5 bg-brand text-white">
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <span className="grid size-9 place-items-center rounded-lg bg-white/15">
                <CalendarDays className="size-5 text-white" />
              </span>
              {dialogTitle}
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto p-5">
            {detalleLoading ? (
              <div className="text-center text-slate-400 py-10">
                Cargando...
              </div>
            ) : !detalleData ? (
              <div className="text-center text-slate-400 py-10">Sin datos</div>
            ) : dialogTitle.includes("Cargados") ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                    <div>
                      <div className="text-[11px] uppercase text-slate-500">
                        Nombre
                      </div>
                      <div className="font-semibold">
                        <NombreEmpleado id={detalleData?.empleado?.id_empleado}>{detalleData?.empleado?.nombre_completo}</NombreEmpleado>
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] uppercase text-slate-500">
                        Empresa
                      </div>
                      <div className="font-semibold">
                        {detalleData?.empleado?.empresa}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] uppercase text-slate-500">
                        Departamento
                      </div>
                      <div className="font-semibold">
                        {detalleData?.empleado?.departamento}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  {(detalleData?.periodos ?? []).length === 0 ? (
                    <div className="text-center text-slate-400 py-6">
                      No tiene periodos registrados
                    </div>
                  ) : (
                    (detalleData?.periodos ?? []).map((p) => {
                      const activa = p?.estado === "Activa";
                      return (
                        <div key={p.id} className="rounded-xl border border-slate-200 p-4">
                          <div className="flex items-center justify-between mb-1">
                            <div className="font-semibold">Año {p?.anios}</div>
                            <div className="text-xl font-bold text-emerald-600">
                              {numberFormat(p?.dias)} días
                            </div>
                          </div>
                          <div className="text-sm text-slate-500 mb-2">
                            {p?.fecha_inicio
                              ? formatDateDMY(p?.fecha_inicio)
                              : "-"}{" "}
                            → {p?.fecha_fin ? formatDateDMY(p?.fecha_fin) : "-"}
                          </div>
                          <Badge variant={activa ? "default" : "secondary"}>
                            {p?.estado}
                          </Badge>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                    <div>
                      <div className="text-[11px] uppercase text-slate-500">
                        Nombre
                      </div>
                      <div className="font-semibold">
                        <NombreEmpleado id={detalleData?.empleado?.id_empleado}>{detalleData?.empleado?.nombre_completo}</NombreEmpleado>
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] uppercase text-slate-500">
                        Empresa
                      </div>
                      <div className="font-semibold">
                        {detalleData?.empleado?.empresa}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] uppercase text-slate-500">
                        Total días tomados
                      </div>
                      <div className="font-bold text-red-600">
                        {numberFormat(detalleData?.total)} días
                      </div>
                    </div>
                  </div>
                </div>
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <div className="max-h-[400px] overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50/80">
                          <TableHead className="text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                            Fecha
                          </TableHead>
                          <TableHead className="text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                            Notas
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(detalleData?.vacaciones ?? []).length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={2} className="text-center">
                              No ha tomado vacaciones
                            </TableCell>
                          </TableRow>
                        ) : (
                          (detalleData?.vacaciones ?? []).map((v) => (
                            <TableRow key={v.id}>
                              <TableCell className="font-semibold">
                                {v.fecha}
                              </TableCell>
                              <TableCell className="text-sm text-slate-500">
                                {v.notas || "-"}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
      <AccesosRapidos />
    </div>
  );
}
