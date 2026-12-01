"use client";

import { demoCompartida } from "@/lib/demo-compartida.mjs";
import { ordenarColumnasVisibles } from "@/lib/columnasTabla.mjs";
import { claveColumnaCampo, columnasCampos, parseCampos, opcionesCampo, coincideCampos } from "@/lib/camposPersonalizados.mjs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Pencil, FileSpreadsheet, MoreHorizontal, Eye, KeyRound, Trash2, ShieldCheck } from "lucide-react";
import EstadoEmpleadoDialog from "./EstadoEmpleadoDialog";
import CambiarContrasenaEmpleado from "./CambiarContrasenaEmpleado";
import { EstadoBadge } from "@/lib/estados";
import dayjs from "dayjs";
import "dayjs/locale/es";
import { formatDateDMY } from "@/lib/formatDate";
import { useEffect, useMemo, useRef, useState } from "react";
import HeaderMultiFilter from "@/components/tabla/HeaderMultiFilter";
import ActiveFilterChips from "@/components/tabla/ActiveFilterChips";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import {
  TARJETA_TABLA,
  DESPLAZA_TABLA,
  FILA_ENCABEZADO,
  TH,
  TH_NOMBRE,
  FILA_CLIC,
  CELDA_NOMBRE,
  VACIO,
  SIN_DATOS,
  BOTON_BARRA,
  SECUNDARIO,
} from "@/components/tabla/estandar/estilos";

dayjs.locale("es");

// Registro de columnas renderizables de la tabla de empleados, en orden de
// aparición. La columna Acciones es fija (siempre visible) y no se registra.
export const COLUMNAS_EMPLEADOS = [
  { key: "empleado", label: "Empleado" },
  { key: "puesto", label: "Puesto" },
  { key: "unidad", label: "Unidad de negocio" },
  { key: "departamento", label: "Departamento" },
  // (01/12/2026, estándar de listas) «Contacto» apilaba correo y teléfono; ahora son dos columnas de una línea.
  { key: "correo", label: "Correo" },
  { key: "telefono", label: "Teléfono" },
  { key: "ingreso", label: "Ingreso" },
  { key: "estado", label: "Estado" },
  { key: "sincronizacion", label: "Sincronización" },
];

const getFotoPerfilUrl = (foto) => {
  if (!foto) return null;

  if (foto.startsWith("http://") || foto.startsWith("https://")) {
    return foto;
  }

  return null;
};

// Función auxiliar para iniciales
const getInitials = (nombreCompleto = "") => {
  const parts = nombreCompleto.split(" ");
  return parts
    .map((p) => p[0]?.toUpperCase() || "")
    .slice(0, 2)
    .join("");
};


const SincronizacionBadge = ({ sincronizacion }) => {
  const estado = sincronizacion?.estado;

  const config = {
    sincronizado: {
      label: "Sincronizado",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    pendiente: {
      label: "Pendiente",
      className: "bg-amber-50 text-amber-700 border-amber-200",
    },
    parcial: {
      label: "Parcial",
      className: "bg-blue-50 text-blue-700 border-blue-200",
    },
    error: {
      label: "Error",
      className: "bg-red-50 text-red-700 border-red-200",
    },
    eliminado: {
      label: "Eliminado",
      className: "bg-gray-100 text-gray-600 border-gray-200",
    },
    sin_nip: {
      label: "Sin NIP",
      className: "bg-orange-50 text-orange-700 border-orange-200",
    },
    no_aplica: {
      label: "No aplica",
      className: "bg-gray-50 text-gray-500 border-gray-200",
    },
    sin_checadores: {
      label: "Sin relojes",
      className: "bg-gray-50 text-gray-500 border-gray-200",
    },
  };

  const current = config[estado] || {
    label: "Sin información",
    className: "bg-gray-50 text-gray-500 border-gray-200",
  };

  const mostrarConteo =
    sincronizacion?.total > 1 &&
    ["sincronizado", "parcial", "pendiente"].includes(estado);

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${current.className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {current.label}

      {mostrarConteo && (
        <span className="opacity-70">
          {sincronizacion.sincronizados}/{sincronizacion.total}
        </span>
      )}
    </span>
  );
};

// Evita llaves duplicadas en render cuando llegan registros repetidos.
const dedupeEmployeesById = (rows = []) => {
  const uniqueMap = new Map();

  rows.forEach((row) => {
    if (!row) return;
    const employeeId = row.id_empleado;
    if (!employeeId) return;

    if (!uniqueMap.has(employeeId)) {
      uniqueMap.set(employeeId, row);
      return;
    }

    const existingRow = uniqueMap.get(employeeId);
    uniqueMap.set(employeeId, {
      ...existingRow,
      ...row,
      unidad_negocio: existingRow?.unidad_negocio || row?.unidad_negocio,
    });
  });

  return Array.from(uniqueMap.values());
};

export default function EmpleadosTable({
  camposConfigurados = [],
  empleados,
  filterOptionsRows,
  abrirFormulario,
  // (29/11/2026) El renglón lleva al detalle (abrirFormulario) y el lápiz a editar (editarEmpleado).
  editarEmpleado = null,
  mutate,
  page,
  limit,
  resetFilters,
  onHeaderFilteringMetaChange,
  visibleColumns,
  limpiarFiltrosToken,
  onEmployeeChanged,
  // (01/12/2026, estándar de listas) La pestaña de estado vive en page.jsx (Pestanas + ResumenFranja); aquí se
  // reportan los conteos por estado y la barra de la tabla recibe total / cambio de página / registros por página.
  estadoTab = "Activo",
  onConteosEstado,
  total = 0,
  onPageChange,
  onLimitChange,
}) {
  const [camposSeleccionados, setCamposSeleccionados] = useState({});
  const [nombreSeleccionado, setNombreSeleccionado] = useState([]);
  const [puestoSeleccionado, setPuestoSeleccionado] = useState([]);
  const [unidadNegocioSeleccionada, setUnidadNegocioSeleccionada] = useState(
    [],
  );
  const [departamentoSeleccionado, setDepartamentoSeleccionado] = useState([]);
  const [estadoSeleccionado, setEstadoSeleccionado] = useState([]);
  // Bandera de export.
  const [exportando, setExportando] = useState(false);

  // Visibilidad de columnas: si `visibleColumns` viene (no vacío) manda;
  // si no, todas las columnas del registro se muestran (comportamiento previo).
  const camposDisponibles = columnasCampos(camposConfigurados);
  const columnasOrdenadas = ordenarColumnasVisibles([
    ...COLUMNAS_EMPLEADOS.map(c => c.key), ...camposDisponibles.map(c => claveColumnaCampo(c.id)),
  ], visibleColumns);
  const camposFiltrables = columnasCampos(camposConfigurados).filter(c => c.filtros);
  const filtrosCamposVigentes = Object.fromEntries(Object.entries(camposSeleccionados).filter(([id]) => camposFiltrables.some(c => c.id === id)));
  const cambiarCampoFiltro = (id, values) => setCamposSeleccionados(previous => {
    const next = { ...previous }; if (values.length) next[id] = values; else delete next[id]; return next;
  });
  const visibleColumnCount =
    columnasOrdenadas.length + 1;

  const sourceRows = useMemo(() => {
    const baseRows =
      filterOptionsRows?.length > 0 ? filterOptionsRows : empleados || [];
    return dedupeEmployeesById(baseRows);
  }, [filterOptionsRows, empleados]);

  const getNombreCompleto = (emp) =>
    `${emp.nombre || ""} ${emp.apellido_paterno || ""} ${
      emp.apellido_materno || ""
    }`
      .trim()
      .replace(/\s+/g, " ");

  // Orden alfabético A-Z por el nombre mostrado (nombre primero).
  const ordenarPorNombre = (rows) =>
    [...rows].sort((a, b) =>
      getNombreCompleto(a).localeCompare(getNombreCompleto(b), "es", {
        sensitivity: "base",
      }),
    );

  const uniqueOptions = (values) =>
    [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

  const nombreOptions = useMemo(
    () => uniqueOptions(sourceRows.map((emp) => getNombreCompleto(emp))),
    [sourceRows],
  );
  const puestoOptions = useMemo(
    () => uniqueOptions(sourceRows.map((emp) => emp.puesto)),
    [sourceRows],
  );
  const unidadNegocioOptions = useMemo(
    () =>
      uniqueOptions(
        sourceRows.map(
          (emp) => emp.unidad_negocio || String(emp.sucursal || ""),
        ),
      ),
    [sourceRows],
  );
  const departamentoOptions = useMemo(
    () => uniqueOptions(sourceRows.map((emp) => emp.departamento)),
    [sourceRows],
  );
  const estadoOptions = useMemo(
    () => uniqueOptions(sourceRows.map((emp) => emp.estado)),
    [sourceRows],
  );

  const filteredRowsAll = useMemo(
    () =>
      sourceRows.filter((emp) => {
        const nombre = getNombreCompleto(emp);
        const passNombre =
          nombreSeleccionado.length === 0 ||
          nombreSeleccionado.includes(nombre);
        const passPuesto =
          puestoSeleccionado.length === 0 ||
          puestoSeleccionado.includes(emp.puesto);
        const unidadNegocioEmpleado =
          emp.unidad_negocio || String(emp.sucursal || "");
        const passUnidadNegocio =
          unidadNegocioSeleccionada.length === 0 ||
          unidadNegocioSeleccionada.includes(unidadNegocioEmpleado);
        const passDepartamento =
          departamentoSeleccionado.length === 0 ||
          departamentoSeleccionado.includes(emp.departamento);
        const passEstado =
          estadoSeleccionado.length === 0 ||
          estadoSeleccionado.includes(emp.estado);
        const passEstadoTab = estadoTab === "Todos" || emp.estado === estadoTab;
        return (
          passNombre &&
          passPuesto &&
          passUnidadNegocio &&
          passDepartamento &&
          passEstado &&
          passEstadoTab &&
          coincideCampos(emp, Object.fromEntries(Object.entries(camposSeleccionados).filter(([id]) => camposConfigurados.some(c => c.id === id && c.activo && c.filtros))))
        );
      }),
    [
      sourceRows,
      nombreSeleccionado,
      puestoSeleccionado,
      unidadNegocioSeleccionada,
      departamentoSeleccionado,
      estadoSeleccionado,
      estadoTab,
      camposSeleccionados,
      camposConfigurados,
    ],
  );

  const hasActiveHeaderFilters =
    Object.values(filtrosCamposVigentes).some(values => values.length > 0) ||
    nombreSeleccionado.length > 0 ||
    puestoSeleccionado.length > 0 ||
    unidadNegocioSeleccionada.length > 0 ||
    departamentoSeleccionado.length > 0 ||
    estadoSeleccionado.length > 0;

  // Cuando tenemos el dataset completo (filterOptionsRows) o hay algún filtro /
  // pestaña activa, paginamos y ordenamos en cliente para que el orden A-Z y las
  // pestañas apliquen a TODOS los empleados y no solo a la página del servidor.
  const fullDatasetAvailable =
    (sourceRows?.length || 0) > 0 && (filterOptionsRows?.length || 0) > 0;
  const useClientPagination =
    hasActiveHeaderFilters || estadoTab !== "Todos" || fullDatasetAvailable;

  const displayedRows = useMemo(() => {
    if (!useClientPagination) {
      // Sin dataset completo ni filtros: página del servidor, ordenada A-Z.
      return ordenarPorNombre(dedupeEmployeesById(empleados || []));
    }
    const ordenados = ordenarPorNombre(filteredRowsAll);
    let offset = (page - 1) * limit;
    if (offset >= ordenados.length) offset = 0; // evita página vacía al cambiar de tab
    return ordenados.slice(offset, offset + limit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useClientPagination, empleados, page, limit, filteredRowsAll]);

  useEffect(() => {
    onHeaderFilteringMetaChange?.({
      active: useClientPagination,
      total: useClientPagination
        ? filteredRowsAll.length
        : empleados?.length || 0,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useClientPagination, filteredRowsAll.length, empleados?.length]); // ⚠️ onHeaderFilteringMetaChange excluido: es setHeaderFilterMeta, estable, pero al ser llamado como función causa loop

  const clearAllHeaderFilters = () => {
    setCamposSeleccionados({});
    setNombreSeleccionado([]);
    setPuestoSeleccionado([]);
    setUnidadNegocioSeleccionada([]);
    setDepartamentoSeleccionado([]);
    setEstadoSeleccionado([]);
  };

  // El botón "Limpiar" del toolbar (page.jsx) incrementa este token para
  // limpiar también los filtros de encabezado, que viven en este componente.
  useEffect(() => {
    if (!limpiarFiltrosToken) return;
    clearAllHeaderFilters();
  }, [limpiarFiltrosToken]);

  // ——— Pestañas por estado ———
  const ESTADO_ORDEN = ["Activo", "Inactivo", "Baja"];
  const estadosPresentes = [
    ...ESTADO_ORDEN.filter((e) => estadoOptions.includes(e)),
    ...estadoOptions.filter((e) => !ESTADO_ORDEN.includes(e)),
  ];
  const tabsEstado = [...estadosPresentes, "Todos"];
  const conteoEstado = (tab) =>
    tab === "Todos"
      ? sourceRows.length
      : sourceRows.filter((e) => e.estado === tab).length;
  // Conteos por pestaña hacia page.jsx (Pestanas y franja de indicadores). Se reporta solo cuando cambian.
  const resumenConteos = JSON.stringify(
    Object.fromEntries(tabsEstado.map((tab) => [tab, conteoEstado(tab)])),
  );
  useEffect(() => {
    onConteosEstado?.(JSON.parse(resumenConteos));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumenConteos]);

  // ——— Exportar a Excel la lista (respeta pestaña y filtros activos) ———
  const exportarExcel = async () => {
    const filas = useClientPagination
      ? ordenarPorNombre(filteredRowsAll)
      : ordenarPorNombre(sourceRows);
    if (!filas.length) return;
    try {
      setExportando(true);
      const ExcelJS = (await import("exceljs")).default;

      const fileSaverModule = await import("file-saver");
      const saveAs =
        fileSaverModule.saveAs ||
        fileSaverModule.default?.saveAs ||
        fileSaverModule.default;

      if (typeof saveAs !== "function") {
        throw new Error("No se pudo cargar la función de descarga");
      }
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet("Empleados");
      ws.columns = [
        { header: "Nombre", key: "nombre", width: 34 },
        { header: "Código", key: "codigo", width: 12 },
        { header: "Puesto", key: "puesto", width: 24 },
        { header: "Unidad de negocio", key: "unidad", width: 22 },
        { header: "Departamento", key: "departamento", width: 22 },
        { header: "Correo", key: "correo", width: 28 },
        { header: "Teléfono", key: "telefono", width: 16 },
        { header: "Ingreso", key: "ingreso", width: 14 },
        { header: "Estado", key: "estado", width: 12 },
      ];
      ws.getRow(1).eachCell((cell) => {
        cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF1F2937" },
        };
        cell.alignment = { horizontal: "center", vertical: "middle" };
      });
      filas.forEach((emp) => {
        ws.addRow({
          nombre: getNombreCompleto(emp),
          codigo: emp.nip || "",
          puesto: emp.puesto || "",
          unidad: emp.unidad_negocio || emp.sucursal || "",
          departamento: emp.departamento || "",
          correo: emp.correo || "",
          telefono: emp.telefono || "",
          ingreso: emp.fecha_ingreso
            ? formatDateDMY(dayjs(emp.fecha_ingreso))
            : "",
          estado: emp.estado || "",
        });
      });
      const buffer = await wb.xlsx.writeBuffer();
      const sufijo = estadoTab === "Todos" ? "todos" : estadoTab.toLowerCase();
      saveAs(
        new Blob([buffer]),
        `empleados_${sufijo}_${dayjs().format("YYYYMMDD_HHmm")}.xlsx`,
      );
    } finally {
      setExportando(false);
    }
  };

  const filtroEncabezado = (key, selected, onChange, options, placeholder, nombre = false) => (
    <TableHead key={key} className={nombre ? TH_NOMBRE : TH}>
      <HeaderMultiFilter
        selected={selected}
        onChange={onChange}
        options={options}
        placeholder={placeholder}
      />
    </TableHead>
  );

  function renderEncabezado(key) {
    switch (key) {
      case "empleado": return filtroEncabezado(key, nombreSeleccionado, setNombreSeleccionado, nombreOptions, "Nombre", true);
      case "puesto": return filtroEncabezado(key, puestoSeleccionado, setPuestoSeleccionado, puestoOptions, "Puesto");
      case "unidad": return filtroEncabezado(key, unidadNegocioSeleccionada, setUnidadNegocioSeleccionada, unidadNegocioOptions, "Unidad de negocio");
      case "departamento": return filtroEncabezado(key, departamentoSeleccionado, setDepartamentoSeleccionado, departamentoOptions, "Depto.");
      case "correo": return <TableHead key={key} className={TH}>Correo</TableHead>;
      case "telefono": return <TableHead key={key} className={TH}>Teléfono</TableHead>;
      case "ingreso": return <TableHead key={key} className={TH}>Ingreso</TableHead>;
      case "estado": return filtroEncabezado(key, estadoSeleccionado, setEstadoSeleccionado, estadoOptions, "Estado");
      case "sincronizacion": return <TableHead key={key} className={TH}>Sincronización</TableHead>;
      default: {
        const c = camposDisponibles.find(c => claveColumnaCampo(c.id) === key);
        if (!c) return null;
        return <TableHead key={key} className={TH}>
          {c.filtros ? <HeaderMultiFilter placeholder={c.nombre} options={opcionesCampo(c, sourceRows)} selected={filtrosCamposVigentes[c.id] || []} onChange={values => cambiarCampoFiltro(c.id, values)} /> : c.nombre}
        </TableHead>;
      }
    }
  }

  const vacio = <span className={VACIO}>—</span>;

  function renderCelda(key, emp, nombreCompleto) {
    switch (key) {
      case "empleado": return (
          <TableCell key={key} className={CELDA_NOMBRE}>
            <div className="flex items-center gap-2.5">
              <Avatar className="h-7 w-7 shrink-0">
                {getFotoPerfilUrl(emp.foto_perfil) ? (
                  <AvatarImage
                    src={getFotoPerfilUrl(emp.foto_perfil)}
                    alt={nombreCompleto}
                  />
                ) : null}
                {/* Avatar como en la app del empleado: azul claro con iniciales azules. */}
                <AvatarFallback className="bg-blue-50 text-[11px] font-semibold text-blue-700">
                  {getInitials(nombreCompleto)}
                </AvatarFallback>
              </Avatar>
              <span>{nombreCompleto}</span>
              {emp?.nip ? (
                <span className={`${SECUNDARIO} font-normal`} title="Código">
                  · {emp.nip}
                </span>
              ) : null}
            </div>
          </TableCell>
      );
      case "puesto": return <TableCell key={key}>{emp.puesto || vacio}</TableCell>;
      case "unidad": return <TableCell key={key}>{emp.unidad_negocio || emp.sucursal || vacio}</TableCell>;
      case "departamento": return <TableCell key={key}>{emp.departamento || vacio}</TableCell>;
      case "correo": return (
          <TableCell key={key}>
            {emp?.correo ? (
              <a
                href={`mailto:${emp.correo}`}
                className="hover:text-brand hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                {emp.correo}
              </a>
            ) : vacio}
          </TableCell>
      );
      case "telefono": return <TableCell key={key}>{emp?.telefono || vacio}</TableCell>;
      case "ingreso": return (
          <TableCell key={key}>
            {emp.fecha_ingreso
              ? formatDateDMY(dayjs(emp.fecha_ingreso))
              : vacio}
          </TableCell>
      );
      case "estado": return (
          <TableCell key={key}>
            <EstadoBadge estado={emp.estado} className="text-[12px]" />
          </TableCell>
      );
      case "sincronizacion": return (
          <TableCell key={key}>
            <SincronizacionBadge
              sincronizacion={emp.sincronizacion_checador}
            />
          </TableCell>
      );
      default: {
        const c = camposDisponibles.find(c => claveColumnaCampo(c.id) === key);
        if (!c) return null;
        return <TableCell key={key}>{Number(c.id_empresa) === Number(emp.id_empresa) ? String(parseCampos(emp.campos_personalizados)[c.id] ?? "") || "Sin asignar" : "—"}</TableCell>;
      }
    }
  }

  const sinEmpleados = !empleados || empleados.length === 0;

  return (
    <div className={TARJETA_TABLA}>
      <BarraTabla
        page={page}
        limit={limit}
        total={total}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
        izquierda={
          <Button
            variant="outline"
            onClick={exportarExcel}
            disabled={exportando || sinEmpleados}
            className={BOTON_BARRA}
          >
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            {exportando ? "Exportando…" : "Exportar Excel"}
          </Button>
        }
      />

      <ActiveFilterChips
        groups={[
          ...camposFiltrables.map(c => ({ category: c.nombre, values: filtrosCamposVigentes[c.id] || [], options: opcionesCampo(c, sourceRows), onChange: values => cambiarCampoFiltro(c.id, values) })),
          {
            category: "Nombre",
            values: nombreSeleccionado,
            options: nombreOptions,
            onChange: setNombreSeleccionado,
          },
          {
            category: "Puesto",
            values: puestoSeleccionado,
            options: puestoOptions,
            onChange: setPuestoSeleccionado,
          },
          {
            category: "Unidad de negocio",
            values: unidadNegocioSeleccionada,
            options: unidadNegocioOptions,
            onChange: setUnidadNegocioSeleccionada,
          },
          {
            category: "Departamento",
            values: departamentoSeleccionado,
            options: departamentoOptions,
            onChange: setDepartamentoSeleccionado,
          },
          {
            category: "Estado",
            values: estadoSeleccionado,
            options: estadoOptions,
            onChange: setEstadoSeleccionado,
          },
        ]}
        onClearAll={clearAllHeaderFilters}
      />

      {sinEmpleados ? (
        <div className={SIN_DATOS}>No hay empleados o búsqueda sin resultados.</div>
      ) : (
      <div className={DESPLAZA_TABLA}>
        <Table>
          <TableHeader>
            <TableRow className={FILA_ENCABEZADO}>
              {columnasOrdenadas.map(renderEncabezado)}
              <TableHead className={`${TH} right-0 z-20 text-right`}>
                Acciones
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={visibleColumnCount} className={SIN_DATOS}>
                  No hay empleados o búsqueda sin resultados.
                </TableCell>
              </TableRow>
            ) : (
              displayedRows.map((emp) => {
                const nombreCompleto = getNombreCompleto(emp);

                return (
                  <TableRow
                    className={FILA_CLIC}
                    key={emp.id_empleado}
                    onClick={() => abrirFormulario(emp)}
                  >
                    {columnasOrdenadas.map(key => renderCelda(key, emp, nombreCompleto))}
                    <TableCell
                      className="sticky right-0 z-[5] bg-white group-hover:bg-gray-50"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <AccionesFila
                        emp={emp}
                        nombreCompleto={nombreCompleto}
                        onVer={() => abrirFormulario(emp)}
                        onEditar={() => (editarEmpleado ?? abrirFormulario)(emp)}
                        page={page}
                        limit={limit}
                        mutate={mutate}
                        onEmployeeChanged={onEmployeeChanged}
                      />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      )}
    </div>
  );
}

// Acciones de cada renglón (01/12/2026, estándar de listas): un lápiz compacto (32 px) y el menú «⋯» con TODAS las
// acciones que ya existían (ver ficha, editar, cambiar contraseña, dar de baja / reactivar). CambiarContrasenaEmpleado y
// EstadoEmpleadoDialog traen su propio botón y su diálogo; se montan ocultos y el menú pulsa su botón, así sus diálogos
// y llamadas siguen idénticos.
function AccionesFila({ emp, nombreCompleto, onVer, onEditar, page, limit, mutate, onEmployeeChanged }) {
  const ocultosRef = useRef(null);
  // Tras cerrar el menú (setTimeout) para que el diálogo no compita con el foco del menú.
  const pulsar = (accion) => setTimeout(() => {
    ocultosRef.current?.querySelector(`[data-accion-oculta="${accion}"] button`)?.click();
  }, 0);
  const activo = emp.estado === "Activo";
  const item = "gap-2 text-[13px]";

  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        onClick={onEditar}
        className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        title="Editar"
        aria-label={`Editar a ${nombreCompleto}`}
      >
        <Pencil className="h-4 w-4" />
      </button>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 data-[state=open]:bg-slate-100"
            aria-label={`Más acciones de ${nombreCompleto}`}
            title="Más acciones"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          <DropdownMenuItem className={item} onSelect={onVer}>
            <Eye className="h-4 w-4" /> Ver ficha
          </DropdownMenuItem>
          <DropdownMenuItem className={item} onSelect={onEditar}>
            <Pencil className="h-4 w-4" /> Editar
          </DropdownMenuItem>
          {!demoCompartida && (
            <DropdownMenuItem className={item} onSelect={() => pulsar("contrasena")}>
              <KeyRound className="h-4 w-4" /> Cambiar contraseña
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {activo ? (
            <DropdownMenuItem className={`${item} text-red-700 focus:text-red-700`} onSelect={() => pulsar("estado")}>
              <Trash2 className="h-4 w-4 text-red-600" /> Dar de baja
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem className={`${item} text-green-700 focus:text-green-700`} onSelect={() => pulsar("estado")}>
              <ShieldCheck className="h-4 w-4 text-green-600" /> Reactivar
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Botones originales ocultos: abren sus propios diálogos (en portal, se ven aunque esto esté oculto). */}
      <span ref={ocultosRef} className="hidden" aria-hidden="true">
        {!demoCompartida && (
          <span data-accion-oculta="contrasena">
            <CambiarContrasenaEmpleado empleado={emp} />
          </span>
        )}
        <span data-accion-oculta="estado">
          <EstadoEmpleadoDialog
            item={emp}
            limit={limit}
            page={page}
            mutate={mutate}
            onEmployeeChanged={onEmployeeChanged}
          />
        </span>
      </span>
    </div>
  );
}
