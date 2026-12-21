"use client";

/**
 * Página de Panel para "Aguinaldos"
 * - Relación:
 *   - Navegación: `src/components/Sidebar/nav-main.jsx`
 *   - API cliente: `src/lib/aguinaldosApi.js`
 *   - Hook datos: `src/hooks/useAguinaldosData.js`
 *   - Hook empleados: `src/hooks/useEmpleadosActivosAguinaldo.js`
 */

import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import useAguinaldosData from "@/hooks/useAguinaldosData";
import { aguinaldosApi } from "@/lib/aguinaldosApi";
import {
  AlertTriangle,
  Calculator,
  Download,
  Save,
  Search,
} from "lucide-react";
import dayjs from "dayjs";
import { NOTA_BRUTO, corteAguinaldoPorOmision, formulaAguinaldo } from "@/lib/calculos/calculosLft.mjs";
import { cargarCodigo } from "@/lib/cargaSegura.mjs";
import AguinaldoViewDialog from "./AguinaldoViewDialog";
import CambiarEstadoDialog from "./CambiarEstadoDialog";
import styles from "./aguinaldos-theme.module.css";
import AccesosRapidos from "@/components/AccesosRapidos";
import useSWR from "swr";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import { fetchImageAsDataUrl } from "@/lib/pdfCompanyLogo";
import {
  ADAMIA,
  gradientLine,
  applyAdamiaFont,
  loadAdamiaMarca,
  dibujarPieAdamia,
} from "@/lib/pdfAdamiaTheme";
import { nombreArchivoPdf } from "@/lib/nombreArchivo.mjs";
import HeaderMultiFilter from "@/components/tabla/HeaderMultiFilter";
import ActiveFilterChips from "@/components/tabla/ActiveFilterChips";
import { Combobox } from "@/components/Combobox";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { Pestanas } from "@/components/tabla/estandar/Segmentado";
import { AccionesFila, BotonTexto, BotonAlta } from "@/components/tabla/estandar/Acciones";
import {
  BUSCADOR, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_CLIC, FILA_ENCABEZADO, FILA_FILTROS,
  SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { CLASE_CONTROL, EncabezadoPagina, Nota } from "@/components/formulario";
import { AvisoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { compararNombres, ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";

// (16/12/2026, INC descargas cortadas) jsPDF se descarga al pedir el PDF, no al abrir la pantalla; si no llega, ErrorCarga
// con «No se pudo preparar el PDF…» (lo muestra la acción o, si no lo atrapa, components/carga/AvisoCargaFallida).
const cargarJsPDF = () => cargarCodigo(() => import("jspdf"), { que: "el PDF" }).then((m) => m.jsPDF);

// Tono de etiqueta del estado de un cálculo guardado (estándar de listas).
const TONO_ESTADO_CALCULO = { Pagado: "exito", Cancelado: "error", Pendiente: "aviso" };
// Calculadora (propuesta de homologación, 01/12/2026): etiqueta 13 px slate-500, ayuda 12.5 px y los campos chicos
// dentro de la tabla de selección (32 px, 13 px, cifras tabulares a la derecha).
const ETIQUETA_AGU = "text-[13px] text-slate-500";
const AYUDA_AGU = "m-0 text-[12.5px] text-slate-500";
// Recuadro de las tablas de la calculadora (sin sombra: ya van dentro de la hoja).
const CAJA_TABLA = "overflow-hidden rounded-xl border border-slate-200 bg-white";
const CONTROL_CELDA = "ml-auto h-8 w-24 rounded-lg border-slate-200 px-2 text-right text-[13px] tabular-nums";

export default function PageAguinaldos() {
  const { dataUser } = useAuth();
  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();

  const empresaFiltro = "all";
  const [unidadCalculo, setUnidadCalculo] = useState("");

  const mostrarEmpresa = empresaFiltro !== "all";

  // Para la tabla
  const idEmpresaFiltro =
    empresaFiltro === "all" ? "all" : Number(empresaFiltro);

  // Para el cálculo
  const idEmpresaCalculo = unidadCalculo
    ? Number(unidadById?.[String(unidadCalculo)]?.id_empresa)
    : null;

  /**
   * Datos de empresa para marca/imagen en PDFs.
   * - Relación: el logo se administra en `src/app/panel/cuenta/Empresa/ImagenEmpresa.jsx`.
   */
  const { data: empresaData } = useSWR(
    idEmpresaCalculo ? `/empresas/${idEmpresaCalculo}` : null,
    fetcherWithToken,
    swr_config,
  );

  /**
   * Logo precargado para PDFs (DataURL).
   * - Se usa en el header del formato unificado (Permisos/Mapa de Rutas).
   * - Fallback garantizado a `/assets/logo.png`.
   */
  const [logoDataUrl, setLogoDataUrl] = useState(null);
  useEffect(() => {
    let alive = true;
    const run = async () => {
      const companyUrl = empresaData?.url_imagen;
      const companyDataUrl = companyUrl
        ? await fetchImageAsDataUrl(companyUrl)
        : null;
      const fallbackDataUrl = companyDataUrl
        ? null
        : await fetchImageAsDataUrl("/assets/logo.png");
      if (alive) setLogoDataUrl(companyDataUrl || fallbackDataUrl || null);
    };
    run();
    return () => {
      alive = false;
    };
  }, [empresaData?.url_imagen]);

  // Estado tabs
  const [tab, setTab] = useState("tabla");
  const [loading, setLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState("");

  // Paginación
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [filterOptionsRows, setFilterOptionsRows] = useState([]);
  const [headerFilterMeta, setHeaderFilterMeta] = useState({
    active: false,
    total: 0,
  });
  const [idSeleccionado, setIdSeleccionado] = useState([]);
  const [empresaSeleccionada, setEmpresaSeleccionada] = useState([]);
  const [anioSeleccionado, setAnioSeleccionado] = useState([]);
  const [estadoSeleccionado, setEstadoSeleccionado] = useState([]);

  // Datos listados
  const { data, isLoading, mutate } = useAguinaldosData({
    idEmpresa: idEmpresaFiltro,
    page,
    limit,
    search: "",
    estatus: "",
    año_fiscal: "",
  });
  const calculos = data?.data || [];
  const total = data?.total || 0;
  const sourceRows = useMemo(
    () =>
      Array.isArray(filterOptionsRows) && filterOptionsRows.length > 0
        ? filterOptionsRows
        : calculos,
    [filterOptionsRows, calculos],
  );
  const uniqueOptions = (values) =>
    [...new Set(values.filter(Boolean))].sort(compararNombres); // A→Z (español, sin acentos ni mayúsculas)
  const idOptions = useMemo(
    () => uniqueOptions(sourceRows.map((c) => String(c.id_calculo || ""))),
    [sourceRows],
  );
  const empresaOptions = useMemo(
    () =>
      uniqueOptions(
        sourceRows.map(
          (c) => c.unidad_negocio || c.nombre_sucursal || c.nombre_empresa,
        ),
      ),
    [sourceRows],
  );
  const anioOptions = useMemo(
    () => uniqueOptions(sourceRows.map((c) => String(c.año_fiscal || ""))),
    [sourceRows],
  );
  const estadoOptions = useMemo(
    () => uniqueOptions(sourceRows.map((c) => c.estado || "Pendiente")),
    [sourceRows],
  );
  const filteredRowsAll = useMemo(
    () =>
      sourceRows.filter((c) => {
        const idValue = String(c.id_calculo || "");
        const empresaValue =
          c.unidad_negocio || c.nombre_sucursal || c.nombre_empresa;
        const anioValue = String(c.año_fiscal || "");
        const estadoValue = c.estado || "Pendiente";
        const passId =
          idSeleccionado.length === 0 || idSeleccionado.includes(idValue);
        const passEmpresa =
          empresaSeleccionada.length === 0 ||
          empresaSeleccionada.includes(empresaValue);
        const passAnio =
          anioSeleccionado.length === 0 || anioSeleccionado.includes(anioValue);
        const passEstado =
          estadoSeleccionado.length === 0 ||
          estadoSeleccionado.includes(estadoValue);
        return passId && passEmpresa && passAnio && passEstado;
      }),
    [
      sourceRows,
      idSeleccionado,
      empresaSeleccionada,
      anioSeleccionado,
      estadoSeleccionado,
    ],
  );
  const hasActiveHeaderFilters =
    idSeleccionado.length > 0 ||
    empresaSeleccionada.length > 0 ||
    anioSeleccionado.length > 0 ||
    estadoSeleccionado.length > 0;
  const displayedRows = useMemo(() => {
    if (!hasActiveHeaderFilters) return calculos;
    const offset = (page - 1) * limit;
    return filteredRowsAll.slice(offset, offset + limit);
  }, [hasActiveHeaderFilters, calculos, page, limit, filteredRowsAll]);
  const clearAllHeaderFilters = () => {
    setIdSeleccionado([]);
    setEmpresaSeleccionada([]);
    setAnioSeleccionado([]);
    setEstadoSeleccionado([]);
  };

  useEffect(() => {
    let isCancelled = false;
    const loadFilterOptionsRows = async () => {
      try {
        const pageSize = 500;
        const firstResp = await aguinaldosApi.listar({
          empresa: idEmpresaFiltro,
          page: 1,
          limit: pageSize,
          search: "",
          estatus: "",
          año_fiscal: "",
        });
        let allRows = Array.isArray(firstResp?.data) ? firstResp.data : [];
        const totalRows = Number(firstResp?.total || allRows.length);
        const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
        for (let currentPage = 2; currentPage <= totalPages; currentPage += 1) {
          const pageResp = await aguinaldosApi.listar({
            empresa: idEmpresaFiltro,
            page: currentPage,
            limit: pageSize,
            search: "",
            estatus: "",
            año_fiscal: "",
          });
          const rows = Array.isArray(pageResp?.data) ? pageResp.data : [];
          allRows = [...allRows, ...rows];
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
  }, [idEmpresaFiltro]);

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

  // ---------------- Calculadora Masiva ----------------
  // (27/11/2026) Aguinaldo anual: corte al 31 de diciembre (con un corte anterior se paga proporcional, art. 87).
  const [fechaCorte, setFechaCorte] = useState(
    corteAguinaldoPorOmision(dayjs().format("YYYY-MM-DD")),
  );
  const [añoFiscalCalculo, setAñoFiscalCalculo] = useState(
    dayjs().year().toString(),
  );
  const [observaciones, setObservaciones] = useState("");
  const [empleadosSeleccionados, setEmpleadosSeleccionados] = useState([]);
  const [empleadosCargados, setEmpleadosCargados] = useState([]);
  const [busquedaEmpleados, setBusquedaEmpleados] = useState("");
  const [selectAll, setSelectAll] = useState(false);
  const [resultadoCalculo, setResultadoCalculo] = useState(null);
  const [guardable, setGuardable] = useState(false);
  const [estadosIndividuales, setEstadosIndividuales] = useState({}); // { id_empleado: "Pendiente" }
  const [deleteRow, setDeleteRow] = useState(null);
  // (19/12/2026) Un cálculo con aguinaldos pagados no se elimina: el mensaje del servidor se ve en la ventana.
  const [deleteError, setDeleteError] = useState("");
  // (19/12/2026) Resultado de «Cambiar estado» en la LISTA (antes se escribía en el mensaje de la pestaña del cálculo
  // y en la lista no se veía ni el éxito ni el error).
  const [avisoLista, setAvisoLista] = useState(null); // { tono: "exito" | "aviso" | "error", texto }
  const [eliminando, setEliminando] = useState(false);
  const [viewRow, setViewRow] = useState(null);
  const [estadoDialogOpen, setEstadoDialogOpen] = useState(false);
  const [calculoParaCambiarEstado, setCalculoParaCambiarEstado] =
    useState(null);

  const resetFormulario = () => {
    setFechaCorte(corteAguinaldoPorOmision(dayjs().format("YYYY-MM-DD")));
    setAñoFiscalCalculo(dayjs().year().toString());
    setObservaciones("");
    setEmpleadosSeleccionados([]);
    setEmpleadosCargados([]);
    setSelectAll(false);
    setResultadoCalculo(null);
    setGuardable(false);
    setEstadosIndividuales({});
  };

  // Cargar empleados cuando se abre el tab de calculadora
  useEffect(() => {
    if (tab === "calculadora" && idEmpresaCalculo) {
      cargarEmpleados();
    }
  }, [tab, idEmpresaCalculo]);

  // Actualizar automáticamente el año fiscal cuando cambia la fecha de corte
  // - Relación: si se selecciona una fecha de otro año, el año fiscal debe cambiar automáticamente
  // - Siempre sincroniza el año fiscal con el año de la fecha de corte seleccionada
  useEffect(() => {
    if (fechaCorte) {
      const añoFechaCorte = dayjs(fechaCorte).year();
      const añoFiscalActual = parseInt(añoFiscalCalculo) || añoFechaCorte;

      // Siempre actualizar el año fiscal para que coincida con el año de la fecha de corte
      // Esto asegura que si seleccionas una fecha de 2024, el año fiscal cambie a 2024 automáticamente
      if (añoFechaCorte !== añoFiscalActual) {
        setAñoFiscalCalculo(añoFechaCorte.toString());
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fechaCorte]);

  // Cargar automáticamente días no trabajados cuando cambian fecha de corte, año fiscal o empleados seleccionados
  // - Relación: similar a finiquitos, consulta automáticamente desde la tabla asistencias
  // - Se ejecuta automáticamente sin necesidad de botón manual
  // - Se ejecuta con un delay para asegurar que el estado se haya actualizado completamente
  useEffect(() => {
    if (
      fechaCorte &&
      añoFiscalCalculo &&
      empleadosSeleccionados.length > 0 &&
      tab === "calculadora"
    ) {
      // Cargar automáticamente después de un delay para asegurar que el estado se haya actualizado
      const timer = setTimeout(() => {
        cargarDiasNoTrabajadosAutomaticamente();
      }, 500);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fechaCorte, añoFiscalCalculo, empleadosSeleccionados.length]);

  const cargarEmpleados = async () => {
    try {
      const resp = await aguinaldosApi.empleadosActivos({
        empresa: idEmpresaCalculo,
        q: "",
        limit: 1000,
      });
      setEmpleadosCargados(ordenarEmpleados(resp?.data || [], (e) => e.nombre_completo)); // A→Z por nombre_completo
    } catch (error) {
      console.error("Error al cargar empleados:", error);
    }
  };

  // Filtrar empleados según búsqueda
  const empleadosFiltrados = useMemo(() => {
    return empleadosCargados.filter((emp) => {
      if (!busquedaEmpleados.trim()) return true;
      const busqueda = busquedaEmpleados.toLowerCase();
      return (
        emp.nombre_completo?.toLowerCase().includes(busqueda) ||
        emp.puesto?.toLowerCase().includes(busqueda) ||
        emp.departamento?.toLowerCase().includes(busqueda)
      );
    });
  }, [empleadosCargados, busquedaEmpleados]);

  // Actualizar selectAll cuando cambian los empleados filtrados o seleccionados
  useEffect(() => {
    if (empleadosFiltrados.length === 0) {
      setSelectAll(false);
      return;
    }
    const todosSeleccionados = empleadosFiltrados.every((emp) =>
      empleadosSeleccionados.some((sel) => sel.id === emp.id),
    );
    setSelectAll(todosSeleccionados);
  }, [empleadosFiltrados, empleadosSeleccionados]);

  const toggleSelectAll = async () => {
    const nuevoEstado = !selectAll;
    setSelectAll(nuevoEstado);
    if (nuevoEstado) {
      // Seleccionar solo los empleados filtrados (visibles) y cargar automáticamente sus días no trabajados
      const idsFiltrados = new Set(empleadosFiltrados.map((e) => e.id));
      const empleadosExistentes = empleadosSeleccionados.filter(
        (e) => !idsFiltrados.has(e.id),
      );

      // Cargar días no trabajados para los nuevos empleados seleccionados
      const nuevosEmpleados = await Promise.all(
        empleadosFiltrados.map(async (emp) => {
          const existente = empleadosSeleccionados.find((e) => e.id === emp.id);
          if (existente) {
            return existente;
          }

          // Cargar automáticamente días no trabajados si hay fecha de corte y año fiscal
          const nuevoEmpleado = { ...emp };
          if (fechaCorte && añoFiscalCalculo) {
            try {
              const datosDiasNoTrab =
                await aguinaldosApi.obtenerDiasNoTrabajados({
                  idEmpleado: emp.id,
                  fechaIngreso: emp.fecha_ingreso,
                  fechaCorte: fechaCorte,
                  añoFiscal: añoFiscalCalculo,
                });
              nuevoEmpleado.dias_no_trabajados = parseFloat(
                datosDiasNoTrab?.dias_no_trabajados || 0,
              );
            } catch (error) {
              console.error(
                `Error al obtener días no trabajados para empleado ${emp.id}:`,
                error,
              );
              nuevoEmpleado.dias_no_trabajados = 0;
            }
          } else {
            nuevoEmpleado.dias_no_trabajados = 0;
          }
          return nuevoEmpleado;
        }),
      );

      setEmpleadosSeleccionados([...empleadosExistentes, ...nuevosEmpleados]);
    } else {
      // Deseleccionar solo los empleados filtrados (visibles)
      const idsFiltrados = new Set(empleadosFiltrados.map((e) => e.id));
      setEmpleadosSeleccionados(
        empleadosSeleccionados.filter((e) => !idsFiltrados.has(e.id)),
      );
    }
  };

  const toggleEmpleado = async (emp) => {
    const existe = empleadosSeleccionados.find((e) => e.id === emp.id);
    if (existe) {
      setEmpleadosSeleccionados(
        empleadosSeleccionados.filter((e) => e.id !== emp.id),
      );
    } else {
      // Al agregar un empleado, cargar automáticamente sus días no trabajados
      const nuevoEmpleado = { ...emp };
      if (fechaCorte && añoFiscalCalculo) {
        try {
          const datosDiasNoTrab = await aguinaldosApi.obtenerDiasNoTrabajados({
            idEmpleado: emp.id,
            fechaIngreso: emp.fecha_ingreso,
            fechaCorte: fechaCorte,
            añoFiscal: añoFiscalCalculo,
          });
          nuevoEmpleado.dias_no_trabajados = parseFloat(
            datosDiasNoTrab?.dias_no_trabajados || 0,
          );
        } catch (error) {
          console.error(
            `Error al obtener días no trabajados para empleado ${emp.id}:`,
            error,
          );
          nuevoEmpleado.dias_no_trabajados = 0;
        }
      } else {
        nuevoEmpleado.dias_no_trabajados = 0;
      }
      setEmpleadosSeleccionados([...empleadosSeleccionados, nuevoEmpleado]);
    }
  };

  const actualizarSalario = (id, valor) => {
    setEmpleadosSeleccionados(
      empleadosSeleccionados.map((e) =>
        e.id === id ? { ...e, salario_diario: parseFloat(valor) || 0 } : e,
      ),
    );
  };

  const actualizarDiasAguinaldo = (id, valor) => {
    setEmpleadosSeleccionados(
      empleadosSeleccionados.map((e) =>
        e.id === id ? { ...e, dias_aguinaldo: parseFloat(valor) || 15 } : e,
      ),
    );
  };

  const actualizarDiasNoTrabajados = (id, valor) => {
    setEmpleadosSeleccionados(
      empleadosSeleccionados.map((e) =>
        e.id === id ? { ...e, dias_no_trabajados: parseFloat(valor) || 0 } : e,
      ),
    );
  };

  // Función para cargar automáticamente los días no trabajados desde la base de datos
  // - Relación: consulta la tabla `asistencias` para contar días donde asistencia = 0 o NULL
  // - Similar a finiquitos pero adaptado para aguinaldos (usa año fiscal y fecha de corte)
  // - Se ejecuta automáticamente sin mostrar mensajes ni loading para no interrumpir al usuario
  const cargarDiasNoTrabajadosAutomaticamente = async () => {
    // Usar los valores actuales del estado para asegurar que se usen los más recientes
    const fechaCorteActual = fechaCorte;
    const añoFiscalActual = añoFiscalCalculo;
    const empleadosActuales = empleadosSeleccionados;

    if (
      !fechaCorteActual ||
      !añoFiscalActual ||
      empleadosActuales.length === 0
    ) {
      return;
    }

    try {
      const empleadosActualizados = await Promise.all(
        empleadosActuales.map(async (emp) => {
          try {
            // Buscar el empleado en la lista cargada para obtener fecha_ingreso
            const empleadoCompleto =
              empleadosCargados.find((e) => e.id === emp.id) || emp;
            const datosDiasNoTrab = await aguinaldosApi.obtenerDiasNoTrabajados(
              {
                idEmpleado: emp.id,
                fechaIngreso: empleadoCompleto.fecha_ingreso,
                fechaCorte: fechaCorteActual,
                añoFiscal: añoFiscalActual,
              },
            );
            return {
              ...emp,
              dias_no_trabajados: parseFloat(
                datosDiasNoTrab?.dias_no_trabajados || 0,
              ),
            };
          } catch (error) {
            console.error(
              `Error al obtener días no trabajados para empleado ${emp.id}:`,
              error,
            );
            // Si hay error, mantener el valor actual
            return emp;
          }
        }),
      );
      setEmpleadosSeleccionados(empleadosActualizados);
    } catch (error) {
      console.error("Error al cargar días no trabajados:", error);
    }
  };

  const calcularAguinaldos = async () => {
    if (empleadosSeleccionados.length === 0) {
      setAlertMsg("⚠️ Debes seleccionar al menos un empleado");
      return;
    }

    if (!fechaCorte) {
      setAlertMsg("⚠️ Debes especificar la fecha de corte");
      return;
    }

    if (!añoFiscalCalculo) {
      setAlertMsg("⚠️ Debes especificar el año fiscal");
      return;
    }

    setLoading(true);
    setAlertMsg("");

    try {
      const añoFiscalNum = parseInt(añoFiscalCalculo);
      const fechaFinAñoFiscal = dayjs(`${añoFiscalNum}-12-31`).endOf("day");
      const fechaCorteDate = dayjs(fechaCorte);

      // Validar que los empleados seleccionados hayan trabajado durante el año fiscal
      const empleadosValidos = [];
      const empleadosExcluidos = [];

      empleadosSeleccionados.forEach((e) => {
        const fechaIngreso = dayjs(e.fecha_ingreso);
        // Si ingresó después del final del año fiscal o después de la fecha de corte, no aplica
        if (
          fechaIngreso.isAfter(fechaFinAñoFiscal) ||
          fechaIngreso.isAfter(fechaCorteDate)
        ) {
          empleadosExcluidos.push(
            e.nombre_completo || e.nombre || `Empleado ${e.id}`,
          );
        } else {
          empleadosValidos.push(e);
        }
      });

      if (empleadosValidos.length === 0) {
        setAlertMsg(
          `⚠️ Ninguno de los empleados seleccionados trabajó durante el año fiscal ${añoFiscalNum}. Verifica las fechas de ingreso.`,
        );
        setLoading(false);
        return;
      }

      if (empleadosExcluidos.length > 0) {
        setAlertMsg(
          `ℹ️ ${
            empleadosExcluidos.length
          } empleado(s) fueron excluidos porque no trabajaron durante el año fiscal ${añoFiscalNum}: ${empleadosExcluidos.join(
            ", ",
          )}`,
        );
      }

      const payload = {
        empleados_ids: empleadosValidos.map((e) => ({
          id_empleado: e.id,
          salario_diario: e.salario_diario || e.salario_diario || 0,
          dias_aguinaldo: e.dias_aguinaldo || e.aguinaldo_dias || 15,
          dias_no_trabajados: e.dias_no_trabajados || 0,
        })),
        fecha_corte: fechaCorte,
        año_fiscal: añoFiscalNum,
        observaciones: observaciones,
      };

      const res = await aguinaldosApi.calcular(payload);
      setResultadoCalculo(res);
      setGuardable(true);
      // Inicializar estados individuales como "Pendiente" por defecto
      const estadosIniciales = {};
      res.resultados.forEach((emp) => {
        estadosIniciales[emp.id_empleado] = "Pendiente";
      });
      setEstadosIndividuales(estadosIniciales);
      if (empleadosExcluidos.length === 0) {
        setAlertMsg(
          "✅ Cálculo realizado correctamente. Revisa el detalle y genera el PDF si lo requieres.",
        );
      } else {
        setAlertMsg(
          `✅ Cálculo realizado para ${res.total_empleados} empleado(s). ${empleadosExcluidos.length} empleado(s) fueron excluidos por no trabajar durante el año fiscal ${añoFiscalNum}.`,
        );
      }
    } catch (error) {
      setAlertMsg(
        "❌ Error al calcular: " + (error?.message || "Error desconocido"),
      );
    } finally {
      setLoading(false);
    }
  };

  const guardarCalculo = async () => {
    if (!resultadoCalculo) return;

    setLoading(true);
    try {
      // (19/12/2026) «Calculado por» lo pone el servidor con la sesión; se sigue mandando solo por compatibilidad.
      const calculadoPor = dataUser?.correo || dataUser?.email || "Sistema";

      // Agregar estados individuales a los resultados antes de guardar
      const resultadosConEstados = resultadoCalculo.resultados.map((emp) => ({
        ...emp,
        estado: estadosIndividuales[emp.id_empleado] || "Pendiente",
      }));

      const payloadConCalculadoPor = {
        ...resultadoCalculo,
        resultados: resultadosConEstados,
        calculado_por: calculadoPor,
      };

      const res = await aguinaldosApi.guardar(payloadConCalculadoPor);

      // Si se guardó correctamente y hay id_aguinaldo en la respuesta, actualizar estados individuales
      // Nota: El backend guarda los estados individuales, pero si necesitamos actualizarlos después,
      // podemos hacerlo aquí. Por ahora, el backend ya los guarda con el estado correcto.

      setGuardable(false);
      await mutate();
      // (19/12/2026) Se muestra en la lista (antes se escribía en esta pestaña y al cambiar a la lista no se veía).
      setAvisoLista({ tono: "exito", texto: "Cálculo guardado." });
      setTab("tabla");
      resetFormulario();
    } catch (error) {
      setAlertMsg(
        "❌ No se pudo guardar: " + (error?.response?.data?.error || error?.message || "Error desconocido"),
      );
    } finally {
      setLoading(false);
    }
  };

  // Función para generar PDF individual de un empleado
  // - Relación: genera un PDF solo con la información del empleado específico
  // - Importante: cada empleado recibe solo su información, no la de otros
  const generarPDFIndividual = async (emp) => {
    if (!emp || !resultadoCalculo) return;

    const jsPDF = await cargarJsPDF();
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "letter",
    });
    const margenIzq = 15;
    const margenDer = 195;
    let y = 10;

    // Header
    doc.setFillColor(55, 73, 94);
    doc.rect(0, 0, 220, 35, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.setFont("helvetica", "bold");
    doc.text("Adamia", margenIzq, 20);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Sistema de Gestión de Capital Humano", margenIzq, 26);
    doc.setFontSize(9);
    doc.text(
      "Fecha: " + new Date().toLocaleDateString("es-MX"),
      margenDer,
      20,
      { align: "right" },
    );

    y = 45;
    doc.setTextColor(55, 73, 94);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("RECIBO DE AGUINALDO " + resultadoCalculo.año_fiscal, 105, y, {
      align: "center",
    });

    y += 10;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(
      "Fecha de Corte: " +
        dayjs(resultadoCalculo.fecha_corte).format("DD/MM/YYYY"),
      margenIzq,
      y,
    );

    y += 10;
    // Sección: INFORMACIÓN DEL EMPLEADO
    // Dibujar rectángulo con fondo para el título de la sección
    doc.setFillColor(55, 73, 94);
    doc.rect(margenIzq, y, margenDer - margenIzq, 7, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("INFORMACIÓN DEL EMPLEADO", margenIzq + 2, y + 5);
    y += 12; // Espacio después del rectángulo (aumentado para mejor separación)

    // Información del empleado
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.text("Nombre: " + emp.nombre_completo, margenIzq, y);
    y += 5;
    doc.text("Puesto: " + (emp.puesto || "N/A"), margenIzq, y);
    y += 6;
    doc.text("Departamento: " + (emp.departamento || "N/A"), margenIzq, y);
    y += 6;
    doc.text(
      "Fecha de Ingreso: " + dayjs(emp.fecha_ingreso).format("DD/MM/YYYY"),
      margenIzq,
      y,
    );
    y += 6;
    doc.text(
      "Años Trabajados: " +
        parseFloat(emp.años_trabajados).toFixed(2) +
        " años",
      margenIzq,
      y,
    );
    y += 10; // Espacio antes de la siguiente sección

    // Sección: DETALLE DEL CÁLCULO
    // Dibujar rectángulo con fondo para el título de la sección
    doc.setFillColor(55, 73, 94);
    doc.rect(margenIzq, y, margenDer - margenIzq, 7, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("DETALLE DEL CÁLCULO", margenIzq + 2, y + 5);
    y += 12; // Espacio después del rectángulo (aumentado para mejor separación)

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.text(
      "Salario Diario: $" +
        parseFloat(emp.salario_diario).toLocaleString("es-MX", {
          minimumFractionDigits: 2,
        }),
      margenIzq,
      y,
    );
    y += 6;
    doc.text(
      "Días Aguinaldo (Ley): " +
        parseFloat(emp.dias_aguinaldo_ley).toFixed(2) +
        " días",
      margenIzq,
      y,
    );
    y += 6;
    doc.text(
      "Días Aguinaldo Calculado: " +
        parseFloat(emp.dias_aguinaldo_calculado).toFixed(2) +
        " días",
      margenIzq,
      y,
    );
    y += 6;
    doc.text(
      "Tipo: " + (emp.es_proporcional ? "Proporcional" : "Completo"),
      margenIzq,
      y,
    );
    y += 6;
    if (parseFloat(emp.dias_no_trabajados) > 0) {
      doc.text(
        "Días No Trabajados: " +
          parseFloat(emp.dias_no_trabajados).toFixed(2) +
          " días",
        margenIzq,
        y,
      );
      y += 6;
    }
    doc.text(
      "Días Trabajados: " +
        parseFloat(emp.dias_trabajados).toFixed(2) +
        " días",
      margenIzq,
      y,
    );
    y += 10; // Espacio antes del total

    // Total
    doc.setFillColor(55, 73, 94);
    doc.rect(margenIzq, y, margenDer - margenIzq, 12, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("TOTAL A PAGAR", margenIzq + 2, y + 7);
    doc.setFontSize(16);
    doc.text(
      "$" +
        parseFloat(emp.monto_aguinaldo).toLocaleString("es-MX", {
          minimumFractionDigits: 2,
        }) +
        " MXN",
      margenDer - 2,
      y + 7,
      { align: "right" },
    );

    const nombreArchivo =
      "Aguinaldo_" +
      resultadoCalculo.año_fiscal +
      "_" +
      (emp.nombre_completo || "Empleado").replace(/\s+/g, "_") +
      ".pdf";
    doc.save(nombreArchivo);
  };

  /**
   * PDF unificado (formato nuevo) - Recibo individual (Calculadora).
   * - Relación:
   *   - Botón "📄 PDF" por empleado en la tabla del cálculo (tab calculadora).
   *   - Formato consistente con Permisos/Mapa de Rutas (A4 + cajas + footer).
   * - Nota: NO se elimina `generarPDFIndividual` anterior.
   */
  const generarPDFIndividualFormatoNuevo = async (emp) => {
    if (!emp || !resultadoCalculo) return;

    const jsPDF = await cargarJsPDF();
    const doc = new jsPDF("p", "mm", "a4");
    const FONT = await applyAdamiaFont(doc);
    const marcaAdamia = await loadAdamiaMarca();
    const pageWidth = 210;
    const pageHeight = 297;
    const marginLeft = 20;
    const marginRight = 20;
    const contentWidth = pageWidth - marginLeft - marginRight;
    let y = marginLeft;

    const safe = (value) =>
      String(value || "")
        .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, "")
        .replace(/\s+/g, " ")
        .trim();
    const money = (value) =>
      `$${Number(value || 0).toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    const needSpace = (height) => {
      if (y + height > pageHeight - 65) {
        doc.addPage();
        y = marginLeft;
      }
    };
    const hRule = (yPos, width = contentWidth, lineWidth = 0.2) => {
      doc.setDrawColor(...ADAMIA.hairline);
      doc.setLineWidth(lineWidth);
      doc.line(marginLeft, yPos, marginLeft + width, yPos);
    };
    const sectionTitle = (text) => {
      needSpace(12);
      doc.setFont(FONT, "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...ADAMIA.muted);
      doc.text(String(text || "").toUpperCase(), marginLeft, y + 5, {
        charSpace: 0.5,
      });
      hRule(y + 7);
      y += 12;
    };
    const fieldPair = (label, value, x, yPos, width = contentWidth / 2 - 4) => {
      doc.setFont(FONT, "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(...ADAMIA.muted);
      doc.text(String(label || "").toUpperCase(), x, yPos, { charSpace: 0.5 });
      doc.setFont(FONT, "normal");
      doc.setFontSize(10);
      doc.setTextColor(...ADAMIA.text);
      doc.text(safe(value), x, yPos + 5);
      doc.setDrawColor(...ADAMIA.hairline);
      doc.setLineWidth(0.2);
      doc.line(x, yPos + 7, x + width, yPos + 7);
    };
    const drawWrappedSectionText = ({
      sectionName,
      textValue,
      emptyFallback,
    }) => {
      sectionTitle(sectionName);
      const textInsetLeft = 2;
      const textInsetRight = 8;
      const lineHeight = 6;
      const maxTextWidth = contentWidth - textInsetLeft - textInsetRight;
      const sourceText = String(textValue || emptyFallback)
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/\u00A0/g, " ");
      const safeLines = [];
      const paragraphs = sourceText.split("\n");
      doc.setFont(FONT, "normal");
      doc.setFontSize(10);
      doc.setTextColor(...(textValue ? ADAMIA.text : ADAMIA.muted));
      for (const paragraph of paragraphs) {
        const cleanedParagraph = paragraph.trim();
        if (!cleanedParagraph) {
          safeLines.push("");
          continue;
        }
        const breakableParagraph = cleanedParagraph.replace(
          /(\S{24})(?=\S)/g,
          "$1 ",
        );
        safeLines.push(
          ...doc.splitTextToSize(breakableParagraph, maxTextWidth),
        );
      }
      for (const line of safeLines) {
        needSpace(lineHeight + 2);
        doc.text(String(line || " "), marginLeft + textInsetLeft, y);
        y += lineHeight;
      }
      hRule(y + 1, contentWidth, 0.2);
      y += 10;
    };
    const drawAmountRows = (title, rows) => {
      sectionTitle(title);
      doc.setFont(FONT, "normal");
      doc.setFontSize(10);
      rows.forEach(([label, amount]) => {
        needSpace(8);
        doc.setTextColor(...ADAMIA.text2);
        doc.text(safe(label), marginLeft, y);
        const esMonto = /^monto/i.test(String(label || "").trim());
        doc.setTextColor(...(esMonto ? ADAMIA.blue : ADAMIA.text));
        doc.setFont(FONT, "bold");
        doc.text(safe(amount), pageWidth - marginRight, y, { align: "right" });
        doc.setFont(FONT, "normal");
        doc.setDrawColor(...ADAMIA.hairline);
        doc.setLineWidth(0.2);
        doc.line(marginLeft, y + 2, pageWidth - marginRight, y + 2);
        y += 7;
      });
      y += 4;
    };

    const companyName =
      safe(empresaData?.nombre_empresa || dataUser?.empresa?.nombre_empresa) ||
      "ADAMIA Human Resources";
    const empleado = safe(emp.nombre_completo || "Empleado");
    const total = money(emp.monto_aguinaldo);
    const anioFiscal = safe(resultadoCalculo.año_fiscal || "—");
    const fechaCorte = resultadoCalculo.fecha_corte
      ? dayjs(resultadoCalculo.fecha_corte).format("DD/MM/YYYY")
      : "—";

    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, "PNG", marginLeft, y, 28, 10);
      } catch {}
    }
    doc.setFont(FONT, "bold");
    doc.setFontSize(13);
    doc.setTextColor(...ADAMIA.text);
    doc.text("AGUINALDO", pageWidth - marginRight, y + 7, { align: "right" });
    doc.setFont(FONT, "normal");
    doc.setFontSize(8);
    doc.setTextColor(...ADAMIA.muted);
    doc.text(`Anio fiscal ${anioFiscal}`, pageWidth - marginRight, y + 13, {
      align: "right",
    });

    y += 20;
    gradientLine(doc, marginLeft, pageWidth - marginRight, y, 0.55);
    y += 6;

    const col = (contentWidth - 32) / 3;
    doc.setFont(FONT, "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...ADAMIA.muted);
    doc.text("TIPO", marginLeft, y + 3, { charSpace: 0.5 });
    doc.text("EMPLEADO", marginLeft + col, y + 3, { charSpace: 0.5 });
    doc.text("FECHA CORTE", marginLeft + col * 2, y + 3, { charSpace: 0.5 });
    doc.setFont(FONT, "bold");
    doc.setFontSize(10);
    doc.setTextColor(...ADAMIA.text);
    doc.text(
      emp.es_proporcional ? "PROPORCIONAL" : "COMPLETO",
      marginLeft,
      y + 9,
    );
    doc.text(empleado, marginLeft + col, y + 9, { maxWidth: col - 6 });
    doc.text(fechaCorte, marginLeft + col * 2, y + 9, { maxWidth: col - 6 });

    doc.setFont(FONT, "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...ADAMIA.muted);
    doc.text("TOTAL", pageWidth - marginRight, y + 3, {
      align: "right",
      charSpace: 0.5,
    });
    doc.setFont(FONT, "bold");
    doc.setFontSize(12);
    doc.setTextColor(...ADAMIA.blue);
    doc.text(total, pageWidth - marginRight, y + 10, { align: "right" });

    y += 18;
    hRule(y);
    y += 8;

    sectionTitle("Datos del empleado");
    needSpace(20);
    fieldPair("Nombre completo", empleado, marginLeft, y);
    fieldPair(
      "Puesto",
      emp.puesto || "N/A",
      marginLeft + contentWidth / 2 + 4,
      y,
    );
    y += 16;
    fieldPair("Departamento", emp.departamento || "N/A", marginLeft, y);
    fieldPair(
      "Fecha ingreso",
      emp.fecha_ingreso ? dayjs(emp.fecha_ingreso).format("DD/MM/YYYY") : "—",
      marginLeft + contentWidth / 2 + 4,
      y,
    );
    y += 16;
    fieldPair(
      "Anios trabajados",
      Number(emp.años_trabajados || 0).toFixed(2),
      marginLeft,
      y,
    );
    fieldPair(
      "Dias trabajados",
      Number(emp.dias_trabajados || 0).toFixed(2),
      marginLeft + contentWidth / 2 + 4,
      y,
    );
    y += 18;

    drawAmountRows("Detalle del calculo", [
      ["Salario diario", money(emp.salario_diario)],
      ["Dias aguinaldo (ley)", Number(emp.dias_aguinaldo_ley || 0).toFixed(2)],
      [
        "Dias aguinaldo calculado",
        Number(emp.dias_aguinaldo_calculado || 0).toFixed(2),
      ],
      ["Tipo", emp.es_proporcional ? "Proporcional" : "Completo"],
      ["Monto aguinaldo (bruto)", money(emp.monto_aguinaldo)],
    ]);

    // (27/11/2026) Fórmula del servidor (motor LFT), la misma de la pantalla y de la calculadora pública.
    drawWrappedSectionText({
      sectionName: "Formula",
      textValue: [formulaAguinaldo(emp), emp.explicacion || null, NOTA_BRUTO].filter(Boolean).join("\n"),
      emptyFallback: NOTA_BRUTO,
    });

    drawWrappedSectionText({
      sectionName: "Observaciones",
      textValue: resultadoCalculo.observaciones || "",
      emptyFallback: "—",
    });

    const totalPages = doc.internal.getNumberOfPages();

    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      if (p === totalPages) {
        const yFirmas = pageHeight - 50;
        doc.setDrawColor(...ADAMIA.text2);
        doc.setLineWidth(0.3);
        doc.line(marginLeft + 5, yFirmas, marginLeft + 75, yFirmas);
        doc.setFont(FONT, "normal");
        doc.setFontSize(7);
        doc.setTextColor(...ADAMIA.muted);
        doc.text("FIRMA DEL TRABAJADOR", marginLeft + 40, yFirmas + 5, {
          align: "center",
          charSpace: 0.5,
        });
        doc.setFontSize(7.5);
        doc.setTextColor(...ADAMIA.text2);
        doc.text(empleado.slice(0, 40), marginLeft + 40, yFirmas + 10, {
          align: "center",
        });

        doc.setDrawColor(...ADAMIA.text2);
        doc.setLineWidth(0.3);
        doc.line(
          pageWidth - marginRight - 75,
          yFirmas,
          pageWidth - marginRight - 5,
          yFirmas,
        );
        doc.setFontSize(7);
        doc.setTextColor(...ADAMIA.muted);
        doc.text(
          "REPRESENTANTE DE LA EMPRESA",
          pageWidth - marginRight - 40,
          yFirmas + 5,
          { align: "center", charSpace: 0.5 },
        );
        doc.setFontSize(7.5);
        doc.setTextColor(...ADAMIA.text2);
        doc.text(
          companyName.slice(0, 40),
          pageWidth - marginRight - 40,
          yFirmas + 10,
          {
            align: "center",
          },
        );
      }
    }

    // Pie homologado ADAMIA en cada página (logotipo, fecha, Página X de Y).
    dibujarPieAdamia(doc, {
      font: FONT,
      logo: marcaAdamia,
      documento: "Recibo de aguinaldo",
      detalle: `Año fiscal ${resultadoCalculo.año_fiscal || "—"}`,
      margenMm: marginLeft,
    });

    // Nombre sin datos personales: documento, número de empleado y fecha.
    doc.save(
      nombreArchivoPdf({
        documento: `Aguinaldo ${resultadoCalculo.año_fiscal || ""}`,
        empleado: emp,
      }),
    );
  };

  const generarPDFMasivo = async () => {
    if (!resultadoCalculo) return;

    const jsPDF = await cargarJsPDF();
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "letter",
    });
    const margenIzq = 15;
    const margenDer = 195;
    let y = 10;

    // Header
    doc.setFillColor(55, 73, 94);
    doc.rect(0, 0, 220, 35, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.setFont("helvetica", "bold");
    doc.text("Adamia", margenIzq, 20);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Sistema de Gestión de Capital Humano", margenIzq, 26);
    doc.setFontSize(9);
    doc.text(
      "Fecha: " + new Date().toLocaleDateString("es-MX"),
      margenDer,
      20,
      { align: "right" },
    );

    y = 45;
    doc.setTextColor(55, 73, 94);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("NÓMINA DE AGUINALDOS " + resultadoCalculo.año_fiscal, 105, y, {
      align: "center",
    });

    y += 10;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(
      "Fecha de Corte: " +
        dayjs(resultadoCalculo.fecha_corte).format("DD/MM/YYYY"),
      margenIzq,
      y,
    );
    doc.text(
      "Total Empleados: " + resultadoCalculo.total_empleados,
      margenDer,
      y,
      { align: "right" },
    );

    y += 8;
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1);
    doc.rect(margenIzq, y, margenDer - margenIzq, 10);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("TOTAL GENERAL A PAGAR:", margenIzq + 2, y + 6.5);
    doc.setFontSize(14);
    doc.text(
      "$" +
        parseFloat(resultadoCalculo.total_general).toLocaleString("es-MX", {
          minimumFractionDigits: 2,
        }) +
        " MXN",
      margenDer - 2,
      y + 6.5,
      { align: "right" },
    );

    y += 14;

    // Tabla de empleados (mejorado, sin línea innecesaria)
    y += 12;
    doc.setTextColor(55, 73, 94);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("DETALLE POR EMPLEADO", margenIzq, y);

    y += 8;
    // Encabezado de tabla con fondo azul
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.setFillColor(55, 73, 94);
    doc.rect(margenIzq, y - 4, margenDer - margenIzq, 6, "F");

    // Encabezados de tabla
    doc.text("#", margenIzq + 2, y);
    doc.text("Empleado", margenIzq + 8, y);
    doc.text("Puesto", margenIzq + 50, y);
    doc.text("F. Ingreso", margenIzq + 75, y);
    doc.text("Años", margenIzq + 95, y);
    doc.text("Salario", margenIzq + 105, y);
    doc.text("Días", margenIzq + 125, y);
    doc.text("Tipo", margenIzq + 135, y);
    doc.text("Monto", margenDer - 2, y, { align: "right" });

    y += 4;
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.line(margenIzq, y, margenDer, y);
    y += 3;

    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);

    resultadoCalculo.resultados.forEach((emp, idx) => {
      if (y > 270) {
        // Nueva página si es necesario
        doc.addPage();
        y = 20;
      }

      doc.text((idx + 1).toString(), margenIzq + 2, y);
      doc.text(emp.nombre_completo.substring(0, 25), margenIzq + 8, y);
      doc.text((emp.puesto || "N/A").substring(0, 15), margenIzq + 50, y);
      doc.text(
        dayjs(emp.fecha_ingreso).format("DD/MM/YYYY"),
        margenIzq + 75,
        y,
      );
      doc.text(parseFloat(emp.años_trabajados).toFixed(2), margenIzq + 95, y);
      doc.text(
        "$" +
          parseFloat(emp.salario_diario).toLocaleString("es-MX", {
            minimumFractionDigits: 2,
          }),
        margenIzq + 105,
        y,
      );
      doc.text(
        parseFloat(emp.dias_aguinaldo_calculado).toFixed(2),
        margenIzq + 125,
        y,
      );
      doc.text(emp.es_proporcional ? "Prop." : "Comp.", margenIzq + 135, y);
      doc.setFont("helvetica", "bold");
      doc.text(
        "$" +
          parseFloat(emp.monto_aguinaldo).toLocaleString("es-MX", {
            minimumFractionDigits: 2,
          }),
        margenDer - 2,
        y,
        { align: "right" },
      );
      doc.setFont("helvetica", "normal");

      y += 5;
      // Línea separadora más sutil entre filas
      if (idx < resultadoCalculo.resultados.length - 1) {
        doc.setDrawColor(230, 230, 230);
        doc.setLineWidth(0.3);
        doc.line(margenIzq, y, margenDer, y);
        y += 2;
      }
    });

    const nombreArchivo =
      "Nomina_Aguinaldos_" + resultadoCalculo.año_fiscal + ".pdf";
    doc.save(nombreArchivo);
  };

  /**
   * PDF unificado (formato nuevo) - Nómina masiva (Calculadora).
   * - Relación:
   *   - Botón "📄 Generar PDF Completo" en tab calculadora.
   * - Nota: NO se elimina `generarPDFMasivo` anterior.
   */
  const generarPDFMasivoFormatoNuevo = async () => {
    if (!resultadoCalculo) return;

    const jsPDF = await cargarJsPDF();
    const doc = new jsPDF("p", "mm", "a4");
    const FONT = await applyAdamiaFont(doc);
    const marcaAdamia = await loadAdamiaMarca();
    const pageWidth = 210;
    const pageHeight = 297;
    const marginLeft = 20;
    const marginRight = 20;
    const contentWidth = pageWidth - marginLeft - marginRight;
    let y = marginLeft;
    const safe = (value) =>
      String(value || "")
        .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, "")
        .replace(/\s+/g, " ")
        .trim();
    const money = (value) =>
      `$${Number(value || 0).toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    const hRule = (yPos, width = contentWidth, lineWidth = 0.2) => {
      doc.setDrawColor(...ADAMIA.hairline);
      doc.setLineWidth(lineWidth);
      doc.line(marginLeft, yPos, marginLeft + width, yPos);
    };
    const sectionTitle = (text) => {
      doc.setFont(FONT, "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...ADAMIA.muted);
      doc.text(String(text || "").toUpperCase(), marginLeft, y + 5, {
        charSpace: 0.5,
      });
      hRule(y + 7);
      y += 12;
    };

    const companyName =
      safe(empresaData?.nombre_empresa || dataUser?.empresa?.nombre_empresa) ||
      "ADAMIA Human Resources";
    const totalGeneral = money(resultadoCalculo.total_general);
    const resultados = resultadoCalculo.resultados || [];
    const completos = resultados.filter((x) => !x.es_proporcional).length;
    const proporcionales = resultados.filter((x) => !!x.es_proporcional).length;
    const anioFiscal = safe(resultadoCalculo.año_fiscal || "—");
    const fechaCorte = resultadoCalculo.fecha_corte
      ? dayjs(resultadoCalculo.fecha_corte).format("DD/MM/YYYY")
      : "—";

    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, "PNG", marginLeft, y, 28, 10);
      } catch {}
    }
    doc.setFont(FONT, "bold");
    doc.setFontSize(13);
    doc.setTextColor(...ADAMIA.text);
    doc.text("AGUINALDOS", pageWidth - marginRight, y + 7, { align: "right" });
    doc.setFont(FONT, "normal");
    doc.setFontSize(8);
    doc.setTextColor(...ADAMIA.muted);
    doc.text(`Anio fiscal ${anioFiscal}`, pageWidth - marginRight, y + 13, {
      align: "right",
    });

    y += 20;
    gradientLine(doc, marginLeft, pageWidth - marginRight, y, 0.55);
    y += 6;

    const col = (contentWidth - 32) / 3;
    doc.setFont(FONT, "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...ADAMIA.muted);
    doc.text("EMPLEADOS", marginLeft, y + 3, { charSpace: 0.5 });
    doc.text("FECHA CORTE", marginLeft + col, y + 3, { charSpace: 0.5 });
    doc.text("PROPORCIONALES", marginLeft + col * 2, y + 3, { charSpace: 0.5 });
    doc.setFont(FONT, "bold");
    doc.setFontSize(10);
    doc.setTextColor(...ADAMIA.text);
    doc.text(
      String(resultadoCalculo.total_empleados ?? resultados.length),
      marginLeft,
      y + 9,
    );
    doc.text(fechaCorte, marginLeft + col, y + 9);
    doc.text(String(proporcionales), marginLeft + col * 2, y + 9);

    doc.setFont(FONT, "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...ADAMIA.muted);
    doc.text("TOTAL", pageWidth - marginRight, y + 3, {
      align: "right",
      charSpace: 0.5,
    });
    doc.setFont(FONT, "bold");
    doc.setFontSize(12);
    doc.setTextColor(...ADAMIA.blue);
    doc.text(totalGeneral, pageWidth - marginRight, y + 10, { align: "right" });

    y += 18;
    hRule(y);
    y += 8;

    sectionTitle("Resumen");
    doc.setFont(FONT, "normal");
    doc.setFontSize(10);
    doc.setTextColor(...ADAMIA.text);
    doc.text(`Completos: ${completos}`, marginLeft, y);
    doc.text(`Proporcionales: ${proporcionales}`, marginLeft + 55, y);
    doc.text(
      `Total: ${resultadoCalculo.total_empleados ?? resultados.length}`,
      marginLeft + 110,
      y,
    );
    y += 10;
    hRule(y);
    y += 8;

    sectionTitle("Detalle por empleado");
    const cols = [
      { key: "nombre", title: "Empleado", w: 58 },
      { key: "puesto", title: "Puesto", w: 32 },
      { key: "ingreso", title: "Ingreso", w: 22 },
      { key: "dias", title: "Dias", w: 14 },
      { key: "tipo", title: "Tipo", w: 18 },
      { key: "monto", title: "Monto", w: 26 },
    ];
    const totalW = cols.reduce((a, c) => a + c.w, 0);
    if (totalW !== contentWidth) cols[0].w += contentWidth - totalW;
    const headerH = 8;
    const rowH = 7;
    const drawTableHeader = () => {
      doc.setFont(FONT, "bold");
      doc.setFontSize(7);
      doc.setTextColor(...ADAMIA.text2);
      let x = marginLeft;
      cols.forEach((c) => {
        if (c.key === "monto") {
          doc.text(c.title.toUpperCase(), x + c.w - 2, y + 5.5, {
            align: "right",
            charSpace: 0.5,
          });
        } else {
          doc.text(c.title.toUpperCase(), x + 2, y + 5.5, { charSpace: 0.5 });
        }
        x += c.w;
      });
      doc.setDrawColor(...ADAMIA.blue);
      doc.setLineWidth(0.5);
      doc.line(marginLeft, y + headerH, marginLeft + contentWidth, y + headerH);
      y += headerH;
    };
    const drawRow = (r) => {
      doc.setFont(FONT, "normal");
      doc.setFontSize(8);
      doc.setTextColor(...ADAMIA.text);
      let x = marginLeft;
      const v = {
        nombre: safe(r.nombre_completo || "—").slice(0, 38),
        puesto: safe(r.puesto || "N/A").slice(0, 20),
        ingreso: r.fecha_ingreso
          ? dayjs(r.fecha_ingreso).format("DD/MM/YYYY")
          : "—",
        dias: Number(r.dias_aguinaldo_calculado || 0).toFixed(2),
        tipo: r.es_proporcional ? "Prop." : "Comp.",
        monto: money(r.monto_aguinaldo),
      };
      cols.forEach((c) => {
        if (c.key === "monto") {
          doc.setFont(FONT, "bold");
          doc.setTextColor(...ADAMIA.blue);
          doc.text(v[c.key], x + c.w - 2, y + 5, { align: "right" });
          doc.setFont(FONT, "normal");
          doc.setTextColor(...ADAMIA.text);
        } else {
          doc.text(v[c.key], x + 2, y + 5);
        }
        x += c.w;
      });
      hRule(y + rowH);
      y += rowH;
    };

    drawTableHeader();
    resultados.forEach((r) => {
      if (y + rowH > pageHeight - 65) {
        doc.addPage();
        y = marginLeft;
        drawTableHeader();
      }
      drawRow(r);
    });

    const totalPages = doc.internal.getNumberOfPages();

    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      if (p === totalPages) {
        const yFirmas = pageHeight - 50;
        doc.setDrawColor(...ADAMIA.text2);
        doc.setLineWidth(0.3);
        doc.line(marginLeft + 5, yFirmas, marginLeft + 75, yFirmas);
        doc.setFont(FONT, "normal");
        doc.setFontSize(7);
        doc.setTextColor(...ADAMIA.muted);
        doc.text("RESPONSABLE DE NOMINA", marginLeft + 40, yFirmas + 5, {
          align: "center",
          charSpace: 0.5,
        });

        doc.line(
          pageWidth - marginRight - 75,
          yFirmas,
          pageWidth - marginRight - 5,
          yFirmas,
        );
        doc.text(
          "REPRESENTANTE DE LA EMPRESA",
          pageWidth - marginRight - 40,
          yFirmas + 5,
          { align: "center", charSpace: 0.5 },
        );
        doc.setFontSize(7.5);
        doc.setTextColor(...ADAMIA.text2);
        doc.text(
          companyName.slice(0, 40),
          pageWidth - marginRight - 40,
          yFirmas + 10,
          {
            align: "center",
          },
        );
      }
    }

    // Pie homologado ADAMIA en cada página (logotipo, fecha, Página X de Y).
    dibujarPieAdamia(doc, {
      font: FONT,
      logo: marcaAdamia,
      documento: "Nómina de aguinaldos",
      detalle: `Año fiscal ${resultadoCalculo.año_fiscal || "—"}`,
      margenMm: marginLeft,
    });

    doc.save(
      nombreArchivoPdf({
        documento: `Nomina aguinaldos ${resultadoCalculo.año_fiscal || ""}`,
      }),
    );
  };

  const eliminarCalculo = (row) => {
    setDeleteError("");
    setDeleteRow(row);
  };

  const confirmDelete = async (e) => {
    e?.preventDefault?.(); // la ventana se queda abierta si el servidor no deja eliminar
    if (!deleteRow || eliminando) return;
    setEliminando(true);
    setDeleteError("");
    try {
      await aguinaldosApi.eliminar(deleteRow.id_calculo || deleteRow.id);
      setDeleteRow(null);
      await mutate();
    } catch (error) {
      setDeleteError(error?.response?.data?.error || "No se pudo eliminar. Intenta de nuevo.");
    } finally {
      setEliminando(false);
    }
  };

  const abrirDialogEstado = (calc) => {
    setAvisoLista(null);
    setCalculoParaCambiarEstado(calc);
    setEstadoDialogOpen(true);
  };

  const cambiarEstado = async (nuevoEstado) => {
    if (!calculoParaCambiarEstado) return;

    try {
      const r = await aguinaldosApi.actualizarEstado(
        calculoParaCambiarEstado.id_calculo,
        nuevoEstado,
      );
      await mutate();
      // (19/12/2026) Los ya pagados se quedan pagados: el servidor lo avisa.
      setAvisoLista(r?.aviso ? { tono: "aviso", texto: `Estado actualizado. ${r.aviso}` } : { tono: "exito", texto: "Estado actualizado." });
      setEstadoDialogOpen(false);
      setCalculoParaCambiarEstado(null);
    } catch (error) {
      setAvisoLista({ tono: "error", texto: `No se pudo actualizar el estado: ${error?.response?.data?.error || "intenta de nuevo."}` });
      setEstadoDialogOpen(false);
    }
  };

  // Vista de detalle EN LÍNEA (con el menú visible), no overlay ni modal.
  if (viewRow) {
    return (
      <div className={styles.aguTheme}>
        <AguinaldoViewDialog
          open
          setOpen={(o) => {
            if (!o) setViewRow(null);
          }}
          id={viewRow?.id_calculo || viewRow?.id}
          onEstadoActualizado={() => mutate()}
        />
      </div>
    );
  }

  return (
    <div className={`${styles.aguTheme} space-y-5`} data-vista="lista-aguinaldos" data-estilo="adamia">
      {/* ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina con las pestañas
          Guardados / Calculadora (antes TabsList) y «Nuevo cálculo»; la lista de guardados en TARJETA_TABLA con
          BarraTabla arriba (antes TablePagination abajo) y AccionesFila fija a la derecha. */}
      <EncabezadoPagina
        titulo="Aguinaldos"
        descripcion="Calcula, guarda y consulta los aguinaldos del personal."
        acciones={(
          <>
            <Pestanas
              opciones={[{ id: "tabla", texto: "Guardados" }, { id: "calculadora", texto: "Calculadora" }]}
              valor={tab}
              onElegir={setTab}
              etiqueta="Vistas de aguinaldos"
            />
          </>
        )}
        alta={tab === "tabla" ? (
          <BotonAlta
            corto="Nuevo"
            onClick={() => {
              resetFormulario();
              setTab("calculadora");
            }}
            data-accion="nuevo-calculo"
          >
            Nuevo cálculo
          </BotonAlta>
        ) : null}
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsContent value="tabla" className="mt-0">
          {avisoLista ? (
            avisoLista.tono === "exito" ? (
              <div role="status" data-aviso-lista className="mb-3 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-[13px] text-green-900">{avisoLista.texto}</div>
            ) : (
              <div data-aviso-lista className="mb-3"><AvisoFicha tono={avisoLista.tono}>{avisoLista.texto}</AvisoFicha></div>
            )
          ) : null}
          <section className={TARJETA_TABLA} aria-label="Cálculos de aguinaldo guardados" data-tabla-aguinaldos>
            <BarraTabla
              page={page}
              limit={limit}
              total={headerFilterMeta.active ? headerFilterMeta.total : total}
              onPageChange={setPage}
              onLimitChange={setLimit}
            />
            <ActiveFilterChips
              groups={[
                {
                  category: "ID",
                  values: idSeleccionado,
                  options: idOptions,
                  onChange: setIdSeleccionado,
                },
                {
                  category: "Unidad de negocio",
                  values: empresaSeleccionada,
                  options: empresaOptions,
                  onChange: setEmpresaSeleccionada,
                },
                {
                  category: "Año",
                  values: anioSeleccionado,
                  options: anioOptions,
                  onChange: setAnioSeleccionado,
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
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse" data-tabla-aguinaldos-estandar>
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>
                      <HeaderMultiFilter
                        selected={idSeleccionado}
                        onChange={setIdSeleccionado}
                        options={idOptions}
                        placeholder="ID"
                      />
                    </th>
                    {!mostrarEmpresa && (
                      <th scope="col" className={TH}>
                        <HeaderMultiFilter
                          selected={empresaSeleccionada}
                          onChange={setEmpresaSeleccionada}
                          options={empresaOptions}
                          placeholder="Unidad de negocio"
                        />
                      </th>
                    )}
                    <th scope="col" className={TH}>
                      <HeaderMultiFilter
                        selected={anioSeleccionado}
                        onChange={setAnioSeleccionado}
                        options={anioOptions}
                        placeholder="Año"
                      />
                    </th>
                    <th scope="col" className={TH}>Fecha cálculo</th>
                    <th scope="col" className={TH}>Fecha corte</th>
                    <th scope="col" className={`${TH} text-right`}>Empleados</th>
                    <th scope="col" className={`${TH} text-right`}>Total</th>
                    <th scope="col" className={TH}>
                      <HeaderMultiFilter
                        selected={estadoSeleccionado}
                        onChange={setEstadoSeleccionado}
                        options={estadoOptions}
                        placeholder="Estado"
                      />
                    </th>
                    <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {(displayedRows || []).map((calc) => (
                    <tr
                      key={calc.id_calculo}
                      data-calculo={calc.id_calculo}
                      className={FILA_CLIC}
                      onClick={() => setViewRow(calc)}
                    >
                      <td className={CELDA_NOMBRE}>#{calc.id_calculo}</td>
                      {!mostrarEmpresa && (
                        <td>{calc?.nombre_empresa || <span className={VACIO}>—</span>}</td>
                      )}
                      <td>{calc.año_fiscal}</td>
                      <td>{dayjs(calc.fecha_calculo).format("DD/MM/YYYY")}</td>
                      <td>{dayjs(calc.fecha_corte).format("DD/MM/YYYY")}</td>
                      <td className="text-right">{calc.total_empleados}</td>
                      <td className="text-right font-semibold text-slate-800">
                        $
                        {Number(calc.total_general || 0).toLocaleString(
                          "es-MX",
                          { minimumFractionDigits: 2 },
                        )}
                      </td>
                      <td>
                        <span className={etiqueta(TONO_ESTADO_CALCULO[calc.estado] || "aviso")} data-estado-calculo={calc.estado || "Pendiente"}>
                          {calc.estado || "Pendiente"}
                        </span>
                      </td>
                      <td className={CELDA_ACCIONES}>
                        {/* Ver (detalle), Editar (cambiar estado) y Eliminar: los mismos de siempre. */}
                        <AccionesFila acciones={[
                          { accion: "ver", onClick: () => setViewRow(calc) },
                          { accion: "editar", etiqueta: "Editar", onClick: () => abrirDialogEstado(calc) },
                          { accion: "eliminar", onClick: () => eliminarCalculo(calc) },
                        ]} />
                      </td>
                    </tr>
                  ))}
                  {(!displayedRows || displayedRows.length === 0) && (
                    <tr>
                      <td className={SIN_DATOS} colSpan={9}>
                        No hay cálculos de aguinaldos guardados
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </TabsContent>

        <TabsContent value="calculadora" className="mt-0">
          {/* PROPUESTA DE HOMOLOGACIÓN (01/12/2026; docs/estandar-editar.md y docs/estandar-fichas.md). Antes: tarjetas
              (Card) con títulos grandes, campos de 38 px con etiquetas de 11 px, tres tarjetas de cifras y un total de
              32 px, y dos tablas con estilos propios. Ahora: hoja blanca de orilla a orilla con secciones planas
              (SeccionFicha, título 15 px), etiquetas y valores de 13 px, campos de 36 px, avisos en Nota/AvisoFicha,
              cifras en FranjaDatos (el total general destacado una vez), tablas con TH/FILA/etiqueta() y la barra de
              acciones pegada abajo con BotonTexto (Calcular · Descargar PDF · Guardar). Mismos datos, mismos cálculos y
              las mismas funciones (calcularAguinaldos, guardarCalculo, PDF individual y masivo). */}
          <div className="-mx-5 space-y-5 bg-white px-4 pt-5 text-[13px] text-slate-700 lg:px-10" data-calculadora-aguinaldo>
          {/* Loader */}
          {loading && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
              <div className="bg-white rounded-xl p-6 text-center">
                <div className="animate-spin h-8 w-8 rounded-full border-2 border-slate-300 border-t-[var(--agu-primary)] mx-auto mb-3" />
                <div
                  className="font-semibold text-sm"
                  style={{ color: "var(--agu-primary)" }}
                >
                  Procesando...
                </div>
              </div>
            </div>
          )}

          {/* Mensaje de éxito / aviso / error (mismo texto de siempre) */}
          {!!alertMsg && (
            alertMsg.includes("✅") ? (
              <div role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-[13px] text-green-900">
                {alertMsg}
              </div>
            ) : (
              <AvisoFicha tono={alertMsg.includes("⚠️") ? "aviso" : "error"}>{alertMsg}</AvisoFicha>
            )
          )}

          {/* Configuración */}
          <SeccionFicha primera titulo="Configuración del Cálculo">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <span className={ETIQUETA_AGU}>
                    Unidad de negocio
                  </span>

                  <div className="[&_button]:h-9 [&_button]:w-full [&_button]:rounded-xl [&_button]:border-slate-200 [&_button]:text-[13px] [&_button]:font-normal">
                    <Combobox
                      options={unidadOptions}
                      value={unidadCalculo}
                      onChange={(value) => {
                        setUnidadCalculo(value);
                        setFechaCorte(corteAguinaldoPorOmision(dayjs().format("YYYY-MM-DD")));
                        setAñoFiscalCalculo(dayjs().year().toString());
                        setObservaciones("");
                      }}
                      placeholder="Selecciona unidad para cálculo"
                    />
                  </div>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <label htmlFor="agu-fecha-corte" className={ETIQUETA_AGU}>
                    Fecha de corte <span className="text-red-600">*</span>
                  </label>
                  <Input
                    id="agu-fecha-corte"
                    type="date"
                    className={CLASE_CONTROL}
                    value={fechaCorte}
                    onChange={async (e) => {
                      const nuevaFecha = e.target.value;
                      setFechaCorte(nuevaFecha);
                      // Actualizar inmediatamente el año fiscal basado en la nueva fecha
                      if (nuevaFecha) {
                        const añoNuevaFecha = dayjs(nuevaFecha).year();
                        setAñoFiscalCalculo(añoNuevaFecha.toString());

                        // Cargar automáticamente los días no trabajados después de actualizar la fecha y año fiscal
                        // Esperar un momento para que el estado se actualice
                        setTimeout(() => {
                          if (empleadosSeleccionados.length > 0) {
                            cargarDiasNoTrabajadosAutomaticamente();
                          }
                        }, 100);
                      }
                    }}
                  />
                  <small data-chico className={AYUDA_AGU}>
                    Para el aguinaldo anual deja el 31 de diciembre. Con una
                    fecha anterior se paga proporcional a los días trabajados
                    hasta esa fecha (art. 87). El año fiscal se actualiza solo.
                  </small>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <label htmlFor="agu-anio-fiscal" className={ETIQUETA_AGU}>
                    Año fiscal <span className="text-red-600">*</span>
                  </label>
                  <Input
                    id="agu-anio-fiscal"
                    type="number"
                    min="2020"
                    max="2030"
                    value={añoFiscalCalculo}
                    onChange={(e) => setAñoFiscalCalculo(e.target.value)}
                    placeholder="2025"
                    readOnly
                    className={`${CLASE_CONTROL} cursor-not-allowed bg-slate-50 text-slate-600 tabular-nums`}
                  />
                  <small data-chico className={AYUDA_AGU}>
                    Año fiscal del aguinaldo (se actualiza automáticamente según
                    la fecha de corte)
                  </small>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <label htmlFor="agu-observaciones" className={ETIQUETA_AGU}>
                    Observaciones
                  </label>
                  <Input
                    id="agu-observaciones"
                    className={CLASE_CONTROL}
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Ej: Aguinaldo 2025 - Pago anticipado diciembre"
                  />
                </div>
              </div>

              <Nota>
                <strong>INFORMACIÓN LEGAL:</strong> Según el Artículo 87 de la
                LFT, el aguinaldo mínimo es de 15 días de salario por año
                trabajado. Si el empleado laboró menos de un año, se calcula
                proporcional.
              </Nota>
              <AvisoFicha>
                <strong className="font-semibold">Días no trabajados.</strong>{" "}
                Los días no trabajados se consultan{" "}
                <strong>automáticamente</strong> desde la tabla{" "}
                <code>asistencias</code> (donde <code>asistencia = 0</code> o{" "}
                <code>NULL</code>) en el rango del año fiscal hasta la fecha
                de corte seleccionada. Estos días{" "}
                <strong>reducen el cálculo proporcional</strong> de aguinaldo.
                <br />
                <strong>Fórmula:</strong> Días trabajados netos = Días
                trabajados brutos - Días no trabajados
                <br />
                <strong>Nota:</strong> Los valores se actualizan
                automáticamente al cambiar la fecha de corte, el año fiscal o
                al seleccionar empleados.
              </AvisoFicha>
            </div>
          </SeccionFicha>

          {/* Selección de empleados */}
          {empleadosCargados.length > 0 && (
            <SeccionFicha titulo="Selección de empleados">
              <div className="space-y-3">
                {/* Buscador de empleados + seleccionar todos (fila de filtros del estándar) */}
                <div className={FILA_FILTROS}>
                  <label className={BUSCADOR}>
                    <span className="sr-only">Buscar empleado</span>
                    <Search aria-hidden="true" className={BUSCADOR_ICONO} />
                    <Input
                      className={`${CLASE_CONTROL} pl-9`}
                      placeholder="Buscar por nombre, puesto o departamento..."
                      value={busquedaEmpleados}
                      onChange={(e) => setBusquedaEmpleados(e.target.value)}
                    />
                  </label>
                  {busquedaEmpleados && (
                    <span className="text-[13px] text-slate-500">
                      Mostrando {empleadosFiltrados.length} de{" "}
                      {empleadosCargados.length} empleados
                    </span>
                  )}
                  <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={selectAll}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 accent-[#2563eb]"
                    />
                    Seleccionar / Deseleccionar Todos
                  </label>
                  <span className="ml-auto text-[13px] font-semibold text-[#2563eb]">
                    {empleadosSeleccionados.length} empleados seleccionados
                  </span>
                </div>

                <div className={`${CAJA_TABLA}`}>
                  <div className={`${DESPLAZA_TABLA} max-h-96 overflow-y-auto`}>
                    <table className="w-full border-collapse" data-tabla-seleccion-aguinaldo>
                      <thead>
                        <tr className={FILA_ENCABEZADO}>
                          <th className={`${TH} w-12`}>
                            <input
                              type="checkbox"
                              checked={selectAll}
                              onChange={toggleSelectAll}
                              aria-label="Seleccionar todos"
                              className="h-4 w-4 accent-[#2563eb]"
                            />
                          </th>
                          <th className={TH}>Empleado</th>
                          <th className={TH}>Puesto</th>
                          <th className={TH}>F. ingreso</th>
                          <th className={`${TH} text-right`}>Salario diario</th>
                          <th className={`${TH} text-right`}>Días aguinaldo</th>
                          <th className={`${TH} text-right`}>
                            Días NO Trabajados
                            <small className="block text-[11.5px] font-normal text-red-600">
                              (Reducen proporcionales)
                            </small>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {empleadosFiltrados.map((emp) => {
                          const seleccionado = empleadosSeleccionados.find(
                            (e) => e.id === emp.id,
                          );
                          const empData = seleccionado || emp;
                          return (
                            <tr key={emp.id} className={`${FILA} [&>td]:!py-1.5`}>
                              <td>
                                <input
                                  type="checkbox"
                                  checked={!!seleccionado}
                                  onChange={() => toggleEmpleado(emp)}
                                  aria-label={`Seleccionar a ${emp.nombre_completo}`}
                                  className="h-4 w-4 accent-[#2563eb]"
                                />
                              </td>
                              <td className="font-semibold text-slate-800">
                                {emp.nombre_completo}
                              </td>
                              <td>
                                {emp.puesto || "Sin puesto"}
                              </td>
                              <td>
                                {dayjs(emp.fecha_ingreso).format("DD/MM/YYYY")}
                              </td>
                              <td className="text-right">
                                <Input
                                  type="number"
                                  step="0.01"
                                  className={CONTROL_CELDA}
                                  value={
                                    empData.salario_diario ||
                                    emp.salario_diario ||
                                    0
                                  }
                                  onChange={(e) => {
                                    if (seleccionado) {
                                      actualizarSalario(emp.id, e.target.value);
                                    } else {
                                      toggleEmpleado({
                                        ...emp,
                                        salario_diario:
                                          parseFloat(e.target.value) || 0,
                                      });
                                    }
                                  }}
                                />
                              </td>
                              <td className="text-right">
                                <Input
                                  type="number"
                                  step="1"
                                  min="15"
                                  className={`${CONTROL_CELDA} w-20`}
                                  value={
                                    empData.dias_aguinaldo ||
                                    emp.aguinaldo_dias ||
                                    15
                                  }
                                  onChange={(e) => {
                                    if (seleccionado) {
                                      actualizarDiasAguinaldo(
                                        emp.id,
                                        e.target.value,
                                      );
                                    } else {
                                      toggleEmpleado({
                                        ...emp,
                                        dias_aguinaldo:
                                          parseFloat(e.target.value) || 15,
                                      });
                                    }
                                  }}
                                />
                              </td>
                              <td className="text-right">
                                <Input
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  className={`${CONTROL_CELDA} w-20`}
                                  value={empData.dias_no_trabajados || 0}
                                  onChange={(e) => {
                                    if (seleccionado) {
                                      actualizarDiasNoTrabajados(
                                        emp.id,
                                        e.target.value,
                                      );
                                    } else {
                                      toggleEmpleado({
                                        ...emp,
                                        dias_no_trabajados:
                                          parseFloat(e.target.value) || 0,
                                      });
                                    }
                                  }}
                                  title="Días donde asistencia = 0 o NULL en el rango del año fiscal. Estos días reducen el cálculo proporcional de aguinaldo."
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </SeccionFicha>
          )}

          {/* Resultados */}
          {resultadoCalculo && (
            <SeccionFicha titulo="Resultados del cálculo">
              <div className="space-y-4">
                {/* Cifras (antes tres tarjetas y una barra de total de 32 px): una franja compacta; el total, destacado. */}
                <FranjaDatos
                  data-cifras-aguinaldo
                  datos={[
                    { etiqueta: "Total Empleados", valor: resultadoCalculo.total_empleados, destacado: true },
                    {
                      etiqueta: "Aguinaldos Completos",
                      valor: resultadoCalculo.resultados.filter((r) => !r.es_proporcional).length,
                      destacado: true,
                    },
                    {
                      etiqueta: "Aguinaldos Proporcionales",
                      valor: resultadoCalculo.resultados.filter((r) => r.es_proporcional).length,
                      destacado: true,
                    },
                    {
                      etiqueta: "Total general a pagar",
                      valor: (
                        <span className="text-[24px] font-bold leading-tight tracking-tight text-slate-900" data-total-aguinaldo>
                          $
                          {parseFloat(resultadoCalculo.total_general).toLocaleString(
                            "es-MX",
                            { minimumFractionDigits: 2 },
                          )}{" "}
                          <span className="text-[13px] font-semibold text-slate-500">MXN</span>
                        </span>
                      ),
                      destacado: true,
                    },
                  ]}
                />

                {/* Tabla de resultados */}
                <div className={`${CAJA_TABLA}`}>
                  <div className={DESPLAZA_TABLA}>
                    <table className="w-full border-collapse" data-tabla-resultados-aguinaldo>
                      <thead>
                        <tr className={FILA_ENCABEZADO}>
                          <th className={TH_NOMBRE}>Empleado</th>
                          <th className={TH}>Puesto</th>
                          <th className={TH}>F. Ingreso</th>
                          <th className={`${TH} text-right`}>Años</th>
                          <th className={`${TH} text-right`}>Faltas</th>
                          <th className={`${TH} text-right`}>Salario</th>
                          <th className={`${TH} text-right`}>Días Aguin.</th>
                          <th className={TH}>Tipo</th>
                          <th className={`${TH} text-right`}>Monto</th>
                          <th className={TH}>Estado</th>
                          <th className={TH_ACCIONES}>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {resultadoCalculo.resultados.map((emp, idx) => {
                          const estadoActual =
                            estadosIndividuales[emp.id_empleado] || "Pendiente";
                          return (
                            <tr key={idx} className={FILA}>
                              <td className={CELDA_NOMBRE}>
                                {emp.nombre_completo}
                                {/* (19/12/2026) Ya tiene aguinaldo vigente de ese año: al guardar se bloquea. */}
                                {emp.aviso_duplicado ? (
                                  <span data-aviso-duplicado className="mt-1 block max-w-[260px] whitespace-normal text-[12px] font-normal text-amber-800">
                                    {emp.aviso_duplicado}
                                  </span>
                                ) : null}
                              </td>
                              <td>
                                {emp.puesto || "Sin puesto"}
                              </td>
                              <td>
                                {dayjs(emp.fecha_ingreso).format("DD/MM/YYYY")}
                              </td>
                              <td className="text-right">
                                {parseFloat(emp.años_trabajados).toFixed(2)} años
                              </td>
                              <td className="text-right">
                                {parseFloat(emp.dias_no_trabajados) > 0 ? (
                                  <span className={etiqueta("aviso")}>
                                    {parseFloat(emp.dias_no_trabajados).toFixed(
                                      1,
                                    )}
                                  </span>
                                ) : (
                                  <span className={etiqueta("exito")}>
                                    0
                                  </span>
                                )}
                              </td>
                              <td className="text-right">
                                $
                                {parseFloat(emp.salario_diario).toLocaleString(
                                  "es-MX",
                                  { minimumFractionDigits: 2 },
                                )}
                              </td>
                              <td className="text-right">
                                {parseFloat(emp.dias_aguinaldo_calculado).toFixed(
                                  2,
                                )}{" "}
                                días
                              </td>
                              <td>
                                {emp.es_proporcional ? (
                                  <span className={etiqueta("aviso")}>
                                    Proporcional
                                  </span>
                                ) : (
                                  <span className={etiqueta("exito")}>
                                    Completo
                                  </span>
                                )}
                              </td>
                              <td className="!whitespace-normal text-right font-semibold text-slate-800">
                                <span className="whitespace-nowrap">
                                  $
                                  {parseFloat(emp.monto_aguinaldo).toLocaleString(
                                    "es-MX",
                                    { minimumFractionDigits: 2 },
                                  )}
                                </span>
                                <span
                                  className="block min-w-[220px] text-[12px] font-normal text-slate-500"
                                  data-formula
                                >
                                  {formulaAguinaldo(emp)}
                                </span>
                              </td>
                              <td>
                                <Select
                                  value={estadoActual}
                                  onValueChange={(nuevoEstado) => {
                                    setEstadosIndividuales((prev) => ({
                                      ...prev,
                                      [emp.id_empleado]: nuevoEstado,
                                    }));
                                  }}
                                >
                                  <SelectTrigger className="h-8 w-28 rounded-lg border-slate-200 text-[13px]">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Pendiente">
                                      Pendiente
                                    </SelectItem>
                                    <SelectItem value="Pagado">Pagado</SelectItem>
                                    <SelectItem value="Cancelado">
                                      Cancelado
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </td>
                              <td className={CELDA_ACCIONES}>
                                <AccionesFila acciones={[
                                  {
                                    accion: "descargar",
                                    etiqueta: "PDF del recibo",
                                    onClick: () => generarPDFIndividualFormatoNuevo(emp),
                                  },
                                ]} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
                <p className="m-0 text-[12.5px] text-slate-500">{NOTA_BRUTO}</p>
                {Array.isArray(resultadoCalculo.errores) &&
                  resultadoCalculo.errores.length > 0 && (
                    <div role="alert">
                      <AvisoFicha>
                        No se calcularon {resultadoCalculo.errores.length}{" "}
                        empleado(s): {resultadoCalculo.errores[0].error}
                      </AvisoFicha>
                    </div>
                  )}
              </div>
            </SeccionFicha>
          )}

          {/* Barra de acciones pegada abajo (como BarraAccionesFormulario): Calcular, y con resultados Descargar PDF y
              Guardar. Mismas funciones y mismas condiciones para habilitarse que los botones de antes. */}
          {(empleadosCargados.length > 0 || resultadoCalculo) && (
            <div
              role="toolbar"
              aria-label="Acciones del cálculo"
              data-barra-formulario
              className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white px-4 py-3 lg:-mx-10 lg:flex-nowrap lg:px-10"
            >
              <div data-chico data-aviso-barra className="w-full min-w-0 text-[12.5px] text-slate-500 lg:mr-auto lg:w-auto">
                {empleadosSeleccionados.length === 1
                  ? "1 empleado para calcular"
                  : `${empleadosSeleccionados.length} empleados para calcular`}
              </div>
              <div className="flex w-full flex-wrap items-center justify-end gap-2 lg:w-auto lg:flex-nowrap">
                {resultadoCalculo && (
                  <BotonTexto
                    variante="secundario"
                    Icono={Download}
                    onClick={generarPDFMasivoFormatoNuevo}
                    disabled={!guardable}
                    data-accion="pdf-masivo"
                  >
                    Descargar PDF
                  </BotonTexto>
                )}
                {empleadosCargados.length > 0 && (
                  <BotonTexto
                    variante={resultadoCalculo ? "secundario" : "primario"}
                    Icono={Calculator}
                    onClick={calcularAguinaldos}
                    disabled={empleadosSeleccionados.length === 0}
                    data-accion="calcular"
                  >
                    Calcular
                  </BotonTexto>
                )}
                {resultadoCalculo && (
                  <BotonTexto
                    variante="primario"
                    Icono={Save}
                    onClick={guardarCalculo}
                    disabled={!guardable}
                    data-accion="guardar"
                  >
                    Guardar
                  </BotonTexto>
                )}
              </div>
            </div>
          )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Confirmación de eliminación */}
      <AlertDialog
        open={!!deleteRow}
        onOpenChange={(open) => !open && setDeleteRow(null)}
      >
        <AlertDialogContent className="sm:max-w-[425px] p-0">
          <AlertDialogHeader className="bg-red-600 text-white p-6 rounded-t-lg">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-6 w-6" />
              <AlertDialogTitle className="text-white">
                ¿Eliminar cálculo?
              </AlertDialogTitle>
            </div>
          </AlertDialogHeader>
          <div className="p-6 space-y-4">
            <div className="bg-red-50 border-l-4 border-red-500 text-red-800 p-4 rounded-md">
              <AlertDialogDescription className="text-sm">
                {deleteRow
                  ? `Esta acción no se puede deshacer. Se eliminará el cálculo #${
                      deleteRow?.id_calculo || ""
                    }. Si ya tiene aguinaldos pagados, no se puede eliminar.`
                  : ""}
              </AlertDialogDescription>
            </div>
            {deleteError ? (
              <p role="alert" data-error-eliminar className="m-0 rounded-md border border-red-200 bg-white px-3 py-2 text-sm text-red-800">
                {deleteError}
              </p>
            ) : null}
          </div>
          <AlertDialogFooter className="bg-gray-50 p-4 flex justify-end gap-2 rounded-b-lg">
            <AlertDialogCancel className="border-gray-300">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={eliminando}
              className="bg-red-600 hover:bg-red-700 text-white shadow-sm"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog para cambiar estado */}
      <CambiarEstadoDialog
        open={estadoDialogOpen}
        setOpen={setEstadoDialogOpen}
        estadoActual={calculoParaCambiarEstado?.estado || "Pendiente"}
        onConfirm={cambiarEstado}
      />

      {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
      <AccesosRapidos />
    </div>
  );
}
