import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import LocalClockRows from '@/components/Clock/LocalClockRows';
import AsistenciaRow from "./AsistenciaRow";
import { Button } from "@/components/ui/button";
import { Plus, FileSpreadsheet } from "lucide-react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { useEmpresaTimezone } from "@/context/AuthContext";
import { useEffect, useMemo, useState } from "react";
import HeaderMultiFilter from "@/components/tabla/HeaderMultiFilter";
import ActiveFilterChips from "@/components/tabla/ActiveFilterChips";
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronDown } from "lucide-react";
import { calcularResumenJornada, formatearMinutos } from "@/utils/asistenciaHoras";
import { resumenCambios } from "@/lib/asistencia/cambios.mjs";
import { crearFormateadorCambios } from "./CeldaEditado";
import { esEditado, resumenHorasSaldadas } from "@/lib/asistencia/horasSaldadas.mjs";
import { useSnackbar } from "notistack";
import useHorasExtra from "@/hooks/useHorasExtra";
import AccionesMasivas from "./AccionesMasivas";
import { diaFila, estadoFila } from "@/lib/asistencia/relojDia.mjs";
import { minutosDescanso, sinSalidaAComer } from "@/lib/asistencia/jornada.mjs";
import { ahoraBase, textoComida } from "@/lib/reporte/comida.mjs";
import {
  ETIQUETAS_ESTADO, cambiosAutorizar, cambiosNoAutorizar, cambiosQuitar,
  estadoHorasExtra, etiquetaHorasExtra, ordenarPorHorasExtra,
} from "@/lib/asistencia/horasExtra.mjs";

import { FIJA_RELOJ, derechaEstado, derechaMotivo, fijaEstado, fijaMotivo } from "./columnasFijas";
import { permisoFila } from "@/lib/asistencia/tiposGoce.mjs";
import { estadoMotivo, textoColumnaEstado } from "@/lib/asistencia/quePasoMotivo.mjs";
import { AGRUPAR_SITUACION } from "@/lib/asistencia/situacionHoy.mjs";
import { compararNombres } from "@/lib/ordenEmpleados.mjs";
import {
  SIN_PORCENTAJE, aplanarArbol, armarArbol, normalizarNiveles, rutasDelNivel, textoPorcentaje, textoRegistros,
} from "@/lib/asistencia/agruparNiveles.mjs";
import { BarraPlegado } from "./AgruparNiveles";
import { PUNTO_GRUPO } from "@/app/panel/monitor/comunes";
// (16/12/2026, INC descargas cortadas) Código pesado con reintentos y mensaje claro si no llega (lib/cargaSegura.mjs).
import { cargarCodigo, mensajeDeAccion } from "@/lib/cargaSegura.mjs";

// ExcelJS (~900 KB) se descarga y evalúa solo al exportar, no al entrar a Asistencias (27/11/2026, rendimiento en celular).
const cargarExportador = () => cargarCodigo(() => import("@/utils/exportExcelJS"), { que: "el Excel" }).then((m) => m.exportToExcel);

dayjs.extend(utc);
dayjs.extend(timezone);

// Registro de columnas renderizables de la tabla de asistencias, en orden de
// aparición. `extra: true` marca las columnas controladas por
// `mostrarCamposExtras` (campos extras).
export const COLUMNAS_ASISTENCIA = [
  { key: "empleado", label: "Empleado", extra: false },
  { key: "unidad", label: "Unidad", extra: false },
  { key: "codigo", label: "Código", extra: true },
  { key: "departamento", label: "Departamento", extra: false },
  { key: "fecha", label: "Fecha", extra: false },
  { key: "entrada", label: "Entrada", extra: false },
  { key: "salida", label: "Salida", extra: false },
  { key: "jornada", label: "Jornada", extra: false },
  { key: "comida", label: "Comida", extra: false },
  { key: "hrs_extra", label: "Horas extra", extra: false },
  { key: "goce", label: "Goce", extra: false },
  { key: "correccion", label: "Editado", extra: false },
  { key: "dia", label: "Día (festivo / domingo)", extra: false },
  { key: "estado_asistencia", label: "Estado", extra: false },
  { key: "motivo", label: "Motivo", extra: false },
  { key: "reloj", label: "Reloj", extra: false },
  { key: "notas", label: "Observaciones", extra: true },
];
// Columnas nuevas del reloj: se muestran una vez aunque haya columnas guardadas (ver page.jsx).
export const COLUMNAS_RELOJ_NUEVAS = ["dia", "estado_asistencia", "motivo", "reloj"];

const EXTRA_COLUMN_KEYS = new Set(
  COLUMNAS_ASISTENCIA.filter((col) => col.extra).map((col) => col.key),
);

// Clases base para los th (header sticky dentro del contenedor con scroll)
const TH_STICKY = "sticky top-0 z-10 h-10 whitespace-nowrap bg-slate-50 align-middle text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-500";

export default function AsistenciaTable({
  localEvents = [],
  filtrados,
  departamentosCatalogo,
  fecha,
  readOnly = false, // Si true, oculta acciones/botones (vista informativa)
  editingRowId,
  editingRowData,
  isSaving,
  empleados,
  tiposPermiso,
  handleEditClick,
  handleCancelEdit,
  handleActualizarBase,
  handleRestoreOriginal,
  handleFieldChange,
  handleSaveClick,
  mutateAsistencia,
  mostrarCamposExtras,
  abrirFormulario,
  onResetFilters,
  empresaActiva,
  filterOptionsRows,
  cargarPeriodoParaExportar,
  indiceFestivos = null,
  page = 1,
  limit = 10,
  onHeaderFilteringMetaChange,
  sortConfig,
  setSortConfig,
  setPage,
  visibleColumns,
  onRowClick,
  // (30/11/2026) Niveles de «Agrupar» (["anio", "empleado", "tipo"]; un texto viejo vale como un nivel).
  agrupar = null,
  // ¿Ya llegó TODO el periodo para agrupar? "completo" | "cargando" | "error" (ver AsistenciaDataContainer).
  periodoEstado = "completo",
  footer = null,
  soloHorasExtra = false,
  soloSinComida = false,
  // «Control de horas extra»: columnas Decidió / Semana / Alertas y filtro de estados desde las tarjetas.
  control = null,
  estadosHorasExtra = null,
  ocultarRegistroMasivo = false,
  onAbrirReloj = null,
}) {
  // Para el Excel usamos la zona de la primera empresa visible (o la activa como fallback)
  const fallbackTimezone = useEmpresaTimezone(empresaActiva);
  const userTimezone = filtrados?.[0]?.zona_horaria || fallbackTimezone;
  const DB_TIMEZONE = "America/Mexico_City";
  const [empleadoSeleccionado, setEmpleadoSeleccionado] = useState([]);
  const [unidadSeleccionada, setUnidadSeleccionada] = useState([]);
  const [departamentoSeleccionado, setDepartamentoSeleccionado] = useState([]);
  const [tipoSeleccionado, setTipoSeleccionado] = useState([]);
  const [asistioSeleccionado, setAsistioSeleccionado] = useState([]);
  const [goceSeleccionado, setGoceSeleccionado] = useState([]);
  const [horasExtraSeleccionado, setHorasExtraSeleccionado] = useState([]);
  useEffect(() => {
    if (Array.isArray(estadosHorasExtra)) setHorasExtraSeleccionado(estadosHorasExtra);
  }, [estadosHorasExtra]);
  const [festivoSeleccionado, setFestivoSeleccionado] = useState([]);
  const [autorizacionSeleccionada, setAutorizacionSeleccionada] = useState([]);
  const [correccionSeleccionada, setCorreccionSeleccionada] = useState([]);
  const [estadoAsistenciaSeleccionado, setEstadoAsistenciaSeleccionado] =
    useState([]);

  // Visibilidad de columnas: si `visibleColumns` viene (no vacío) manda sobre
  // `mostrarCamposExtras`; si no, se conserva el comportamiento actual.
  const visibleSet =
    Array.isArray(visibleColumns) && visibleColumns.length > 0
      ? new Set(visibleColumns)
      : null;
  const colVisible = (key) => {
    if (visibleSet) return visibleSet.has(key);
    return EXTRA_COLUMN_KEYS.has(key) ? Boolean(mostrarCamposExtras) : true;
  };

  const visibleColumnCount =
    COLUMNAS_ASISTENCIA.filter((col) => {
      if (col.key === "unidad" && empresaActiva !== "all") return false;
      return colVisible(col.key);
    }).length + (control ? 3 : 0) || 1;

  const optionSourceRows = useMemo(
    () => (Array.isArray(filterOptionsRows) ? filterOptionsRows : filtrados),
    [filterOptionsRows, filtrados],
  );

  const getEmpleadoNombre = (registro) =>
    [registro.nombre, registro.apellido_paterno, registro.apellido_materno]
      .filter(Boolean)
      .join(" ")
      .trim();

  const uniqueOptions = (values) =>
    [...new Set(values.filter(Boolean))].sort(compararNombres); // A→Z (español, sin acentos ni mayúsculas)
  const zonaDe = (registro) => registro.zona_horaria || fallbackTimezone;
  // Vistas guardadas antes de los estados de horas extra usan "Sí" / "No".
  const ETIQUETA_HX_ANTERIOR = { Sí: ETIQUETAS_ESTADO.autorizada, No: ETIQUETAS_ESTADO.sin };
  const toYesNo = (value) => (value === 1 || value === true ? "Sí" : "No");
  // (09/12/2026) Igual que la columna: corrección a mano, checadas corregidas u horas condonadas/rebajadas de nómina.
  const toCorreccion = (registro) => (esEditado(registro) ? "Editado" : "Sin editar");

  const correccionOptions = ["Editado", "Sin editar"];

  const toAutorizacion = (registro) =>
    registro.autorizado_por || registro.nombre_autorizador
      ? "Con autorización"
      : "Sin autorización";

  const empleadoOptions = useMemo(
    () =>
      uniqueOptions(
        optionSourceRows.map((registro) => getEmpleadoNombre(registro)),
      ),
    [optionSourceRows],
  );
  const unidadNegocioOptions = useMemo(
    () =>
      uniqueOptions(
        optionSourceRows.map(
          (registro) =>
            registro.unidad_negocio ||
            registro.sucursal ||
            registro.empresa_nombre,
        ),
      ),
    [optionSourceRows],
  );
  const departamentoOptions = useMemo(() => {
    if (departamentosCatalogo && departamentosCatalogo.length > 0) {
      return [...new Set(departamentosCatalogo.map((d) => d.nombre))].sort();
    }
    return uniqueOptions(
      optionSourceRows.map((registro) => registro.departamento),
    );
  }, [departamentosCatalogo, optionSourceRows]);
  const tipoOptions = useMemo(
    () =>
      uniqueOptions(
        optionSourceRows.map((registro) => registro.tipo_registro_nombre),
      ),
    [optionSourceRows],
  );
  const asistioOptions = useMemo(
    () =>
      uniqueOptions(
        optionSourceRows.map((registro) => toYesNo(registro.asistencia)),
      ),
    [optionSourceRows],
  );
  const goceOptions = useMemo(
    () =>
      uniqueOptions(
        optionSourceRows.map((registro) => toYesNo(registro.goce_sueldo)),
      ),
    [optionSourceRows],
  );
  const horasExtraOptions = useMemo(
    () =>
      uniqueOptions(
        optionSourceRows.map((registro) => etiquetaHorasExtra(registro, zonaDe(registro))),
      ),
    [optionSourceRows],
  );
  const festivoOptions = useMemo(
    () =>
      uniqueOptions(
        optionSourceRows.map((registro) => toYesNo(registro.es_festivo)),
      ),
    [optionSourceRows],
  );
  const estadoAsistenciaOptions = useMemo(
    () =>
      uniqueOptions(
        optionSourceRows.map((registro) => textoColumnaEstado(registro, tiposPermiso)),
      ),
    [optionSourceRows, tiposPermiso],
  );
  const autorizacionOptions = useMemo(
    () =>
      uniqueOptions(
        optionSourceRows.map((registro) => toAutorizacion(registro)),
      ),
    [optionSourceRows],
  );

  // Filtros por columna: se aplican igual a la vista y a lo que se exporta.
  const pasaFiltrosEncabezado = (registro) => {
    const nombreEmpleado = getEmpleadoNombre(registro);
    const pasaEmpleado =
      empleadoSeleccionado.length === 0 ||
      empleadoSeleccionado.includes(nombreEmpleado);
    const unidadRegistro =
      registro.unidad_negocio ||
      registro.sucursal ||
      registro.empresa_nombre;
    const pasaUnidad =
      unidadSeleccionada.length === 0 ||
      unidadSeleccionada.includes(unidadRegistro);
    const pasaDepartamento =
      departamentoSeleccionado.length === 0 ||
      departamentoSeleccionado.includes(registro.departamento);
    const pasaTipo =
      tipoSeleccionado.length === 0 ||
      tipoSeleccionado.includes(registro.tipo_registro_nombre);
    const pasaCorreccion =
      correccionSeleccionada.length === 0 ||
      correccionSeleccionada.map(
        // Vistas guardadas antes del cambio de nombre usan "Corregida" / "Sin corregir".
        (v) => ({ Corregida: "Editado", "Sin corregir": "Sin editar" })[v] ?? v,
      ).includes(toCorreccion(registro));
    const pasaAsistio =
      asistioSeleccionado.length === 0 ||
      asistioSeleccionado.includes(toYesNo(registro.asistencia));
    const pasaGoce =
      goceSeleccionado.length === 0 ||
      goceSeleccionado.includes(toYesNo(registro.goce_sueldo));
    const estadoExtra = horasExtraSeleccionado.length || soloHorasExtra
      ? etiquetaHorasExtra(registro, zonaDe(registro))
      : null;
    const pasaHorasExtra =
      (horasExtraSeleccionado.length === 0 ||
        horasExtraSeleccionado.map((v) => ETIQUETA_HX_ANTERIOR[v] ?? v).includes(estadoExtra)) &&
      (!soloHorasExtra || estadoExtra !== ETIQUETAS_ESTADO.sin) &&
      (!soloSinComida || sinSalidaAComer(registro));
    const pasaFestivo =
      festivoSeleccionado.length === 0 ||
      festivoSeleccionado.includes(toYesNo(registro.es_festivo));
    const pasaAutorizacion =
      autorizacionSeleccionada.length === 0 ||
      autorizacionSeleccionada.includes(toAutorizacion(registro));
    const pasaEstadoAsistencia =
      estadoAsistenciaSeleccionado.length === 0 ||
      estadoAsistenciaSeleccionado.includes(textoColumnaEstado(registro, tiposPermiso));

    return (
      pasaEmpleado &&
      pasaUnidad &&
      pasaDepartamento &&
      pasaTipo &&
      pasaCorreccion &&
      pasaAsistio &&
      pasaGoce &&
      pasaHorasExtra &&
      pasaFestivo &&
      pasaAutorizacion &&
      pasaEstadoAsistencia
    );
  };
  const filteredRowsAll = useMemo(
    () => optionSourceRows.filter(pasaFiltrosEncabezado),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      optionSourceRows,
      empleadoSeleccionado,
      unidadSeleccionada,
      departamentoSeleccionado,
      tipoSeleccionado,
      correccionSeleccionada,
      asistioSeleccionado,
      goceSeleccionado,
      horasExtraSeleccionado,
      festivoSeleccionado,
      autorizacionSeleccionada,
      estadoAsistenciaSeleccionado,
      tiposPermiso,
      soloHorasExtra,
      soloSinComida,
    ],
  );

  const hasActiveHeaderFilters =
    empleadoSeleccionado.length > 0 ||
    unidadSeleccionada.length > 0 ||
    departamentoSeleccionado.length > 0 ||
    tipoSeleccionado.length > 0 ||
    correccionSeleccionada.length > 0 ||
    asistioSeleccionado.length > 0 ||
    goceSeleccionado.length > 0 ||
    horasExtraSeleccionado.length > 0 ||
    soloHorasExtra ||
    soloSinComida ||
    festivoSeleccionado.length > 0 ||
    autorizacionSeleccionada.length > 0 ||
    estadoAsistenciaSeleccionado.length > 0;

  // «Horas extra» se ordena en pantalla por estado y minutos (el servidor solo sabe ordenar por Sí/No).
  const ordenarExtras = sortConfig?.sortBy === "horasExtra";
  const displayedRows = useMemo(() => {
    const ordenar = (rows) =>
      ordenarExtras ? ordenarPorHorasExtra(rows, { zonaDe, orden: sortConfig.sortOrder }) : rows;
    if (!hasActiveHeaderFilters) return ordenar(filtrados);
    const offset = (page - 1) * limit;
    return ordenar(filteredRowsAll).slice(offset, offset + limit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasActiveHeaderFilters, filtrados, page, limit, filteredRowsAll, ordenarExtras, sortConfig?.sortOrder]);

  // (30/11/2026) Agrupar por niveles (src/lib/asistencia/agruparNiveles.mjs). Se agrupa TODO el periodo con los filtros
  // de columna (filteredRowsAll), no solo la página: con páginas de 10 los grupos y su % serían falsos. Si el periodo
  // completo no se pudo descargar, se agrupa la página y se avisa.
  // «Situación de hoy» cambia con la hora (alguien pasa de «Por entrar» a «No ha llegado»): se recalcula cada minuto.
  const niveles = useMemo(() => normalizarNiveles(agrupar), [agrupar]);
  const clavesNiveles = niveles.join(">");
  const agrupando = niveles.length > 0;
  const porSituacion = niveles.includes(AGRUPAR_SITUACION);
  const [ahoraMs, setAhoraMs] = useState(() => Date.now());
  useEffect(() => {
    if (!porSituacion) return undefined;
    setAhoraMs(Date.now());
    const t = setInterval(() => setAhoraMs(Date.now()), 60000);
    return () => clearInterval(t);
  }, [porSituacion]);
  const ordenFechas = sortConfig?.sortBy === "fecha" && sortConfig?.sortOrder === "asc" ? "asc" : "desc";
  const soloPagina = periodoEstado === "error";
  const filasAgrupadas = useMemo(() => {
    if (!agrupando || periodoEstado === "cargando") return null;
    if (soloPagina) return displayedRows;
    return ordenarExtras ? ordenarPorHorasExtra(filteredRowsAll, { zonaDe, orden: sortConfig.sortOrder }) : filteredRowsAll;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agrupando, periodoEstado, soloPagina, displayedRows, filteredRowsAll, ordenarExtras, sortConfig?.sortOrder]);
  const arbol = useMemo(
    () => (filasAgrupadas ? armarArbol(filasAgrupadas, niveles, { ordenFechas, zona: fallbackTimezone, ahoraMs }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filasAgrupadas, clavesNiveles, ordenFechas, fallbackTimezone, porSituacion ? ahoraMs : 0],
  );
  // Grupos plegados (por ruta). Al cambiar los niveles todo vuelve a verse desplegado.
  const [plegados, setPlegados] = useState(() => new Set());
  useEffect(() => { setPlegados(new Set()); }, [clavesNiveles]);
  const renglones = useMemo(() => (arbol ? aplanarArbol(arbol, plegados) : null), [arbol, plegados]);

  const toggleGroup = (ruta) => {
    setPlegados((prev) => {
      const next = new Set(prev);
      if (next.has(ruta)) next.delete(ruta);
      else next.add(ruta);
      return next;
    });
  };

  useEffect(() => {
    onHeaderFilteringMetaChange?.({
      active: hasActiveHeaderFilters,
      total: filteredRowsAll.length,
    });
  }, [
    hasActiveHeaderFilters,
    filteredRowsAll.length,
    onHeaderFilteringMetaChange,
  ]);

  const clearAllTableFilters = () => {
    setEmpleadoSeleccionado([]);
    setUnidadSeleccionada([]);
    setDepartamentoSeleccionado([]);
    setTipoSeleccionado([]);
    setCorreccionSeleccionada([]);
    setAsistioSeleccionado([]);
    setGoceSeleccionado([]);
    setHorasExtraSeleccionado([]);
    setFestivoSeleccionado([]);
    setAutorizacionSeleccionada([]);
    setEstadoAsistenciaSeleccionado([]);
  };

  const columns = [
    { header: "Nombre", key: "nombre" },
    { header: "Apellido Paterno", key: "apellido_paterno" },
    { header: "Apellido Materno", key: "apellido_materno" },
    { header: "Unidad de negocio", key: "unidad_negocio" },
    { header: "Departamento", key: "departamento" },
    { header: "Tipo de Registro", key: "tipo_registro_nombre" },
    { header: "Fecha", key: "fecha" },
    { header: "Editado", key: "correccion" },
    { header: "Cambios (antes → después)", key: "cambios", width: 45 },
    { header: "Entrada", key: "entrada" },
    { header: "Salida", key: "salida" },
    { header: "Jornada", key: "jornada" },
    { header: "Comida (botón «Salir a comer»)", key: "comida_checada" },
    { header: "Balance del día", key: "hrs_diferencia" },
    { header: "Autorizado por", key: "autorizado_por" },
    { header: "¿Asistió?", key: "asistencia" },
    { header: "¿Goce de Sueldo?", key: "goce_sueldo" },
    { header: "¿Pago Triple?", key: "pago_triple" },
    { header: "¿Es domingo?", key: "es_domingo" },
    { header: "Prima Dominical", key: "prima_dominical" },
    { header: "Es Festivo", key: "es_festivo" },
    { header: "Porcentaje Día Festivo", key: "porcentaje_dia_festivo" },
    { header: "Horas extra (estado)", key: "estado_horas_extra" },
    { header: "Tiempo trabajado de más", key: "minutos_horas_extra" },
    { header: "¿Horas extra autorizadas?", key: "hrs_extra" },
    { header: "Forma de pago horas extra", key: "forma_pago_extras" },
    { header: "Horas extras autorizadas por", key: "extras_autorizadas_por" },
    { header: "Descanso tomado", key: "hrs_comida" },
    { header: "No marcó salida a comer", key: "sin_salida_comida" },
    { header: "Observaciones", key: "notas" },
    { header: "Notas horas extra", key: "notas_hrs_extra" },
    { header: "Estado", key: "estadoAsistencia" },
    { header: "Día", key: "dia" },
    { header: "Trabajadas (min)", key: "minutos_trabajados" },
    { header: "Comida (min)", key: "minutos_comida" },
    { header: "Extra (min)", key: "minutos_extra" },
    { header: "Extra por autorizar (min)", key: "minutos_extra_por_autorizar" },
    { header: "Motivos", key: "motivos_resumen", width: 40 },
  ];

  const aFilaExcel = (r) => {
    const rowTimezone = r.zona_horaria || fallbackTimezone;

    const { jornada, minutosDiferencia } = calcularResumenJornada(r);
    const extra = estadoHorasExtra(r, rowTimezone);
    const fmt = crearFormateadorCambios({ tiposPermiso, empleados, zona: rowTimezone });
    // "0" llega como texto en algunos campos: se evalúa como número, no como texto.
    const siNo = (v) => (Number(v) ? "Sí" : "No");

    return {
      nombre: r.nombre,
      apellido_paterno: r.apellido_paterno,
      apellido_materno: r.apellido_materno,
      unidad_negocio: r.unidad_negocio || r.sucursal || r.empresa_nombre,
      departamento: r.departamento,
      tipo_registro_nombre: r.tipo_registro_nombre,

      fecha: r.fecha
        ? dayjs.tz(r.fecha, DB_TIMEZONE).tz(rowTimezone).format("DD/MM/YYYY")
        : "-",

      correccion: esEditado(r) ? "Sí" : "No",
      cambios: [resumenCambios(r, fmt), resumenHorasSaldadas(r)].filter(Boolean).join("; ")
        || (esEditado(r) ? "Sin detalle guardado" : "-"),

      entrada: r.entrada
        ? dayjs
            .tz(r.entrada, DB_TIMEZONE)
            .tz(rowTimezone)
            .format("DD/MM/YYYY HH:mm")
        : "-",

      salida: r.salida
        ? dayjs
            .tz(r.salida, DB_TIMEZONE)
            .tz(rowTimezone)
            .format("DD/MM/YYYY HH:mm")
        : "-",

      jornada,
      hrs_diferencia: formatearMinutos(minutosDiferencia, { signo: true }),

      autorizado_por: fmt("autorizado_por", r.autorizado_por),
      asistencia: siNo(r.asistencia),
      goce_sueldo: siNo(r.goce_sueldo),
      pago_triple: siNo(r.pago_triple),
      es_domingo: siNo(r.es_domingo),
      prima_dominical: r.prima_dominical ?? "-",
      es_festivo: siNo(r.es_festivo),
      porcentaje_dia_festivo: r.porcentaje_dia_festivo ?? "-",
      estado_horas_extra: ETIQUETAS_ESTADO[extra.estado],
      minutos_horas_extra: extra.minutos > 0 ? formatearMinutos(extra.minutos) : "-",
      hrs_extra: siNo(r.hrs_extra),
      forma_pago_extras: r.forma_pago_extras ?? "-",
      extras_autorizadas_por: fmt("extras_autorizadas_por", r.extras_autorizadas_por),
      hrs_comida: minutosDescanso(r) != null ? formatearMinutos(minutosDescanso(r)) : r.hrs_comida ?? "-",
      sin_salida_comida: sinSalidaAComer(r) ? "Sí" : "No",
      comida_checada: textoComida(r.comida_checada, undefined, ahoraBase()) || "-",
      notas: r.notas ?? "-",
      notas_hrs_extra: r.notas_hrs_extra ?? "-",
      estadoAsistencia: estadoMotivo(r, tiposPermiso) || permisoFila(r)?.tipo || estadoFila(r).texto,
      dia: [diaFila(r).nombre, diaFila(r).pago].filter(Boolean).join(" · "),
      minutos_trabajados: r.minutos_trabajados ?? "-",
      minutos_comida: r.minutos_comida ?? "-",
      minutos_extra: r.minutos_extra ?? "-",
      minutos_extra_por_autorizar: r.minutos_extra_por_autorizar ?? "-",
      motivos_resumen: [estadoMotivo(r, tiposPermiso) ? "" : permisoFila(r)?.detalle, r.motivos_resumen].filter(Boolean).join(" · ") || "-",
    };
  };

  // Exporta TODO el periodo con los filtros activos (no solo la página visible).
  const { enqueueSnackbar } = useSnackbar();
  const [exportando, setExportando] = useState(false);
  const exportarPeriodo = async () => {
    if (exportando) return;
    setExportando(true);
    try {
      const { registros, total, completo } = cargarPeriodoParaExportar
        ? await cargarPeriodoParaExportar()
        : { registros: filtrados, total: filtrados.length, completo: true };
      if (!completo) {
        enqueueSnackbar(`El servidor devolvió ${registros.length} de ${total} registros. No se exportó para no entregar un archivo incompleto.`, { variant: "error" });
        return;
      }
      const filas = registros.filter(pasaFiltrosEncabezado);
      if (!filas.length) {
        enqueueSnackbar("No hay registros en el periodo con estos filtros.", { variant: "info" });
        return;
      }
      await (await cargarExportador())(filas.map(aFilaExcel), columns, "Reporte_Asistencias", {
        sheetName: "Asistencias",
        headerColor: "2563EB",
      });
      enqueueSnackbar(`Se exportaron ${filas.length} registros del periodo.`, { variant: "success" });
    } catch (error) {
      enqueueSnackbar(mensajeDeAccion(error, "No se pudo exportar: no se descargó el periodo completo. Intenta de nuevo."), { variant: "error" });
    } finally {
      setExportando(false);
    }
  };

  const handleSort = (sortBy) => {
    setSortConfig((prev) => ({
      sortBy,
      sortOrder:
        prev.sortBy === sortBy && prev.sortOrder === "desc" ? "asc" : "desc",
    }));

    setPage?.(1);
  };

  const renderSortIcon = (column) => {
    if (sortConfig.sortBy !== column) {
      return <ArrowUpDown className="h-3 w-3 ml-1 text-gray-400" />;
    }

    return sortConfig.sortOrder === "asc" ? (
      <ArrowUp className="h-3 w-3 ml-1 text-blue-600" />
    ) : (
      <ArrowDown className="h-3 w-3 ml-1 text-blue-600" />
    );
  };

  // --- Horas extra: decisiones de un clic y masivas ---
  const hx = useHorasExtra(mutateAsistencia);
  const [seleccionados, setSeleccionados] = useState(() => new Set());
  const nombreCorto = (r) => `${r.nombre ?? ""} ${r.apellido_paterno ?? ""}`.trim();
  const limpiarSeleccion = () => setSeleccionados(new Set());
  const accionesHorasExtra = readOnly ? null : {
    guardando: hx.guardando,
    seleccionados,
    seleccionar: (id, v) => setSeleccionados((prev) => {
      const s = new Set(prev);
      if (v) s.add(id); else s.delete(id);
      return s;
    }),
    autorizar: (r, { forma, notas } = {}) =>
      hx.guardar(
        [{ registro: r, cambios: cambiosAutorizar({ forma, notas, idAutorizador: hx.usuario.idEmpleado }) }],
        `${nombreCorto(r)}: horas extra autorizadas.`,
      ),
    noAutorizar: (r) =>
      hx.guardar(
        [{ registro: r, cambios: cambiosNoAutorizar(r, { quien: hx.usuario.nombre, zona: zonaDe(r) }) }],
        `${nombreCorto(r)}: no autorizadas. Se paga su jornada; las checadas no se mueven.`,
      ),
    quitar: (r) =>
      hx.guardar([{ registro: r, cambios: cambiosQuitar(r, zonaDe(r)) }], `${nombreCorto(r)}: decisión quitada.`),
  };
  // Selección para acciones masivas (casilla en cada fila). Solo filas que siguen cargadas.
  const filasSeleccionadas = readOnly ? [] : optionSourceRows.filter((r) => seleccionados.has(r.id));
  const visiblesSeleccionables = readOnly ? [] : ((agrupando && filasAgrupadas) || displayedRows || []).filter((r) => r?.id != null);
  const marcadasVisibles = visiblesSeleccionables.filter((r) => seleccionados.has(r.id)).length;
  const todasVisiblesMarcadas = visiblesSeleccionables.length > 0 && marcadasVisibles === visiblesSeleccionables.length;
  const alternarVisibles = (v) => setSeleccionados((prev) => {
    const s = new Set(prev);
    for (const r of visiblesSeleccionables) { if (v) s.add(r.id); else s.delete(r.id); }
    return s;
  });

  // grupoMonitor: color del círculo de iniciales (el del Monitor si se agrupa por «Situación de hoy»; null = gris neutro).
  const renderAsistenciaRow = (reg, grupoMonitor = null) => (
    <AsistenciaRow
      grupoMonitor={grupoMonitor}
      indiceFestivos={indiceFestivos}
      key={reg.id}
      registro={reg}
      fecha={fecha}
      readOnly={readOnly}
      isEditing={editingRowId === reg.id}
      editingRowData={editingRowData}
      isSaving={isSaving}
      empleados={empleados}
      tiposPermiso={tiposPermiso}
      handleEditClick={handleEditClick}
      handleCancelEdit={handleCancelEdit}
      handleActualizarBase={handleActualizarBase}
      handleRestoreOriginal={handleRestoreOriginal}
      handleFieldChange={handleFieldChange}
      handleSaveClick={handleSaveClick}
      mutateAsistencia={mutateAsistencia}
      mostrarCamposExtras={mostrarCamposExtras}
      empresaActiva={empresaActiva}
      colVisible={colVisible}
      onRowClick={onRowClick}
      horasExtra={accionesHorasExtra}
      control={control}
      seleccion={readOnly ? null : { marcado: seleccionados.has(reg.id), alternar: (v) => accionesHorasExtra.seleccionar(reg.id, v) }}
      onAbrirReloj={readOnly ? null : onAbrirReloj}
    />
  );

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {!readOnly ? (
          <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Button
                onClick={exportarPeriodo}
                disabled={exportando}
                variant="outline"
                className="rounded-xl border-slate-200 text-slate-600 shadow-none hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                {exportando ? "Exportando periodo…" : "Exportar Excel"}
              </Button>

              {!ocultarRegistroMasivo && (
              <Button
                onClick={abrirFormulario}
                className="rounded-xl bg-blue-600 text-white shadow-sm hover:bg-blue-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Registrar asistencia masiva
              </Button>
              )}

              {/* <Button
                onClick={onResetFilters}
                variant="outline"
                className="rounded-xl border-slate-200 text-slate-600 shadow-none hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Limpiar
              </Button> */}
            </div>
          </div>
        ) : (
          <div className="border-b border-slate-100 px-4 py-3 sm:px-5"></div>
        )}
        <ActiveFilterChips
          groups={[
            {
              category: "Empleado",
              values: empleadoSeleccionado,
              options: empleadoOptions,
              onChange: setEmpleadoSeleccionado,
            },
            ...(empresaActiva === "all"
              ? [
                  {
                    category: "Unidad de negocio",
                    values: unidadSeleccionada,
                    options: unidadNegocioOptions,
                    onChange: setUnidadSeleccionada,
                  },
                ]
              : []),
            {
              category: "Departamento",
              values: departamentoSeleccionado,
              options: departamentoOptions,
              onChange: setDepartamentoSeleccionado,
            },
            {
              category: "Tipo",
              values: tipoSeleccionado,
              options: tipoOptions,
              onChange: setTipoSeleccionado,
            },
            {
              category: "Editado",
              values: correccionSeleccionada,
              options: correccionOptions,
              onChange: setCorreccionSeleccionada,
            },
            {
              category: "Asistió",
              values: asistioSeleccionado,
              options: asistioOptions,
              onChange: setAsistioSeleccionado,
            },
            {
              category: "Goce",
              values: goceSeleccionado,
              options: goceOptions,
              onChange: setGoceSeleccionado,
            },
            {
              category: "Horas extra",
              values: horasExtraSeleccionado,
              options: horasExtraOptions,
              onChange: setHorasExtraSeleccionado,
            },

            ...(mostrarCamposExtras
              ? [
                  {
                    category: "Festivo",
                    values: festivoSeleccionado,
                    options: festivoOptions,
                    onChange: setFestivoSeleccionado,
                  },
                  {
                    category: "Autorización",
                    values: autorizacionSeleccionada,
                    options: autorizacionOptions,
                    onChange: setAutorizacionSeleccionada,
                  },
                ]
              : []),
            {
              category: "Estado",
              values: estadoAsistenciaSeleccionado,
              options: estadoAsistenciaOptions,
              onChange: setEstadoAsistenciaSeleccionado,
            },
          ]}
          onClearAll={clearAllTableFilters}
        />

        {agrupando ? (
          <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-2.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between" data-aviso-agrupado>
            <BarraPlegado
              niveles={niveles}
              onPlegarHasta={(nivel) => setPlegados(rutasDelNivel(arbol, nivel))}
              onDesplegar={() => setPlegados(new Set())}
            />
            <p className={`text-[14px] ${soloPagina ? "font-semibold text-estado-aviso-texto" : "text-slate-600"}`} role={soloPagina ? "alert" : undefined}>
              {periodoEstado === "cargando"
                ? "Cargando todo el periodo para agrupar…"
                : soloPagina
                  ? "No se pudo cargar todo el periodo: los grupos y su % solo cuentan esta página."
                  : `Agrupado con ${textoRegistros(filasAgrupadas?.length ?? 0)} del periodo.`}
            </p>
          </div>
        ) : null}

        <div className="overflow-x-auto [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50 hover:bg-slate-50 [&_th]:text-[10px] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-[0.05em] [&_th]:text-slate-500 [&_th_button]:text-[10px] [&_th_button]:font-semibold [&_th_button]:uppercase [&_th_button]:tracking-[0.05em]">
                {colVisible("empleado") && (
                  <TableHead
                    className={`${TH_STICKY} left-0 z-20 text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-500 shadow-[8px_0_8px_-8px_rgba(15,23,42,0.18)]`}
                  >
                    <div className="flex items-center gap-1">
                      {!readOnly && (
                        <input
                          type="checkbox"
                          aria-label="Elegir todos los mostrados"
                          title="Elegir todos los mostrados"
                          checked={todasVisiblesMarcadas}
                          ref={(el) => { if (el) el.indeterminate = marcadasVisibles > 0 && !todasVisiblesMarcadas; }}
                          onChange={(e) => alternarVisibles(e.target.checked)}
                          className="mr-1.5 h-4 w-4 cursor-pointer accent-blue-600"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => handleSort("empleado")}
                        className="flex items-center"
                      >
                        EMPLEADO
                        {renderSortIcon("empleado")}
                      </button>

                      <HeaderMultiFilter
                        selected={empleadoSeleccionado}
                        onChange={setEmpleadoSeleccionado}
                        options={empleadoOptions}
                        placeholder=""
                      />
                    </div>
                  </TableHead>
                )}
                {empresaActiva === "all" && colVisible("unidad") && (
                  <TableHead
                    className={`${TH_STICKY} text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-500`}
                  >
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleSort("unidadNegocio")}
                        className="flex items-center"
                      >
                        UNIDAD
                        {renderSortIcon("unidadNegocio")}
                      </button>

                      <HeaderMultiFilter
                        selected={unidadSeleccionada}
                        onChange={setUnidadSeleccionada}
                        options={unidadNegocioOptions}
                        placeholder=""
                      />
                    </div>
                  </TableHead>
                )}
                {colVisible("codigo") && (
                  <TableHead
                    className={`${TH_STICKY} text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-500`}
                  >
                    Código
                  </TableHead>
                )}
                {colVisible("departamento") && (
                  <TableHead
                    className={`${TH_STICKY} text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-500`}
                  >
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleSort("departamento")}
                        className="flex items-center"
                      >
                        DEPARTAMENTO
                        {renderSortIcon("departamento")}
                      </button>

                      <HeaderMultiFilter
                        selected={departamentoSeleccionado}
                        onChange={setDepartamentoSeleccionado}
                        options={departamentoOptions}
                        placeholder=""
                      />
                    </div>
                  </TableHead>
                )}
                {colVisible("fecha") && (
                  <TableHead
                    onClick={() => handleSort("fecha")}
                    className={`${TH_STICKY} cursor-pointer select-none text-center`}
                  >
                    <div className="flex items-center justify-center">
                      Fecha
                      {renderSortIcon("fecha")}
                    </div>
                  </TableHead>
                )}
                {colVisible("entrada") && (
                  <TableHead
                    onClick={() => handleSort("entrada")}
                    className={`${TH_STICKY} cursor-pointer select-none text-center`}
                  >
                    <div className="flex items-center justify-center">
                      Entrada
                      {renderSortIcon("entrada")}
                    </div>
                  </TableHead>
                )}
                {colVisible("salida") && (
                  <TableHead
                    onClick={() => handleSort("salida")}
                    className={`${TH_STICKY} cursor-pointer select-none text-center`}
                  >
                    <div className="flex items-center justify-center">
                      Salida
                      {renderSortIcon("salida")}
                    </div>
                  </TableHead>
                )}
                {colVisible("jornada") && <TableHead className={TH_STICKY}>Jornada <span className="font-normal text-slate-400">trabajado de programado</span></TableHead>}
                {colVisible("comida") && <TableHead className={`${TH_STICKY} text-center`}>Comida</TableHead>}
                {colVisible("hrs_extra") && (
                  <TableHead className={TH_STICKY}>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => handleSort("horasExtra")} className="flex items-center">
                        HORAS EXTRA
                        {renderSortIcon("horasExtra")}
                      </button>
                      <HeaderMultiFilter
                        selected={horasExtraSeleccionado}
                        onChange={setHorasExtraSeleccionado}
                        options={horasExtraOptions}
                        placeholder=""
                      />
                    </div>
                  </TableHead>
                )}
                {control && (
                  <>
                    <TableHead className={TH_STICKY}>Decidió</TableHead>
                    <TableHead className={TH_STICKY}>Semana</TableHead>
                    <TableHead className={TH_STICKY}>Alertas</TableHead>
                  </>
                )}
                {colVisible("goce") && <TableHead className={TH_STICKY}>Goce</TableHead>}
                {colVisible("correccion") && (
                  // (09/12/2026) Vuelve el filtro «Editado» / «Sin editar» (corrección, checadas corregidas u horas saldadas).
                  <TableHead className={`${TH_STICKY} text-center`}>
                    <div className="flex items-center justify-center gap-1">
                      <span>Editado</span>
                      <HeaderMultiFilter
                        selected={correccionSeleccionada}
                        onChange={setCorreccionSeleccionada}
                        options={correccionOptions}
                        placeholder=""
                      />
                    </div>
                  </TableHead>
                )}
                {colVisible("dia") && <TableHead className={TH_STICKY}>Día</TableHead>}
                {colVisible("notas") && <TableHead className={TH_STICKY}>Observaciones</TableHead>}
                {colVisible("estado_asistencia") && (
                  <TableHead className={`${TH_STICKY} ${fijaEstado()} z-20`} style={derechaEstado(colVisible("reloj"), colVisible("motivo"))}>
                    <div className="flex items-center gap-1">
                      <span>Estado</span>
                      <HeaderMultiFilter
                        selected={estadoAsistenciaSeleccionado}
                        onChange={setEstadoAsistenciaSeleccionado}
                        options={estadoAsistenciaOptions}
                        placeholder=""
                      />
                    </div>
                  </TableHead>
                )}
                {colVisible("motivo") && (
                  <TableHead className={`${TH_STICKY} ${fijaMotivo()} z-20`} style={derechaMotivo(colVisible("reloj"))}>Motivo</TableHead>
                )}
                {colVisible("reloj") && <TableHead className={`${TH_STICKY} ${FIJA_RELOJ} z-20 text-center`}>Reloj</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              <LocalClockRows events={localEvents} columns={visibleColumnCount} timezone={userTimezone} />
              {agrupando && periodoEstado === "cargando" ? (
                <TableRow>
                  <TableCell colSpan={visibleColumnCount} className="py-12 text-center text-[15px] text-slate-500" data-cargando-periodo>
                    Cargando todo el periodo para agrupar…
                  </TableCell>
                </TableRow>
              ) : (renglones ? renglones.length === 0 : displayedRows.length === 0) ? (localEvents.length ? null : (
                <TableRow>
                  <TableCell
                    colSpan={visibleColumnCount}
                    className="py-12 text-center text-sm text-slate-400"
                  >
                    No hay registros para los filtros seleccionados.
                  </TableCell>
                </TableRow>
              )) : renglones ? (
                renglones.map((r) => (r.tipo === "fila" ? renderAsistenciaRow(r.fila, r.grupoMonitor) : (
                  <EncabezadoGrupo key={r.grupo.ruta} grupo={r.grupo} plegado={r.plegado} grupoMonitor={r.grupoMonitor} columnas={visibleColumnCount}
                    onAlternar={() => toggleGroup(r.grupo.ruta)} />
                )))
              ) : (
                displayedRows.map((reg) => renderAsistenciaRow(reg))
              )}
            </TableBody>
          </Table>
        </div>

        {footer && !(agrupando && !soloPagina) && (
          <div className="border-t border-slate-100 bg-white">
            {footer}
          </div>
        )}
      </div>
      {!readOnly && (
        <AccionesMasivas
          filas={filasSeleccionadas}
          tiposPermiso={tiposPermiso}
          onLimpiar={limpiarSeleccion}
          onGuardado={mutateAsistencia}
        />
      )}
    </>
  );
}

// (30/11/2026) Encabezado de un grupo (por niveles): sangría según el nivel, flecha para plegar (botón con aria-expanded,
// también con teclado), número de registros y % de asistencia del grupo (porcentajeDeFilas; null → «Sin días laborables»).
// El texto queda fijo a la izquierda al desplazar la tabla a lo ancho.
const SANGRIA = ["pl-0", "pl-6", "pl-12"];
const FONDO_NIVEL = ["bg-slate-100/80", "bg-slate-50", "bg-white"];
// (30/11/2026) Agrupado por «Situación de hoy»: punto del color de su grupo en el Monitor (PUNTO_GRUPO).
function EncabezadoGrupo({ grupo, plegado, grupoMonitor = null, columnas, onAlternar }) {
  const conPorcentaje = !SIN_PORCENTAJE.has(grupo.campo);
  return (
    <TableRow
      data-grupo={grupo.etiqueta}
      data-nivel={grupo.nivel}
      data-ruta={grupo.ruta}
      className={`cursor-pointer select-none border-b border-slate-200 hover:bg-slate-100 ${FONDO_NIVEL[grupo.nivel] ?? "bg-white"}`}
      onClick={onAlternar}
    >
      <TableCell colSpan={columnas} className="py-1.5">
        <div className={`sticky left-3 inline-flex max-w-[calc(100vw-4rem)] items-center gap-2 ${SANGRIA[grupo.nivel] ?? "pl-12"}`}>
          <button
            type="button"
            aria-expanded={!plegado}
            aria-label={`${plegado ? "Desplegar" : "Plegar"} ${grupo.etiqueta}`}
            onClick={(e) => { e.stopPropagation(); onAlternar(); }}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-white hover:text-slate-900"
          >
            <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${plegado ? "-rotate-90" : ""}`} aria-hidden="true" />
          </button>
          {grupoMonitor ? <span aria-hidden="true" data-punto-grupo={grupoMonitor} className={`size-2.5 shrink-0 rounded-full ${PUNTO_GRUPO[grupoMonitor]}`} /> : null}
          <span className={`text-[15px] text-slate-900 ${grupo.nivel === 0 ? "font-bold" : "font-semibold"}`}>{grupo.etiqueta}</span>
          <span className="whitespace-nowrap text-[14px] text-slate-600" data-grupo-cuenta>· {textoRegistros(grupo.total)}</span>
          {conPorcentaje ? (
            <span className="whitespace-nowrap rounded-full bg-estado-info px-2.5 py-0.5 text-[14px] font-semibold text-estado-info-texto" data-grupo-porcentaje>
              {textoPorcentaje(grupo.porcentaje)}
            </span>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  );
}
