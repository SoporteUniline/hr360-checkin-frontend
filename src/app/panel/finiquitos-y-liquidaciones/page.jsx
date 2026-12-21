"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "@/context/AuthContext";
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
import useFiniquitosData from "@/hooks/useFiniquitosData";
import useEmpleadosActivosFiniquito from "@/hooks/useEmpleadosActivosFiniquito";
import { finiquitosApi } from "@/lib/finiquitosApi";
import styles from "./finiquitos-theme.module.css";
import { AlertTriangle } from "lucide-react";
import FiniquitoViewDialog from "./FiniquitoViewDialog";
import FiniquitoPreparation from "./FiniquitoPreparation";
import dayjs from "dayjs";
import AccesosRapidos from "@/components/AccesosRapidos";
import HeaderMultiFilter from "@/components/tabla/HeaderMultiFilter";
import ActiveFilterChips from "@/components/tabla/ActiveFilterChips";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import { EncabezadoPagina } from "@/components/formulario";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila, BotonAlta } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES,
  TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { useSearchParams } from "next/navigation";
import { inicioPeriodoAguinaldo, incluye20Dias } from "@/lib/calculos/calculosLft.mjs";
import { compararNombres, ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";

// Página de Panel para "Finiquitos y liquidaciones"
// - Relación:
//   - Navegación: `src/components/Sidebar/nav-main.jsx`
//   - API cliente: `src/lib/finiquitosApi.js`
//   - Hook datos: `src/hooks/useFiniquitosData.js`
export default function PageFiniquitosLiquidaciones() {
  const { dataUser } = useAuth();
  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();

  const empresaFiltro = "all";
  const [unidadCalculo, setUnidadCalculo] = useState("");

  const mostrarEmpresa = empresaFiltro !== "all";

  // Para la tabla
  const idEmpresaFiltro =
    empresaFiltro === "all" ? null : Number(empresaFiltro);

  // Para el cálculo
  const idEmpresaCalculo = unidadCalculo
    ? Number(unidadById?.[String(unidadCalculo)]?.id_empresa)
    : null;

  // Estado tabs
  const [tab, setTab] = useState("tabla");
  const [loading, setLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState("");
  const [alertError, setAlertError] = useState(false);
  const [employeeLoading, setEmployeeLoading] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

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
  const [empleadoSeleccionado, setEmpleadoSeleccionado] = useState([]);
  const [tipoSeleccionado, setTipoSeleccionado] = useState([]);
  const [estadoSeleccionado, setEstadoSeleccionado] = useState([]);

  // Datos listados
  const { data, isLoading, mutate } = useFiniquitosData({
    idEmpresa: idEmpresaFiltro,
    page,
    limit,
    search: "",
    estatus: "",
    tipo: "",
  });

  const finiquitos = useMemo(() => data?.data || [], [data?.data]);
  const total = data?.total || 0;

  const sourceRows = useMemo(
    () =>
      Array.isArray(filterOptionsRows) && filterOptionsRows.length > 0
        ? filterOptionsRows
        : finiquitos,
    [filterOptionsRows, finiquitos]
  );
  const uniqueOptions = (values) =>
    [...new Set(values.filter(Boolean))].sort(compararNombres); // A→Z (español, sin acentos ni mayúsculas)
  const idOptions = useMemo(
    () => uniqueOptions(sourceRows.map((f) => String(f.id_finiquito || ""))),
    [sourceRows]
  );
  const empresaOptions = useMemo(
    () =>
      uniqueOptions(
        sourceRows.map(
          (f) => f.unidad_negocio || f.nombre_sucursal || f.nombre_empresa
        )
      ),
    [sourceRows]
  );
  const empleadoOptions = useMemo(
    () => uniqueOptions(sourceRows.map((f) => f.nombre_completo)),
    [sourceRows]
  );
  const tipoOptions = useMemo(
    () =>
      uniqueOptions(
        sourceRows.map((f) => (f.es_liquidacion ? "Liquidación" : "Finiquito"))
      ),
    [sourceRows]
  );
  const estadoOptions = useMemo(
    () => uniqueOptions(sourceRows.map((f) => f.estado || "Pendiente")),
    [sourceRows]
  );
  const filteredRowsAll = useMemo(
    () =>
      sourceRows.filter((f) => {
        const idValue = String(f.id_finiquito || "");
        const empresaValue =
          f.unidad_negocio || f.nombre_sucursal || f.nombre_empresa;
        const empleadoValue = f.nombre_completo;
        const tipoValue = f.es_liquidacion ? "Liquidación" : "Finiquito";
        const estadoValue = f.estado || "Pendiente";
        const passId =
          idSeleccionado.length === 0 || idSeleccionado.includes(idValue);
        const passEmpresa =
          empresaSeleccionada.length === 0 ||
          empresaSeleccionada.includes(empresaValue);
        const passEmpleado =
          empleadoSeleccionado.length === 0 ||
          empleadoSeleccionado.includes(empleadoValue);
        const passTipo =
          tipoSeleccionado.length === 0 || tipoSeleccionado.includes(tipoValue);
        const passEstado =
          estadoSeleccionado.length === 0 ||
          estadoSeleccionado.includes(estadoValue);
        return passId && passEmpresa && passEmpleado && passTipo && passEstado;
      }),
    [
      sourceRows,
      idSeleccionado,
      empresaSeleccionada,
      empleadoSeleccionado,
      tipoSeleccionado,
      estadoSeleccionado,
    ]
  );
  const hasActiveHeaderFilters =
    idSeleccionado.length > 0 ||
    empresaSeleccionada.length > 0 ||
    empleadoSeleccionado.length > 0 ||
    tipoSeleccionado.length > 0 ||
    estadoSeleccionado.length > 0;
  const displayedRows = useMemo(() => {
    if (!hasActiveHeaderFilters) return finiquitos;
    const offset = (page - 1) * limit;
    return filteredRowsAll.slice(offset, offset + limit);
  }, [hasActiveHeaderFilters, finiquitos, page, limit, filteredRowsAll]);
  const clearAllHeaderFilters = () => {
    setIdSeleccionado([]);
    setEmpresaSeleccionada([]);
    setEmpleadoSeleccionado([]);
    setTipoSeleccionado([]);
    setEstadoSeleccionado([]);
  };

  useEffect(() => {
    let isCancelled = false;
    const loadFilterOptionsRows = async () => {
      try {
        const pageSize = 500;
        const firstResp = await finiquitosApi.listar({
          empresa: idEmpresaFiltro ?? "all",
          page: 1,
          limit: pageSize,
          search: "",
          estatus: "",
          tipo: "",
        });
        let allRows = Array.isArray(firstResp?.data) ? firstResp.data : [];
        const totalRows = Number(firstResp?.total || allRows.length);
        const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
        for (let currentPage = 2; currentPage <= totalPages; currentPage += 1) {
          const pageResp = await finiquitosApi.listar({
            empresa: idEmpresaFiltro ?? "all",
            page: currentPage,
            limit: pageSize,
            search: "",
            estatus: "",
            tipo: "",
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
  }, [idEmpresaFiltro, refreshVersion]);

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

  const searchParams = useSearchParams();

  const empleadoBajaId = searchParams.get("empleado");
  const empresaBajaId = searchParams.get("empresa");
  const origen = searchParams.get("origen");
  const motivoBajaParam = searchParams.get("motivo");

  // ---------------- Calculadora ----------------
  const [idEmpleado, setIdEmpleado] = useState("");
  const [fechaBaja, setFechaBaja] = useState(dayjs().format("YYYY-MM-DD"));
  const [tipoTerminacion, setTipoTerminacion] = useState("Renuncia Voluntaria");
  // (27/11/2026) Finiquito o liquidación ya no se elige a mano: sale del tipo de terminación (motor LFT del servidor).
  const tipoCalculo = incluye20Dias(tipoTerminacion) ? "liquidacion" : "finiquito";
  const [salarioDiario, setSalarioDiario] = useState("");
  const [diasSalarioPendiente, setDiasSalarioPendiente] = useState("0");
  const [diasNoTrabajados, setDiasNoTrabajados] = useState("0");
  const [empSearch, setEmpSearch] = useState("");
  const [openEmpSug, setOpenEmpSug] = useState(false);

  const [diasVacAnteriores, setDiasVacAnteriores] = useState("0");
  const [diasVacLeyActual, setDiasVacLeyActual] = useState("12");
  const [diasVacYaGozadas, setDiasVacYaGozadas] = useState("0");
  const [primaVacacional, setPrimaVacacional] = useState("25");
  const [diasAguinaldo, setDiasAguinaldo] = useState("15");
  const [zonaSalarioMinimo, setZonaSalarioMinimo] = useState("general");
  const [incluir20Dias, setIncluir20Dias] = useState(true);
  const [gratificacion, setGratificacion] = useState("0");
  // (19/12/2026) Casilla «Descontar del finiquito» del préstamo vigente (marcada por omisión).
  const [descontarPrestamo, setDescontarPrestamo] = useState(true);

  const [motivoBaja, setMotivoBaja] = useState("");

  const [empleadoInfo, setEmpleadoInfo] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [guardable, setGuardable] = useState(false);
  const [editingFiniquitoId, setEditingFiniquitoId] = useState(null);
  // (19/12/2026, regla de trazabilidad) Al editar uno ya PAGADO se pide motivo y confirmación (queda en su historial).
  const [editingPagado, setEditingPagado] = useState(false);
  const [motivoCorreccion, setMotivoCorreccion] = useState("");
  const [confirmarCorreccion, setConfirmarCorreccion] = useState(false);
  const [deleteRow, setDeleteRow] = useState(null);
  const [viewRow, setViewRow] = useState(null);

  // Sugerencias de empleados como contratos
  const empleadosSugResp = useEmpleadosActivosFiniquito({
    empresa: idEmpresaCalculo,
    q: empSearch,
    limit: 8,
  });

  const sugerencias = useMemo(
    () => ordenarEmpleados(empleadosSugResp?.data || [], (e) => e.nombre_completo), // A→Z
    [empleadosSugResp?.data]
  );

  const precargaBajaProcesadaRef = useRef(false);

  const resetFormulario = () => {
    setIdEmpleado("");
    setFechaBaja(dayjs().format("YYYY-MM-DD"));
    setTipoTerminacion("Renuncia Voluntaria");
    setSalarioDiario("");
    setDiasSalarioPendiente("0");
    setDiasNoTrabajados("0");
    setDiasVacAnteriores("0");
    setDiasVacLeyActual("12");
    setDiasVacYaGozadas("0");
    setPrimaVacacional("25");
    setDiasAguinaldo("15");
    setZonaSalarioMinimo("general");
    setIncluir20Dias(true);
    setGratificacion("0");
    setDescontarPrestamo(true);
    setMotivoBaja("");

    setResultado(null);
    setGuardable(false);
    setEditingFiniquitoId(null);
    setEditingPagado(false);
    setEmpSearch("");
    setEmpleadoInfo(null);
    setOpenEmpSug(false);
  };

  // Salario del empleado (contrato activo o ficha de nómina, calculado en el servidor) y prestaciones a la fecha de baja.
  const cargarEmpleadoEnFormulario = useCallback(
    async (emp, fecha = fechaBaja) => {
      setEmpleadoInfo(emp);
      setSalarioDiario(Number(emp.salario_diario || 0).toFixed(2));
      if (emp.aguinaldo_dias) setDiasAguinaldo(String(emp.aguinaldo_dias));
      if (emp.prima_vacacional_porcentaje)
        setPrimaVacacional(String(emp.prima_vacacional_porcentaje));
      try {
        // Faltas del periodo del aguinaldo (del 1 de enero o del ingreso a la baja), para descontar si RH lo decide.
        try {
          const datosDiasNoTrab = await finiquitosApi.obtenerDiasNoTrabajados({
            idEmpleado: emp.id_empleado,
            fechaIngreso: inicioPeriodoAguinaldo(emp.fecha_ingreso, fecha),
            fechaBaja: fecha,
          });
          setDiasNoTrabajados(String(datosDiasNoTrab?.dias_no_trabajados ?? 0));
        } catch (e) {
          console.error("Error al obtener días no trabajados:", e);
          setDiasNoTrabajados("0");
        }
        // Saldo real de vacaciones (cargados − tomados) y días de ley del año de servicio en curso.
        const datosVac = await finiquitosApi.obtenerVacacionesDatos({
          idEmpleado: emp.id_empleado,
          empresa: emp.id_empresa,
          fechaBaja: fecha,
        });
        setDiasVacAnteriores(String(datosVac?.diasPendientes ?? 0));
        setDiasVacYaGozadas(String(datosVac?.diasGozadosAdelantados ?? 0));
        setDiasVacLeyActual(String(datosVac?.diasLeyAñoActual ?? 12));
        if (datosVac?.primaVacacional)
          setPrimaVacacional(String(datosVac.primaVacacional));
        if (datosVac?.diasAguinaldo)
          setDiasAguinaldo(String(datosVac.diasAguinaldo));
      } catch (e) {
        console.error("Error al cargar datos del empleado:", e);
        setDiasVacAnteriores("0");
        setDiasVacLeyActual("12");
        setDiasNoTrabajados("0");
      }
    },
    [fechaBaja]
  );

  // Al cambiar la fecha de baja cambian el año de servicio en curso, el periodo del aguinaldo y el saldo: se vuelven a
  // precargar (salvo al editar un finiquito guardado, que conserva sus datos).
  const fechaBajaPrevia = useRef(fechaBaja);
  useEffect(() => {
    if (fechaBajaPrevia.current === fechaBaja) return;
    fechaBajaPrevia.current = fechaBaja;
    if (!empleadoInfo?.id_empleado || editingFiniquitoId) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaBaja || "")) return;
    cargarEmpleadoEnFormulario(empleadoInfo, fechaBaja);
  }, [fechaBaja, empleadoInfo, editingFiniquitoId, cargarEmpleadoEnFormulario]);

  const onPickEmpleado = useCallback(
    async (emp) => {
      if (!emp || employeeLoading) return;
      setEmployeeLoading(true);
      setOpenEmpSug(false);
      setIdEmpleado(String(emp.id_empleado || emp.id));
      setEmpSearch(emp.nombre_completo || emp.nombre || "");
      setResultado(null);
      setGuardable(false);
      setEditingFiniquitoId(null);
      setEditingPagado(false);
      await cargarEmpleadoEnFormulario({
        id_empleado: emp.id_empleado || emp.id,
        nombre_completo: emp.nombre_completo || emp.nombre || "",
        fecha_ingreso: emp.fecha_ingreso,
        puesto: emp.puesto,
        departamento: emp.departamento,
        periodicidad_pago: emp.periodicidad_pago,
        salario_diario: emp.salario_diario,
        salario_texto: emp.salario_texto,
        aguinaldo_dias: emp.aguinaldo_dias,
        prima_vacacional_porcentaje: emp.prima_vacacional_porcentaje,
        id_empresa: emp.id_empresa,
      });
      setOpenEmpSug(false);
      setEmployeeLoading(false);
    },
    [employeeLoading, cargarEmpleadoEnFormulario]
  );

  useEffect(() => {
    if (origen !== "baja") return;
    if (!empresaBajaId) return;
    if (!unidadOptions?.length) return;
    if (unidadCalculo) return;

    const unidadEmpleado = unidadOptions.find(
      (unidad) => Number(unidad.id_empresa) === Number(empresaBajaId)
    );

    if (unidadEmpleado) {
      setUnidadCalculo(unidadEmpleado.value);
    }
  }, [origen, empresaBajaId, unidadOptions, unidadCalculo]);

  useEffect(() => {
    if (origen !== "baja") return;
    if (!empleadoBajaId) return;
    if (!idEmpresaCalculo) return;
    if (precargaBajaProcesadaRef.current) return;

    const precargarEmpleadoBaja = async () => {
      try {
        const resp = await finiquitosApi.empleadosActivos({
          empresa: idEmpresaCalculo,
          idEmpleado: empleadoBajaId,
          limit: 1,
        });

        const empleado = resp?.data?.[0];

        if (!empleado) {
          console.warn(
            "No se encontró el empleado para precargar finiquito:",
            empleadoBajaId
          );
          return;
        }

        precargaBajaProcesadaRef.current = true;

        // Ir directamente a la calculadora
        setTab("calculadora");

        // Precargar el motivo escrito durante la baja
        if (motivoBajaParam) {
          setMotivoBaja(motivoBajaParam);
        }

        // Precargar empleado + salario + vacaciones + días no trabajados
        await onPickEmpleado(empleado);
      } catch (error) {
        console.error("Error precargando empleado para finiquito:", error);
      }
    };

    precargarEmpleadoBaja();
  }, [
    origen,
    empleadoBajaId,
    motivoBajaParam,
    idEmpresaCalculo,
    onPickEmpleado,
  ]);
  const formValues = {
    unidadCalculo,
    idEmpleado,
    fechaBaja,
    tipoCalculo,
    tipoTerminacion,
    salarioDiario,
    diasSalarioPendiente,
    diasNoTrabajados,
    diasVacAnteriores,
    diasVacLeyActual,
    diasVacYaGozadas,
    primaVacacional,
    diasAguinaldo,
    zonaSalarioMinimo,
    incluir20Dias,
    gratificacion,
    motivoBaja,
  };
  const changeField = (name, value) => {
    const setters = {
      fechaBaja: setFechaBaja,
      tipoTerminacion: setTipoTerminacion,
      salarioDiario: setSalarioDiario,
      diasSalarioPendiente: setDiasSalarioPendiente,
      diasNoTrabajados: setDiasNoTrabajados,
      diasVacAnteriores: setDiasVacAnteriores,
      diasVacLeyActual: setDiasVacLeyActual,
      diasVacYaGozadas: setDiasVacYaGozadas,
      primaVacacional: setPrimaVacacional,
      diasAguinaldo: setDiasAguinaldo,
      zonaSalarioMinimo: setZonaSalarioMinimo,
      incluir20Dias: setIncluir20Dias,
      gratificacion: setGratificacion,
      motivoBaja: setMotivoBaja,
    };
    setters[name]?.(value);
    if (name !== "motivoBaja") setGuardable(false);
    setAlertMsg("");
  };
  const refreshList = () => {
    setRefreshVersion((value) => value + 1);
    mutate().catch(() => {
      setAlertError(true);
      setAlertMsg(
        "El registro se guardó, pero no se pudo actualizar la lista. Recarga la página para consultarlo."
      );
    });
  };
  // Entradas del motor LFT (las mismas al calcular y al guardar: el servidor recalcula con ellas).
  const entradasCalculo = (cambios = {}) => ({
    id_empleado: parseInt(idEmpleado),
    fecha_baja: fechaBaja,
    tipo_terminacion: tipoTerminacion,
    salario_diario_manual: Number(salarioDiario),
    dias_salario_pendiente: parseFloat(diasSalarioPendiente || "0"),
    dias_no_trabajados: parseFloat(diasNoTrabajados || "0"),
    dias_vacaciones_años_anteriores: parseFloat(diasVacAnteriores || "0"),
    dias_vacaciones_ley_año_actual: parseFloat(diasVacLeyActual || "0"),
    dias_vacaciones_año_actual_ya_gozadas: parseFloat(diasVacYaGozadas || "0"),
    prima_vacacional_porcentaje_manual: parseFloat(primaVacacional || "25"),
    dias_aguinaldo_manual: parseFloat(diasAguinaldo || "15"),
    zona_salario_minimo: zonaSalarioMinimo,
    incluir_20_dias: incluye20Dias(tipoTerminacion) ? !!incluir20Dias : false,
    gratificacion_adicional: parseFloat(gratificacion || "0"),
    descontar_prestamo: cambios.descontar ?? descontarPrestamo,
  });

  const calcular = async (cambios = {}) => {
    if (loading || employeeLoading) return;
    setAlertError(true);
    if (!idEmpresaCalculo) {
      setAlertMsg("Selecciona una unidad de negocio para el cálculo");
      return;
    }

    setResultado(null);
    setGuardable(false);
    setAlertMsg("");
    if (!idEmpleado || !fechaBaja) {
      setAlertMsg("Selecciona un empleado y una fecha de baja.");
      return;
    }
    const sd = Number(salarioDiario);
    if (!Number.isFinite(sd) || sd <= 0) {
      setAlertMsg("Captura un salario diario mayor que cero.");
      return;
    }
    if (
      empleadoInfo?.fecha_ingreso &&
      dayjs(fechaBaja).isBefore(dayjs(empleadoInfo.fecha_ingreso), "day")
    ) {
      setAlertMsg(
        `La fecha de baja no puede ser anterior a la fecha de ingreso (${dayjs(
          empleadoInfo.fecha_ingreso
        ).format("DD/MM/YYYY")}).`
      );
      return;
    }
    const days = [
      diasSalarioPendiente,
      diasNoTrabajados,
      diasVacAnteriores,
      diasVacLeyActual,
      diasVacYaGozadas,
      primaVacacional,
      diasAguinaldo,
      gratificacion,
    ];
    if (
      days.some((value) => !Number.isFinite(Number(value)) || Number(value) < 0)
    ) {
      setAlertMsg(
        "Los días y porcentajes deben ser números iguales o mayores que cero."
      );
      return;
    }

    // Al editar, el servidor cuenta como disponible lo que este finiquito ya había descontado del préstamo.
    const payload = { ...entradasCalculo(cambios), ...(editingFiniquitoId ? { id_finiquito: editingFiniquitoId } : {}) };
    setLoading(true);
    try {
      const res = await finiquitosApi.calcular(payload);
      setResultado(res);
      setGuardable(true);
      setAlertError(false);
      setAlertMsg("");
    } catch (error) {
      setAlertMsg(
        error?.response?.data?.error ||
          "No se pudo calcular. Revisa los datos e inténtalo de nuevo."
      );
    } finally {
      setLoading(false);
    }
  };

  const guardar = async () => {
    if (loading || employeeLoading || !guardable) return;
    setAlertError(true);
    if (!idEmpresaCalculo) {
      setAlertMsg("Selecciona una unidad de negocio para el cálculo");
      return;
    }

    if (!resultado) return;
    // Con un cálculo vigente se mandan las ENTRADAS y el servidor recalcula el importe; un finiquito de la versión
    // anterior abierto en Editar (sin recalcular) se guarda tal como está.
    const { calculo, ...columnas } = resultado;
    const payload = {
      ...columnas,
      id_empleado: parseInt(idEmpleado || resultado.id_empleado || 0),
      id_empresa: parseInt(idEmpresaCalculo || resultado.id_empresa || 0),
      fecha_baja: fechaBaja,
      motivo_baja: motivoBaja,
      calculado_por: dataUser?.correo || dataUser?.email || "",
      ...(calculo ? { entradas: entradasCalculo() } : {}),
      ...(editingFiniquitoId && editingPagado
        ? { motivo_correccion: motivoCorreccion.trim(), confirmar_correccion: confirmarCorreccion }
        : {}),
    };
    setLoading(true);
    try {
      const response = editingFiniquitoId
        ? await finiquitosApi.actualizar(editingFiniquitoId, payload)
        : await finiquitosApi.guardar(payload);
      const savedId =
        editingFiniquitoId ||
        response?.id_finiquito ||
        response?.id ||
        response?.data?.id_finiquito ||
        response?.data?.id;
      // Open the exact saved record immediately; list revalidation runs separately.
      setGuardable(false);
      setTab("tabla");
      resetFormulario();
      setAlertError(!savedId);
      setAlertMsg(
        savedId
          ? "Finiquito guardado. Continúa con la firma desde el detalle."
          : "El registro se guardó, pero no se recibió su folio. Ábrelo desde la lista para continuar con la firma."
      );
      if (savedId) setViewRow({ id_finiquito: savedId, justSaved: true });
      refreshList();
    } catch (error) {
      setAlertMsg(
        error?.response?.data?.error ||
          "No se pudo guardar. Tus datos siguen disponibles; inténtalo de nuevo."
      );
    } finally {
      setLoading(false);
    }
  };

  const editarFiniquito = async (row) => {
    setAlertMsg("");
    try {
      const det = await finiquitosApi.detalle(row.id_finiquito || row.id);
      setTab("calculadora");
      // Montar datos en formulario
      setIdEmpleado(String(det.id_empleado));
      setFechaBaja(det.fecha_baja || dayjs().format("YYYY-MM-DD"));
      setTipoTerminacion(det.tipo_terminacion || "Renuncia Voluntaria");
      const entradas = det.calculo?.entradas || {};
      setZonaSalarioMinimo(entradas.zona_salario_minimo || det.zona_salario_minimo || "general");
      setIncluir20Dias(entradas.incluir_20_dias ?? (det.incluir_20_dias == null ? true : !!Number(det.incluir_20_dias)));
      setGratificacion(String(entradas.gratificacion_adicional ?? det.gratificacion_adicional ?? 0));
      setDescontarPrestamo(det.calculo?.prestamo?.descontar !== false);
      setSalarioDiario(String(det.salario_diario || ""));
      setDiasSalarioPendiente(String(det.dias_salario_pendiente || "0"));
      setDiasNoTrabajados(String(det.dias_no_trabajados || "0"));
      setDiasVacAnteriores(String(det.dias_vacaciones_años_anteriores || "0"));
      setDiasVacLeyActual(String(det.dias_vacaciones_ley_año_actual || "12"));
      setDiasVacYaGozadas(
        String(det.dias_vacaciones_año_actual_ya_gozadas || "0")
      );
      setPrimaVacacional(String(det.prima_vacacional_porcentaje || "25"));
      setDiasAguinaldo(String(det.dias_aguinaldo || "15"));
      setMotivoBaja(det.motivo_baja || "");
      const unidadByEmpresa = unidadOptions.find(
        (unidad) => Number(unidad.id_empresa) === Number(det.id_empresa)
      );
      setUnidadCalculo(unidadByEmpresa ? unidadByEmpresa.value : "");
      // Mostrar paneles

      // Info de empleado visible
      setEmpleadoInfo({
        id_empleado: det.id_empleado,
        nombre_completo: det.nombre_completo,
        fecha_ingreso: det.fecha_ingreso,
        puesto: det.puesto,
        departamento: det.departamento,
        periodicidad_pago: det.periodicidad_pago,
        salario_diario: parseFloat(det.salario_diario || 0),
        id_empresa: det.id_empresa,
      });
      setEmpSearch(det.nombre_completo || "");
      // Mantener resultado y habilitar guardado inmediato en edición.
      setResultado(det);
      setGuardable(true);
      setEditingFiniquitoId(
        det.id_finiquito || row.id_finiquito || row.id || null
      );
      setEditingPagado(String(det.estado || "").toLowerCase() === "pagado");
      setMotivoCorreccion("");
      setConfirmarCorreccion(false);
    } catch (_) {
      setAlertError(true);
      setAlertMsg(
        "No se pudo abrir el finiquito para editarlo. Inténtalo de nuevo."
      );
    }
  };

  const eliminarFiniquito = (row) => {
    setDeleteRow(row);
  };

  // (19/12/2026, INC-FINIQUITO-003) Si otra pestaña o un doble clic ya lo eliminó, el servidor responde 404: se cierra
  // y se recarga la lista. Otro error se muestra en lugar de quedar mudo.
  const confirmDelete = async () => {
    if (!deleteRow) return;
    try {
      await finiquitosApi.eliminar(deleteRow.id_finiquito || deleteRow.id);
    } catch (error) {
      if (error?.response?.status !== 404) {
        setDeleteRow(null);
        setAlertError(true);
        setAlertMsg(error?.response?.data?.error || "No se pudo eliminar. Inténtalo de nuevo.");
        return;
      }
    }
    setDeleteRow(null);
    refreshList();
  };

  return (
    <div className={`${styles.finTheme} space-y-5`} data-vista="lista-finiquitos" data-estilo="adamia">
      {/* ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina con «Nuevo finiquito»
          (antes en una fila aparte con «Resultados: N») → tabla en TARJETA_TABLA con BarraTabla arriba (antes
          TablePagination abajo), una línea por finiquito y AccionesFila fija a la derecha. */}
      {tab === "tabla" && (
        <EncabezadoPagina
          titulo="Finiquitos y liquidaciones"
          descripcion="Calcula, guarda y consulta finiquitos y liquidaciones."
          alta={(
            <BotonAlta
              corto="Nuevo"
              onClick={() => {
                resetFormulario();
                setAlertMsg("");
                setTab("calculadora");
              }}
              data-accion="nuevo-finiquito"
            >
              Nuevo finiquito
            </BotonAlta>
          )}
        />
      )}

      {!!alertMsg && (
        <div
          role={alertError ? "alert" : "status"}
          className={alertError ? styles.errorNotice : styles.successNotice}
        >
          {alertMsg}
        </div>
      )}
      {tab === "tabla" && (
        <section className={TARJETA_TABLA} aria-label="Finiquitos y liquidaciones guardados" data-tabla-finiquitos>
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
                category: "Empleado",
                values: empleadoSeleccionado,
                options: empleadoOptions,
                onChange: setEmpleadoSeleccionado,
              },
              {
                category: "Tipo",
                values: tipoSeleccionado,
                options: tipoOptions,
                onChange: setTipoSeleccionado,
              },
              {
                category: "Estado de pago",
                values: estadoSeleccionado,
                options: estadoOptions,
                onChange: setEstadoSeleccionado,
              },
            ]}
            onClearAll={clearAllHeaderFilters}
          />
          <div className={DESPLAZA_TABLA}>
            <table className="w-full border-collapse" data-tabla-finiquitos-estandar>
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>
                    <HeaderMultiFilter
                      selected={empleadoSeleccionado}
                      onChange={setEmpleadoSeleccionado}
                      options={empleadoOptions}
                      placeholder="Empleado"
                    />
                  </th>
                  <th scope="col" className={TH}>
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
                  <th scope="col" className={TH}>Fecha baja</th>
                  <th scope="col" className={TH}>
                    <HeaderMultiFilter
                      selected={tipoSeleccionado}
                      onChange={setTipoSeleccionado}
                      options={tipoOptions}
                      placeholder="Tipo"
                    />
                  </th>
                  <th scope="col" className={`${TH} text-right`}>Total</th>
                  <th scope="col" className={TH}>
                    <HeaderMultiFilter
                      selected={estadoSeleccionado}
                      onChange={setEstadoSeleccionado}
                      options={estadoOptions}
                      placeholder="Estado de pago"
                    />
                  </th>
                  <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {(displayedRows || []).map((f) => (
                  <tr
                    key={f.id_finiquito}
                    data-finiquito={f.id_finiquito}
                    className={FILA_CLIC}
                    onClick={() => setViewRow(f)}
                  >
                    <td className={CELDA_NOMBRE}>{f.nombre_completo || <span className={VACIO}>—</span>}</td>
                    <td>#{f.id_finiquito}</td>
                    {!mostrarEmpresa && (
                      <td>{f.nombre_empresa || <span className={VACIO}>—</span>}</td>
                    )}
                    <td>
                      {f.fecha_baja
                        ? dayjs(f.fecha_baja).format("DD/MM/YYYY")
                        : <span className={VACIO}>—</span>}
                    </td>
                    <td>
                      <span className="inline-flex items-center gap-1.5">
                        <span className={etiqueta(f.es_liquidacion ? "violeta" : "info")}>
                          {f.es_liquidacion ? "Liquidación" : "Finiquito"}
                        </span>
                        {!f.version_calculo && (
                          <span
                            className={etiqueta("aviso")}
                            title="Calculado con la versión anterior del cálculo; se muestra tal como se guardó."
                          >
                            Versión anterior
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="text-right font-semibold text-slate-800">
                      $
                      {Number(f.total_pagar || 0).toLocaleString("es-MX", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td>
                      <span className={etiqueta((f.estado || "") === "Pagado" ? "exito" : "aviso")} data-estado-finiquito={f.estado || "Pendiente"}>
                        {f.estado || "Pendiente"}
                      </span>
                    </td>
                    <td className={CELDA_ACCIONES}>
                      {/* Ver (detalle, firma y pago), Editar (recalcular en la calculadora) y Eliminar: los de siempre. */}
                      <AccionesFila acciones={[
                        { accion: "ver", onClick: () => setViewRow(f) },
                        { accion: "editar", onClick: () => editarFiniquito(f) },
                        // (19/12/2026, regla de trazabilidad) Un pagado no se elimina: se corrige con motivo.
                        ...((f.estado || "").toLowerCase() === "pagado" ? [] : [{ accion: "eliminar", onClick: () => eliminarFiniquito(f) }]),
                      ]} />
                    </td>
                  </tr>
                ))}
                {(!displayedRows || displayedRows.length === 0) && (
                  <tr>
                    <td className={SIN_DATOS} colSpan={8}>
                      No hay finiquitos guardados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {tab === "calculadora" && (
        <FiniquitoPreparation
          values={formValues}
          onChange={changeField}
          unidadOptions={unidadOptions}
          onUnidadChange={(value) => {
            resetFormulario();
            setUnidadCalculo(value);
            setAlertMsg("");
          }}
          empSearch={empSearch}
          onSearch={(value) => {
            setEmpSearch(value);
            setOpenEmpSug(true);
            setIdEmpleado("");
            setEmpleadoInfo(null);
            setGuardable(false);
            setResultado(null);
          }}
          openSuggestions={openEmpSug}
          onOpenSuggestions={setOpenEmpSug}
          suggestions={sugerencias}
          suggestionsLoading={empleadosSugResp?.isLoading}
          onPickEmpleado={onPickEmpleado}
          empleado={empleadoInfo}
          resultado={resultado}
          guardable={guardable}
          loading={loading}
          employeeLoading={employeeLoading}
          editingId={editingFiniquitoId}
          correccion={editingFiniquitoId && editingPagado ? {
            activa: true,
            motivo: motivoCorreccion,
            confirmar: confirmarCorreccion,
            onMotivo: setMotivoCorreccion,
            onConfirmar: setConfirmarCorreccion,
          } : null}
          onBack={() => {
            setTab("tabla");
            setAlertMsg("");
          }}
          onCalculate={() => calcular()}
          onSave={guardar}
          onDescontarPrestamo={(v) => { setDescontarPrestamo(v); calcular({ descontar: v }); }}
        />
      )}

      {/* Confirmación de eliminación estilizada (shadcn/ui) */}
      <AlertDialog
        open={!!deleteRow}
        onOpenChange={(open) => !open && setDeleteRow(null)}
      >
        <AlertDialogContent className="sm:max-w-[425px] p-0">
          <AlertDialogHeader className="bg-red-600 text-white p-6 rounded-t-lg">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-6 w-6" />
              <AlertDialogTitle className="text-white">
                ¿Eliminar finiquito?
              </AlertDialogTitle>
            </div>
          </AlertDialogHeader>
          <div className="p-6 space-y-4">
            <div className="bg-red-50 border-l-4 border-red-500 text-red-800 p-4 rounded-md">
              <AlertDialogDescription className="text-sm">
                {deleteRow
                  ? `Esta acción no se puede deshacer. Se eliminará el finiquito de ${
                      deleteRow?.nombre_completo || ""
                    }.`
                  : ""}
              </AlertDialogDescription>
            </div>
          </div>
          <AlertDialogFooter className="bg-gray-50 p-4 flex justify-end gap-2 rounded-b-lg">
            <AlertDialogCancel className="border-gray-300">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white shadow-sm"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Ver finiquito/liquidación */}
      {viewRow && (
        <FiniquitoViewDialog
          key={viewRow.id_finiquito || viewRow.id}
          justSaved={viewRow.justSaved}
          onUpdated={refreshList}
          open={!!viewRow}
          setOpen={(o) => {
            if (!o) setViewRow(null);
          }}
          id={viewRow?.id_finiquito || viewRow?.id}
          onRecalcular={(det) => {
            setViewRow(null);
            editarFiniquito(det);
          }}
        />
      )}

      {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
      <AccesosRapidos />
    </div>
  );
}
