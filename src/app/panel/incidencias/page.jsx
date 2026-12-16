"use client";

// Centro de incidencias, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina (con
// «Preparar prenómina») → ResumenFranja (antes 4 tarjetas; Por revisar y Listos filtran) → fila de filtros (buscador,
// periodo, unidad, «Mostrar» —antes chips Todos/Revisar/Faltas…— y Limpiar) → TARJETA_TABLA con BarraTabla arriba
// (Exportar Excel/selección, acciones de la selección, 10/50/100 y paginación). Una línea por empleado (Departamento y
// Unidad en columnas propias); clic en la fila o «Ver incidencias» abre la corrección en línea de siempre.

import { NombreEmpleado } from "@/components/empleado/FichaEmpleado";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import "dayjs/locale/es";
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clock3,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Save,
  Search,
} from "lucide-react";
import { useSnackbar } from "notistack";

import axios from "@/lib/axios";
import { fetcherWithToken } from "@/lib/fetcher";
import { useAuth, useEmpresaTimezone } from "@/context/AuthContext";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import { formatearMinutos } from "@/utils/asistenciaHoras";
import { cambiosAutorizar, cambiosNoAutorizar, estadoHorasExtra } from "@/lib/asistencia/horasExtra.mjs";
import useHorasExtra from "@/hooks/useHorasExtra";
import CampoMotivo from "@/components/asistencia/CampoMotivo";
import { camposMotivo, errorMotivo, errorMotivoServidor } from "@/lib/asistencia/motivoCorreccion.mjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox } from "@/components/Combobox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EncabezadoPagina } from "@/components/formulario";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_BARRA, BOTON_FILTRO, BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE,
  DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, FILA_FILTROS, SELECT_FILTRO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES,
  TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { cn } from "@/lib/utils";
import RelojDiaDialog from "@/app/panel/registro-asistencia/RelojDiaDialog";
// (16/12/2026, INC descargas cortadas) Código pesado con reintentos y mensaje claro si no llega (lib/cargaSegura.mjs).
import { cargarCodigo, mensajeDeAccion } from "@/lib/cargaSegura.mjs";

dayjs.extend(utc);
dayjs.extend(timezone);

const DB_TIMEZONE = "America/Mexico_City";
const PAGE_SIZE = 500;

function periodoQuincenaActual() {
  const hoy = dayjs().tz(DB_TIMEZONE);
  const inicio =
    hoy.date() <= 15 ? hoy.startOf("month") : hoy.date(16).startOf("day");
  const fin =
    hoy.date() <= 15 ? hoy.date(15).endOf("day") : hoy.endOf("month");
  return {
    desde: inicio.format("YYYY-MM-DD"),
    hasta: fin.format("YYYY-MM-DD"),
  };
}

function nombreCompleto(r) {
  return [r?.nombre, r?.apellido_paterno, r?.apellido_materno]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function estadoNormalizado(r) {
  return String(r?.estadoAsistencia || r?.estado || "")
    .trim()
    .toLowerCase();
}

function esVerdadero(v) {
  return (
    v === true ||
    v === 1 ||
    v === "1" ||
    String(v ?? "").trim().toLowerCase() === "true"
  );
}

function fechaRegistro(r) {
  if (!r?.fecha) return "";
  return dayjs.tz(r.fecha, DB_TIMEZONE).format("YYYY-MM-DD");
}

function horaLocal(value, tz) {
  if (!value) return "";
  const d = dayjs.tz(value, DB_TIMEZONE);
  return d.isValid() ? d.tz(tz).format("HH:mm") : "";
}

function aFechaDb(fecha, hora, tz) {
  if (!fecha || !hora) return null;
  const d = dayjs.tz(`${fecha} ${hora}`, tz);
  if (!d.isValid()) return null;
  return d.tz(DB_TIMEZONE).format("YYYY-MM-DD HH:mm:ss");
}

function etiquetaPeriodo(desde, hasta) {
  if (!desde || !hasta) return "Seleccionar periodo";
  const a = dayjs(desde);
  const b = dayjs(hasta);
  if (!a.isValid() || !b.isValid()) return "Seleccionar periodo";
  if (a.isSame(b, "month")) {
    return `${a.format("DD")} – ${b.format("DD")} ${b
      .locale("es")
      .format("MMM YYYY")}`;
  }
  return `${a.format("DD/MM/YY")} – ${b.format("DD/MM/YY")}`;
}

function incidenciasDeRegistro(r, fallbackTimezone) {
  const estado = estadoNormalizado(r);
  const tz = r?.zona_horaria || fallbackTimezone || DB_TIMEZONE;
  const incidencias = [];

  if (estado.includes("ausente") || estado.includes("falta")) {
    incidencias.push({
      tipo: "Falta",
      severidad: "alta",
      detalle: "Sin asistencia válida para el día",
      accion: "asistencia",
    });
  }

  if (estado.includes("tardanza") || estado.includes("retardo")) {
    incidencias.push({
      tipo: "Retardo",
      severidad: "media",
      detalle: "Entrada posterior al horario programado",
      accion: "corregir",
    });
  }

  if (r?.entrada && !r?.salida) {
    incidencias.push({
      tipo: "Sin salida",
      severidad: "alta",
      detalle: "Existe entrada pero falta la salida",
      accion: "corregir",
    });
  }

  if (!r?.entrada && r?.salida) {
    incidencias.push({
      tipo: "Sin entrada",
      severidad: "alta",
      detalle: "Existe salida pero falta la entrada",
      accion: "corregir",
    });
  }

  // Misma regla que Asistencias (la calcula el servidor): lo trabajado de más sobre su jornada del día
  // (desde 30 min), y solo mientras no se haya autorizado o rechazado.
  const extra = estadoHorasExtra(r, tz);
  if (extra.estado === "pendiente") {
    incidencias.push({
      tipo: "H. extra",
      severidad: "media",
      detalle: `${formatearMinutos(extra.minutos)} de más, por autorizar`,
      accion: "extra",
      minutosExtra: extra.minutos,
    });
  }

  if (
    estado.includes("vacacion") &&
    Boolean(r?.entrada || r?.salida)
  ) {
    incidencias.push({
      tipo: "Conflicto",
      severidad: "alta",
      detalle: "Tiene vacaciones y también una checada registrada",
      accion: "asistencia",
    });
  }

  return incidencias;
}

// Tono de etiqueta (estándar, etiqueta() de tabla/estandar/estilos.js) para cada tipo de incidencia.
function estiloIncidencia(tipo) {
  switch (tipo) {
    case "Falta":
    case "Sin salida":
    case "Sin entrada":
      return "error";
    case "Retardo":
      return "aviso";
    case "H. extra":
      return "info";
    default:
      return "violeta";
  }
}

function limpiarPayload(registro) {
  const data = { ...registro };
  [
    "apellido_materno",
    "apellido_paterno",
    "created_at",
    "foto_perfil",
    "nombre",
    "tipo_registro_clave",
    "tipo_registro_nombre",
    "tipo_registro",
    "updated_at",
    "nombre_autorizador",
    "apellido_paterno_autorizador",
    "apellido_materno_autorizador",
    "nombre_extra_autorizador",
    "apellido_paterno_extra_autorizador",
    "apellido_materno_extra_autorizador",
  ].forEach((field) => delete data[field]);

  data.id_tipo_permiso = data.id_tipo_permiso
    ? Number(data.id_tipo_permiso)
    : null;
  data.autorizado_por = data.autorizado_por
    ? Number(data.autorizado_por)
    : null;
  data.extras_autorizadas_por = data.extras_autorizadas_por
    ? Number(data.extras_autorizadas_por)
    : null;
  data.hrs_comida = Number(data.hrs_comida || 0);
  data.porcentaje_dia_festivo = Number(data.porcentaje_dia_festivo || 0);
  data.prima_dominical = Number(data.prima_dominical || 0);

  data.asistencia = esVerdadero(data.asistencia) ? 1 : 0;
  data.goce_sueldo = esVerdadero(data.goce_sueldo) ? 1 : 0;
  data.pago_triple = esVerdadero(data.pago_triple) ? 1 : 0;
  data.correccion = esVerdadero(data.correccion) ? 1 : 0;
  data.es_domingo = esVerdadero(data.es_domingo) ? 1 : 0;
  data.es_festivo = esVerdadero(data.es_festivo) ? 1 : 0;
  data.hrs_extra = esVerdadero(data.hrs_extra) ? 1 : 0;

  return data;
}

export default function CentroIncidenciasPage() {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const { dataUser } = useAuth();
  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();

  const inicial = useMemo(() => periodoQuincenaActual(), []);
  const [desde, setDesde] = useState(inicial.desde);
  const [hasta, setHasta] = useState(inicial.hasta);
  const [periodoOpen, setPeriodoOpen] = useState(false);
  const [unidadActiva, setUnidadActiva] = useState("all");
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("all");
  const [expandido, setExpandido] = useState(null);
  // (09/12/2026) «Revisar» abre aquí el reloj del día (checadas, comida, horario) para corregir sin salir de Incidencias.
  const [relojDe, setRelojDe] = useState(null);
  const [seleccionados, setSeleccionados] = useState(new Set());
  const [guardandoId, setGuardandoId] = useState(null);
  const [autorizandoMasivo, setAutorizandoMasivo] = useState(false);
  const [drafts, setDrafts] = useState({});
  // (27/11/2026) «Las checadas tienen que pedir motivo»: motivo de la corrección por fila y su error (junto al campo).
  const [motivos, setMotivos] = useState({});
  const [erroresMotivo, setErroresMotivo] = useState({});
  // Filas donde el servidor pidió motivo (422) aunque aquí no se vieran horas cambiadas.
  const [piden, setPiden] = useState({});
  // Paginación de la tabla (estándar de listas: arriba, en BarraTabla).
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const unidadSeleccionada =
    unidadActiva === "all" ? null : unidadById?.[unidadActiva] || null;
  const idEmpresa =
    unidadActiva === "all"
      ? "all"
      : String(unidadSeleccionada?.id_empresa || "all");
  const fallbackTimezone = useEmpresaTimezone(idEmpresa);

  const cargar = useCallback(async () => {
    if (!dataUser) return;
    setCargando(true);
    setError("");
    try {
      const base = new URLSearchParams({
        empresa: String(idEmpresa || "all"),
        fechaInicio: desde,
        fechaFin: hasta,
        limit: String(PAGE_SIZE),
      });

      const firstParams = new URLSearchParams(base);
      firstParams.set("page", "1");
      const first = await fetcherWithToken(
        `/checador/asistencias?${firstParams.toString()}`,
      );

      let all = Array.isArray(first?.registros) ? first.registros : [];
      const totalPages = Number(first?.totalPages || 1);

      for (let page = 2; page <= totalPages; page += 1) {
        const params = new URLSearchParams(base);
        params.set("page", String(page));
        const next = await fetcherWithToken(
          `/checador/asistencias?${params.toString()}`,
        );
        if (Array.isArray(next?.registros)) {
          all = [...all, ...next.registros];
        }
      }

      setRegistros(all);
    } catch (e) {
      console.error("Error cargando centro de incidencias:", e);
      setRegistros([]);
      setError(
        e?.response?.data?.error ||
          e?.message ||
          "No se pudieron cargar las incidencias.",
      );
    } finally {
      setCargando(false);
    }
  }, [dataUser, idEmpresa, desde, hasta]);
  const hx = useHorasExtra(cargar);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    setSeleccionados(new Set());
    setExpandido(null);
  }, [desde, hasta, unidadActiva]);
  useEffect(() => { setPage(1); }, [desde, hasta, unidadActiva, busqueda, filtro]);

  const empleados = useMemo(() => {
    const mapa = new Map();

    registros.forEach((r) => {
      const nombre = nombreCompleto(r) || "Empleado";
      const key = String(
        r?.id_empleado ?? r?.nip ?? `${nombre}-${r?.id_empresa ?? ""}`,
      );

      if (!mapa.has(key)) {
        mapa.set(key, {
          key,
          idEmpleado: r?.id_empleado ?? null,
          nombre,
          departamento: r?.departamento || "Sin departamento",
          unidad:
            r?.unidad_negocio ||
            r?.sucursal ||
            r?.empresa_nombre ||
            "Sin unidad",
          idSucursal: r?.id_sucursal ?? r?.sucursal_id ?? null,
          registros: [],
        });
      }
      mapa.get(key).registros.push(r);
    });

    return Array.from(mapa.values())
      .map((emp) => {
        const dias = new Set();
        const vacaciones = new Set();
        const permisos = new Set();
        const festivos = new Set();
        let faltas = 0;
        let retardos = 0;
        let minutosExtra = 0;
        const incidencias = [];

        emp.registros.forEach((r) => {
          const fecha = fechaRegistro(r);
          if (fecha) dias.add(fecha);
          const estado = estadoNormalizado(r);
          if (estado.includes("vacacion") && fecha) vacaciones.add(fecha);
          if (
            (estado.includes("permiso") ||
              estado.includes("justific") ||
              estado.includes("incapacidad")) &&
            fecha
          ) {
            permisos.add(fecha);
          }
          if (esVerdadero(r?.es_festivo) && fecha) festivos.add(fecha);
          if (estado.includes("ausente") || estado.includes("falta")) faltas += 1;
          if (estado.includes("tardanza") || estado.includes("retardo"))
            retardos += 1;

          const tz = r?.zona_horaria || fallbackTimezone;
          // Horas extra del periodo: por autorizar + autorizadas (las no autorizadas no cuentan).
          const extra = estadoHorasExtra(r, tz);
          if ((extra.estado === "pendiente" || extra.estado === "autorizada") && extra.minutos > 0) {
            minutosExtra += extra.minutos;
          }

          incidenciasDeRegistro(r, fallbackTimezone).forEach((inc, index) => {
            incidencias.push({
              ...inc,
              key: `${r.id || fecha || emp.key}-${inc.tipo}-${index}`,
              registro: r,
              fecha,
              tz,
            });
          });
        });

        const critica = incidencias.some((i) => i.severidad === "alta");
        const estado =
          incidencias.length === 0 ? "ready" : critica ? "pending" : "review";

        return {
          ...emp,
          dias: dias.size,
          faltas,
          retardos,
          minutosExtra,
          vacaciones: vacaciones.size,
          permisos: permisos.size,
          festivos: festivos.size,
          incidencias,
          estado,
        };
      })
      .sort((a, b) =>
        a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }),
      );
  }, [registros, fallbackTimezone]);

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return empleados.filter((emp) => {
      const matchQ =
        !q ||
        emp.nombre.toLowerCase().includes(q) ||
        emp.departamento.toLowerCase().includes(q) ||
        emp.unidad.toLowerCase().includes(q);

      const matchUnidad =
        !unidadSeleccionada ||
        (emp.idSucursal != null &&
          String(emp.idSucursal) === String(unidadSeleccionada.id_sucursal)) ||
        emp.unidad.toLowerCase() ===
          String(unidadSeleccionada.label || "").toLowerCase();

      if (!matchQ || !matchUnidad) return false;
      if (filtro === "review") return emp.estado !== "ready";
      if (filtro === "faults") return emp.faltas > 0;
      if (filtro === "late") return emp.retardos > 0;
      if (filtro === "extra") return emp.minutosExtra > 0;
      if (filtro === "vac") return emp.vacaciones > 0;
      if (filtro === "perm") return emp.permisos > 0;
      if (filtro === "holiday") return emp.festivos > 0;
      if (filtro === "ready") return emp.estado === "ready";
      return true;
    });
  }, [empleados, busqueda, filtro, unidadSeleccionada]);

  const totalIncidencias = useMemo(
    () => empleados.reduce((acc, emp) => acc + emp.incidencias.length, 0),
    [empleados],
  );
  const porRevisar = useMemo(
    () => empleados.filter((emp) => emp.estado !== "ready").length,
    [empleados],
  );
  const listos = empleados.length - porRevisar;

  const setDraft = (registro, campo, valor, tz) => {
    const id = String(registro.id);
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        entrada:
          prev[id]?.entrada ?? horaLocal(registro.entrada, tz || fallbackTimezone),
        salida:
          prev[id]?.salida ?? horaLocal(registro.salida, tz || fallbackTimezone),
        notas: prev[id]?.notas ?? registro.notas ?? "",
        [campo]: valor,
      },
    }));
  };

  const draftDe = (registro, tz) => {
    const id = String(registro.id);
    return (
      drafts[id] || {
        entrada: horaLocal(registro.entrada, tz || fallbackTimezone),
        salida: horaLocal(registro.salida, tz || fallbackTimezone),
        notas: registro.notas || "",
      }
    );
  };

  // ¿Cambió la entrada o la salida? Entonces la corrección pide motivo (el servidor también lo exige: 422).
  const cambioHoras = (registro, tz) => {
    const d = drafts[String(registro.id)];
    if (!d) return false;
    const zona = tz || fallbackTimezone;
    return d.entrada !== horaLocal(registro.entrada, zona) || d.salida !== horaLocal(registro.salida, zona);
  };
  const pideMotivo = (registro, tz) => cambioHoras(registro, tz) || Boolean(piden[String(registro.id)]);
  const ponerMotivo = (registro, texto) => {
    const id = String(registro.id);
    setMotivos((prev) => ({ ...prev, [id]: texto }));
    setErroresMotivo((prev) => (prev[id] ? { ...prev, [id]: errorMotivo(texto) } : prev));
  };
  const limpiarMotivoFila = (id) => {
    for (const set of [setMotivos, setErroresMotivo, setPiden]) {
      set((prev) => { const next = { ...prev }; delete next[id]; return next; });
    }
  };

  const guardarCorreccion = async (registro, tz, patch = {}) => {
    if (!registro?.id) return;
    const idFila = String(registro.id);
    const motivo = motivos[idFila] ?? "";
    if (pideMotivo(registro, tz) && errorMotivo(motivo)) {
      setErroresMotivo((prev) => ({ ...prev, [idFila]: errorMotivo(motivo) }));
      return;
    }
    setGuardandoId(registro.id);
    try {
      const draft = draftDe(registro, tz);
      const fecha = fechaRegistro(registro);
      const payload = limpiarPayload({
        ...registro,
        ...patch,
        entrada:
          patch.entrada !== undefined
            ? patch.entrada
            : aFechaDb(fecha, draft.entrada, tz || fallbackTimezone),
        salida:
          patch.salida !== undefined
            ? patch.salida
            : aFechaDb(fecha, draft.salida, tz || fallbackTimezone),
        notas: patch.notas !== undefined ? patch.notas : draft.notas,
        correccion: 1,
      });

      await axios.put(`/checador/asistencias/${registro.id}`, { ...payload, ...(motivo.trim() ? camposMotivo(motivo, "incidencias") : { pantalla: "incidencias" }) });
      enqueueSnackbar("Registro actualizado correctamente.", {
        variant: "success",
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[String(registro.id)];
        return next;
      });
      limpiarMotivoFila(idFila);
      await cargar();
    } catch (e) {
      // 422 «falta el motivo»: el error va junto al campo (se muestra aunque aquí no se vieran horas cambiadas).
      const faltaMotivo = errorMotivoServidor(e);
      if (faltaMotivo) {
        setPiden((prev) => ({ ...prev, [idFila]: true }));
        setErroresMotivo((prev) => ({ ...prev, [idFila]: faltaMotivo }));
        return;
      }
      console.error("Error guardando incidencia:", e);
      enqueueSnackbar(
        e?.response?.data?.message ||
          e?.response?.data?.error ||
          "No se pudo actualizar el registro.",
        { variant: "error" },
      );
    } finally {
      setGuardandoId(null);
    }
  };

  // Autorizar / no autorizar envía solo los campos de horas extra: reenviar el registro completo con
  // correccion = 1 lo dejaba como «Editado».
  const autorizarExtra = (inc) =>
    hx.guardar(
      [{ registro: inc.registro, cambios: cambiosAutorizar({ idAutorizador: hx.usuario.idEmpleado }) }],
      `${nombreCompleto(inc.registro)}: horas extra autorizadas.`,
    );
  const noAutorizarExtra = (inc) =>
    hx.guardar(
      [{ registro: inc.registro, cambios: cambiosNoAutorizar(inc.registro, { quien: hx.usuario.nombre, zona: inc.tz }) }],
      `${nombreCompleto(inc.registro)}: no autorizadas. Se paga su jornada; las checadas no se mueven.`,
    );

  const abrirAsistencia = (inc) => {
    if (inc?.registro?.id) {
      setRelojDe(inc.registro);
      return;
    }
    // Sin registro del día (no debería pasar): Asistencias con la persona y la fecha, y abre su día si existe.
    const params = new URLSearchParams();
    if (inc?.registro?.id_empleado) params.set("abrirEmpleado", String(inc.registro.id_empleado));
    if (inc?.fecha) params.set("fecha", inc.fecha);
    const nombre = nombreCompleto(inc?.registro);
    if (nombre) params.set("empleado", nombre);
    router.push(`/panel/registro-asistencia?${params.toString()}`);
  };

  const toggleSeleccion = (key) => {
    setSeleccionados((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleTodos = () => {
    setSeleccionados((prev) => {
      const todos = visibles.every((emp) => prev.has(emp.key));
      if (todos) return new Set();
      return new Set(visibles.map((emp) => emp.key));
    });
  };

  const autorizarHorasExtraSeleccionados = async () => {
    const targets = empleados
      .filter((emp) => seleccionados.has(emp.key))
      .flatMap((emp) =>
        emp.incidencias.filter((inc) => inc.tipo === "H. extra"),
      );

    if (!targets.length) {
      enqueueSnackbar("Los empleados seleccionados no tienen horas extra pendientes.", {
        variant: "info",
      });
      return;
    }

    setAutorizandoMasivo(true);
    try {
      await hx.guardar(
        targets.map((inc) => ({
          registro: inc.registro,
          cambios: cambiosAutorizar({ idAutorizador: hx.usuario.idEmpleado }),
        })),
        `${targets.length} registro(s) de horas extra autorizados.`,
      );
      setSeleccionados(new Set());
    } finally {
      setAutorizandoMasivo(false);
    }
  };

  const exportarExcel = async () => {
    const fuente =
      seleccionados.size > 0
        ? empleados.filter((emp) => seleccionados.has(emp.key))
        : visibles;

    if (!fuente.length) return;

    try {
      const ExcelJS = (await cargarCodigo(() => import("exceljs"), { que: "el Excel" })).default;
      const { saveAs } = await import("file-saver");
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet("Centro de incidencias");
      ws.columns = [
        { header: "Empleado", key: "empleado", width: 32 },
        { header: "Días", key: "dias", width: 10 },
        { header: "Faltas", key: "faltas", width: 10 },
        { header: "Retardos", key: "retardos", width: 11 },
        { header: "H. extra", key: "extra", width: 12 },
        { header: "Vacaciones", key: "vacaciones", width: 12 },
        { header: "Permisos", key: "permisos", width: 11 },
        { header: "Festivos", key: "festivos", width: 10 },
        { header: "Incidencias", key: "incidencias", width: 13 },
        { header: "Estado", key: "estado", width: 13 },
      ];

      ws.getRow(1).font = { bold: true };
      fuente.forEach((emp) =>
        ws.addRow({
          empleado: emp.nombre,
          dias: emp.dias,
          faltas: emp.faltas,
          retardos: emp.retardos,
          extra: formatearMinutos(emp.minutosExtra),
          vacaciones: emp.vacaciones,
          permisos: emp.permisos,
          festivos: emp.festivos,
          incidencias: emp.incidencias.length,
          estado:
            emp.estado === "ready"
              ? "Listo"
              : emp.estado === "pending"
                ? "Pendiente"
                : "Revisar",
        }),
      );

      const buffer = await wb.xlsx.writeBuffer();
      saveAs(
        new Blob([buffer]),
        `incidencias_${desde}_a_${hasta}.xlsx`,
      );
    } catch (e) {
      console.error(e);
      enqueueSnackbar(mensajeDeAccion(e, "No se pudo exportar el archivo."), { variant: "error" });
    }
  };

  const aplicarPreset = (preset) => {
    const hoy = dayjs().tz(DB_TIMEZONE);
    if (preset === "q1") {
      setDesde(hoy.startOf("month").format("YYYY-MM-DD"));
      setHasta(hoy.date(15).format("YYYY-MM-DD"));
    } else if (preset === "q2") {
      setDesde(hoy.date(16).format("YYYY-MM-DD"));
      setHasta(hoy.endOf("month").format("YYYY-MM-DD"));
    } else if (preset === "month") {
      setDesde(hoy.startOf("month").format("YYYY-MM-DD"));
      setHasta(hoy.endOf("month").format("YYYY-MM-DD"));
    } else if (preset === "7d") {
      setDesde(hoy.subtract(6, "day").format("YYYY-MM-DD"));
      setHasta(hoy.format("YYYY-MM-DD"));
    }
    setPeriodoOpen(false);
  };

  const limpiar = () => {
    const p = periodoQuincenaActual();
    setDesde(p.desde);
    setHasta(p.hasta);
    setUnidadActiva("all");
    setBusqueda("");
    setFiltro("all");
    setSeleccionados(new Set());
    setExpandido(null);
  };

  const filtros = [
    ["all", "Todos"],
    ["review", "Revisar"],
    ["faults", "Faltas"],
    ["late", "Retardos"],
    ["extra", "H. extra"],
    ["vac", "Vacaciones"],
    ["perm", "Permisos"],
    ["holiday", "Festivos"],
    ["ready", "Listos"],
  ];

  const todasSeleccionadas =
    visibles.length > 0 && visibles.every((emp) => seleccionados.has(emp.key));
  // Paginación arriba (BarraTabla, 10/50/100). La selección, «Seleccionar todos» y Exportar siguen sobre TODO lo filtrado.
  const totalPaginas = Math.max(1, Math.ceil(visibles.length / limit));
  const paginaSegura = Math.min(page, totalPaginas);
  const visiblesPagina = visibles.slice((paginaSegura - 1) * limit, paginaSegura * limit);

  // Estado del empleado en el periodo: texto y tono de etiqueta del estándar.
  const textoEstado = (e) => (e === "ready" ? "Listo" : e === "pending" ? "Pendiente" : "Revisar");
  const tonoEstado = (e) => (e === "ready" ? "exito" : e === "pending" ? "error" : "aviso");
  const alternar = (emp) => setExpandido(expandido === emp.key ? null : emp.key);
  // Franja de indicadores (antes 4 tarjetas: Empleados, Incidencias totales, Por revisar, Listos para prenómina).
  // «Por revisar» y «Listos» filtran con el mismo filtro de siempre (`filtro`); otro clic en el activo lo quita.
  const elegirFiltro = (key) => { setFiltro(filtro === key ? "all" : key); setExpandido(null); };
  const segmentos = [
    { id: "review", label: "Por revisar", n: porRevisar, color: "#f97316", activo: filtro === "review", onClick: () => elegirFiltro("review") },
    { id: "ready", label: "Listos para prenómina", n: listos, color: "#22c55e", activo: filtro === "ready", onClick: () => elegirFiltro("ready") },
    { id: "incidencias", label: "Incidencias totales", n: totalIncidencias, color: "#8b5cf6", enBarra: false },
  ];

  return (
    <>
      {relojDe ? <RelojDiaDialog registro={relojDe} onCerrar={() => setRelojDe(null)} onGuardado={() => cargar()} /> : null}
    <div className="space-y-5" data-vista="lista-incidencias" data-estilo="adamia">
      <EncabezadoPagina
        ruta={[{ texto: "Asistencia" }, { texto: "Centro de incidencias" }]}
        titulo="Centro de incidencias"
        descripcion="Revisa, corrige y resuelve incidencias antes de preparar la prenómina."
        acciones={(
          <Button
            type="button"
            disabled={totalIncidencias > 0 || cargando}
            onClick={() =>
              enqueueSnackbar("Periodo listo para preparar prenómina.", {
                variant: "success",
              })
            }
            className="rounded-xl"
            title={
              totalIncidencias > 0
                ? `Hay ${totalIncidencias} incidencia(s) pendientes`
                : "Periodo listo"
            }
          >
            Preparar prenómina
            <ChevronRight aria-hidden="true" />
          </Button>
        )}
      />

      <ResumenFranja
        cifra={empleados.length}
        etiqueta={<>Empleados<br />del periodo</>}
        segmentos={segmentos}
        cargando={cargando}
      >
        <button type="button" onClick={() => { setFiltro("all"); setExpandido(null); }} aria-pressed={filtro === "all"} data-franja-todos
          className={`inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors ${filtro === "all" ? "text-brand shadow-[0_1.5px_0_0_#2563eb]" : "text-gray-600 hover:text-gray-900"}`}>
          Todos <b className="font-bold tabular-nums text-gray-900">{empleados.length}</b>
        </button>
      </ResumenFranja>

      <div role="search" aria-label="Filtros de incidencias" className={FILA_FILTROS} data-filtros-incidencias>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar empleado, departamento o unidad</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar empleado..."
            className={BUSCADOR_CAMPO}
          />
        </label>

        <div className="relative">
          <Button
            type="button"
            variant="outline"
            onClick={() => setPeriodoOpen((v) => !v)}
            className={BOTON_FILTRO}
            data-filtro="periodo"
          >
            <CalendarDays className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {etiquetaPeriodo(desde, hasta)}
            <ChevronDown className="ml-1 h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
          </Button>

          {periodoOpen && (
            <div className="absolute left-0 top-11 z-50 w-[310px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => aplicarPreset("q1")}>
                  1ª quincena
                </Button>
                <Button variant="outline" onClick={() => aplicarPreset("q2")}>
                  2ª quincena
                </Button>
                <Button variant="outline" onClick={() => aplicarPreset("month")}>
                  Este mes
                </Button>
                <Button variant="outline" onClick={() => aplicarPreset("7d")}>
                  Últimos 7 días
                </Button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="text-[13px] font-semibold text-slate-500">
                  Desde
                  <Input
                    type="date"
                    value={desde}
                    onChange={(e) => setDesde(e.target.value)}
                    className="mt-1"
                  />
                </label>
                <label className="text-[13px] font-semibold text-slate-500">
                  Hasta
                  <Input
                    type="date"
                    value={hasta}
                    min={desde}
                    onChange={(e) => setHasta(e.target.value)}
                    className="mt-1"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {unidadOptions.length > 1 && (
          <div className="min-w-[220px] [&_button]:h-9 [&_button]:w-full [&_button]:rounded-xl [&_button]:border-gray-200 [&_button]:font-semibold [&_button]:text-gray-700">
            <Combobox
              options={[
                { value: "all", label: "Todas las unidades" },
                ...unidadOptions,
              ]}
              value={unidadActiva}
              onChange={(value) => setUnidadActiva(value || "all")}
              placeholder="Unidad de negocio"
            />
          </div>
        )}

        {/* Antes, botones-chip (Todos, Revisar, Faltas…): el mismo filtro `filtro` en un select. */}
        <Select value={filtro} onValueChange={(v) => { setFiltro(v); setExpandido(null); }}>
          <SelectTrigger className={cn(SELECT_FILTRO, filtro !== "all" && "border-blue-300 text-[#1d4ed8]")} aria-label="Mostrar" data-filtro="tipo">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {filtros.map(([key, label]) => (
              <SelectItem key={key} value={key}>{key === "all" ? "Todos los empleados" : label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button variant="ghost" onClick={limpiar} className={BOTON_LIMPIAR} data-accion="limpiar">
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Limpiar
        </Button>
      </div>

      <section className={TARJETA_TABLA} aria-label="Incidencias por empleado" data-tabla-incidencias>
        <BarraTabla
          page={paginaSegura}
          limit={limit}
          total={visibles.length}
          onPageChange={setPage}
          onLimitChange={setLimit}
          izquierda={(
            <>
              <Button
                variant="outline"
                onClick={exportarExcel}
                disabled={cargando || !visibles.length}
                className={BOTON_BARRA}
                data-accion="exportar"
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" aria-hidden="true" />
                {seleccionados.size > 0 ? "Exportar selección" : "Exportar Excel"}
              </Button>
              {seleccionados.size > 0 && (
                <>
                  <span className="text-[13px] font-semibold text-slate-700" data-seleccionados>
                    {seleccionados.size} empleado
                    {seleccionados.size === 1 ? "" : "s"} seleccionado
                    {seleccionados.size === 1 ? "" : "s"}
                  </span>
                  <Button
                    variant="outline"
                    disabled={autorizandoMasivo}
                    onClick={autorizarHorasExtraSeleccionados}
                    className={BOTON_BARRA}
                  >
                    {autorizandoMasivo ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Clock3 className="mr-2 h-4 w-4" />
                    )}
                    Autorizar H. extra
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => setSeleccionados(new Set())}
                    className={BOTON_LIMPIAR}
                  >
                    Cancelar selección
                  </Button>
                </>
              )}
            </>
          )}
        />

        {error ? (
          <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] font-medium text-rose-700">
            {error}
          </div>
        ) : cargando ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            Analizando incidencias del periodo…
          </div>
        ) : visibles.length === 0 ? (
          <div className={SIN_DATOS}>
            <div className="font-semibold text-slate-700">
              No hay registros para este filtro
            </div>
            <div className="mt-1">
              Cambia los filtros o selecciona otro periodo.
            </div>
          </div>
        ) : (
          <div className={DESPLAZA_TABLA}>
            <table className="w-full border-collapse" data-tabla-incidencias-estandar>
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>
                    <span className="flex items-center">
                      <input
                        type="checkbox"
                        checked={todasSeleccionadas}
                        onChange={toggleTodos}
                        className="mr-2.5 h-4 w-4 cursor-pointer accent-blue-600"
                        aria-label="Seleccionar todos"
                      />
                      Empleado
                    </span>
                  </th>
                  <th scope="col" className={TH}>Departamento</th>
                  <th scope="col" className={TH}>Unidad</th>
                  <th scope="col" className={`${TH} text-center`}>Días</th>
                  <th scope="col" className={`${TH} text-center`}>Faltas</th>
                  <th scope="col" className={`${TH} text-center`}>Retardos</th>
                  <th scope="col" className={`${TH} text-center`}>H. extra</th>
                  <th scope="col" className={`${TH} text-center`}>Vacaciones</th>
                  <th scope="col" className={`${TH} text-center`}>Permisos</th>
                  <th scope="col" className={`${TH} text-center`}>Festivos</th>
                  <th scope="col" className={`${TH} text-center`}>Incidencias</th>
                  <th scope="col" className={TH}>Estado</th>
                  <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {visiblesPagina.map((emp) => {
                  const open = expandido === emp.key;
                  return (
                    <Fragment key={emp.key}>
                      <tr
                        key={emp.key}
                        data-empleado-incidencias={emp.key}
                        aria-expanded={open}
                        className={`${FILA_CLIC} ${open ? "bg-blue-50/40 [&>td]:bg-blue-50/40" : ""}`}
                        onClick={(e) => { if (!e.target.closest("button,input,a,label")) alternar(emp); }}
                      >
                        <td className={CELDA_NOMBRE}>
                          <span className="flex items-center">
                            <input
                              type="checkbox"
                              checked={seleccionados.has(emp.key)}
                              onChange={() => toggleSeleccion(emp.key)}
                              className="mr-2.5 h-4 w-4 cursor-pointer accent-blue-600"
                              aria-label={`Seleccionar ${emp.nombre}`}
                            />
                            <button
                              type="button"
                              onClick={() => alternar(emp)}
                              className="inline-flex items-center gap-1.5 text-left font-semibold text-slate-800 hover:text-[#2563eb]"
                            >
                              {open ? (
                                <ChevronDown className="h-4 w-4 shrink-0 text-[#2563eb]" aria-hidden="true" />
                              ) : (
                                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                              )}
                              {emp.nombre}
                            </button>
                          </span>
                        </td>
                        <td>{emp.departamento || <span className={VACIO}>—</span>}</td>
                        <td>{emp.unidad || <span className={VACIO}>—</span>}</td>
                        <td className="text-center">{emp.dias}</td>
                        <td className={`text-center ${emp.faltas ? "font-semibold text-rose-600" : "text-slate-400"}`}>
                          {emp.faltas}
                        </td>
                        <td className={`text-center ${emp.retardos ? "font-semibold text-orange-600" : "text-slate-400"}`}>
                          {emp.retardos}
                        </td>
                        <td className={`text-center ${emp.minutosExtra ? "font-semibold text-blue-600" : "text-slate-400"}`}>
                          {formatearMinutos(emp.minutosExtra)}
                        </td>
                        <td className="text-center">{emp.vacaciones}</td>
                        <td className="text-center">{emp.permisos}</td>
                        <td className="text-center">{emp.festivos}</td>
                        <td className={`text-center ${emp.incidencias.length ? "font-semibold text-violet-700" : "text-slate-400"}`}>
                          {emp.incidencias.length}
                        </td>
                        <td>
                          <span className={etiqueta(tonoEstado(emp.estado))} data-estado-incidencias={emp.estado}>
                            {textoEstado(emp.estado)}
                          </span>
                        </td>
                        <td className={CELDA_ACCIONES}>
                          <AccionesFila acciones={[
                            { accion: "ver", etiqueta: open ? "Ocultar incidencias" : "Ver incidencias", onClick: () => alternar(emp) },
                            {
                              accion: "asistencias", etiqueta: "Abrir en Asistencias", Icono: ExternalLink,
                              disabled: !emp.incidencias.length,
                              onClick: () => { const primera = emp.incidencias[0]; if (primera) abrirAsistencia(primera); },
                            },
                          ]} />
                        </td>
                      </tr>

                      {open && (
                        <tr key={`${emp.key}-detalle`}>
                          <td
                            colSpan={13}
                            className="border-b border-slate-200 bg-slate-50/75 p-0"
                          >
                            <div className="border-l-4 border-blue-600 p-4">
                              <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                  <div className="text-[15px] font-bold text-slate-900">
                                    Incidencias de <NombreEmpleado id={emp.idEmpleado}>{emp.nombre}</NombreEmpleado>
                                  </div>
                                  <div className="text-[13px] text-slate-500">
                                    Corrige horarios directamente. Los cambios se guardan en Asistencias y quedan marcados como corrección.
                                  </div>
                                </div>
                                <Button
                                  variant="outline"
                                  className="h-9 rounded-xl border-slate-200 bg-white text-[13px]"
                                  onClick={() => {
                                    const primera = emp.incidencias[0];
                                    if (primera) abrirAsistencia(primera);
                                  }}
                                  disabled={!emp.incidencias.length}
                                >
                                  <ExternalLink className="mr-2 h-4 w-4" />
                                  Abrir en Asistencias
                                </Button>
                              </div>

                              {emp.incidencias.length === 0 ? (
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-semibold text-emerald-800">
                                  Este empleado no tiene incidencias pendientes en el periodo.
                                </div>
                              ) : (
                                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                                  {/* Mismas columnas en todas las filas: los títulos van una vez arriba (en pantallas anchas). */}
                                  <div className="hidden gap-3 border-b border-slate-100 bg-slate-50 px-3 py-2 text-[12.5px] font-semibold text-slate-500 xl:grid xl:grid-cols-[112px_96px_118px_132px_132px_minmax(0,1fr)_352px]" aria-hidden>
                                    <span>Fecha</span><span>Incidencia</span><span>Horario</span><span>Entrada</span><span>Salida</span><span>Nota</span><span className="text-right">Acciones</span>
                                  </div>
                                  {emp.incidencias.map((inc) => {
                                    const registro = inc.registro;
                                    const draft = draftDe(registro, inc.tz);
                                    const fecha = inc.fecha
                                      ? dayjs(inc.fecha).format("DD MMM YYYY")
                                      : "-";
                                    const conMotivo = inc.accion === "corregir" && pideMotivo(registro, inc.tz);
                                    return (
                                      <Fragment key={inc.key}>
                                      <div
                                        className={`grid grid-cols-2 gap-3 p-3 sm:grid-cols-4 xl:items-center xl:grid-cols-[112px_96px_118px_132px_132px_minmax(0,1fr)_352px] ${conMotivo ? "" : "border-b border-slate-100 last:border-0"}`}
                                      >
                                        <div>
                                          <div className="text-[12px] font-semibold text-slate-400 xl:hidden">
                                            Fecha
                                          </div>
                                          <div className="mt-1 whitespace-nowrap text-[13px] font-bold text-slate-800 xl:mt-0">
                                            {fecha}
                                          </div>
                                        </div>

                                        <div>
                                          <span className={etiqueta(estiloIncidencia(inc.tipo))}>
                                            {inc.tipo}
                                          </span>
                                        </div>

                                        <div className="text-[11px] font-semibold text-slate-500">
                                          <span className="xl:hidden">Horario</span>
                                          <div className="mt-1 flex h-9 items-center whitespace-nowrap text-[13px] font-semibold tabular-nums text-slate-700 xl:mt-0">
                                            {String(registro.hora_entrada_programada || "—").slice(0, 5)}
                                            <span className="mx-1 text-slate-300">–</span>
                                            {String(registro.hora_salida_programada || "—").slice(0, 5)}
                                          </div>
                                        </div>
                                          <label className={`text-[11px] font-semibold text-slate-500 `}>
                                            <span className="xl:sr-only">Entrada</span>
                                            <Input
                                              type="time"
                                              value={draft.entrada}
                                              onChange={(e) =>
                                                setDraft(
                                                  registro,
                                                  "entrada",
                                                  e.target.value,
                                                  inc.tz,
                                                )
                                              }
                                              className="mt-1 h-9 rounded-lg border-slate-200 bg-white text-[13px] font-semibold tabular-nums xl:mt-0"
                                            />
                                          </label>
                                          <label className={`text-[11px] font-semibold text-slate-500 `}>
                                            <span className="xl:sr-only">Salida</span>
                                            <Input
                                              type="time"
                                              value={draft.salida}
                                              onChange={(e) =>
                                                setDraft(
                                                  registro,
                                                  "salida",
                                                  e.target.value,
                                                  inc.tz,
                                                )
                                              }
                                              className="mt-1 h-9 rounded-lg border-slate-200 bg-white text-[13px] font-semibold tabular-nums xl:mt-0"
                                            />
                                          </label>
                                          <label className={`text-[11px] font-semibold text-slate-500 col-span-2 sm:col-span-1`}>
                                            <span className="xl:sr-only">Nota</span>
                                            <Input
                                              value={draft.notas}
                                              onChange={(e) =>
                                                setDraft(
                                                  registro,
                                                  "notas",
                                                  e.target.value,
                                                  inc.tz,
                                                )
                                              }
                                              placeholder={inc.detalle}
                                              title={inc.detalle}
                                              className="mt-1 h-9 rounded-lg border-slate-200 bg-white text-[13px] xl:mt-0"
                                            />
                                          </label>

                                        <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-4 xl:col-span-1 xl:flex-nowrap xl:justify-end">
                                          {inc.tipo === "H. extra" && (
                                            <Button
                                              type="button"
                                              variant="outline"
                                              disabled={guardandoId === registro.id}
                                              onClick={() => autorizarExtra(inc)}
                                              aria-label="Autorizar horas extra"
                                              className="h-9 rounded-lg border-blue-200 bg-white px-3 text-[13px] text-blue-700"
                                            >
                                              <Clock3 className="mr-1.5 h-4 w-4" />
                                              Autorizar
                                            </Button>
                                          )}
                                          {inc.tipo === "H. extra" && (
                                            <Button
                                              type="button"
                                              variant="outline"
                                              disabled={hx.guardando}
                                              onClick={() => noAutorizarExtra(inc)}
                                              title="La salida pagada queda a la hora del horario; la checada del reloj se conserva"
                                              className="h-9 rounded-lg border-rose-200 bg-white px-3 text-[13px] text-rose-700"
                                            >
                                              No autorizar
                                            </Button>
                                          )}
                                          {inc.accion === "corregir" && (
                                            <Button
                                              type="button"
                                              disabled={guardandoId === registro.id}
                                              onClick={() =>
                                                guardarCorreccion(registro, inc.tz)
                                              }
                                              className="h-9 rounded-lg px-3 text-[13px]"
                                            >
                                              {guardandoId === registro.id ? (
                                                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                                              ) : (
                                                <Save className="mr-1.5 h-4 w-4" />
                                              )}
                                              Guardar
                                            </Button>
                                          )}
                                          <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => abrirAsistencia(inc)}
                                            className="h-9 rounded-lg border-slate-200 bg-white px-3 text-[13px]"
                                          >
                                            <ExternalLink className="mr-1.5 h-4 w-4" />
                                            Revisar
                                          </Button>
                                        </div>
                                      </div>
                                      {conMotivo ? (
                                        // Fuera de la cuadrícula: las columnas de todas las filas siguen alineadas.
                                        <div data-motivo-incidencia className="border-b border-slate-100 bg-amber-50/40 px-3 pb-3 pt-1 last:border-0">
                                          <CampoMotivo
                                            nombre={nombreCompleto(registro)}
                                            valor={motivos[String(registro.id)] ?? ""}
                                            onCambio={(t) => ponerMotivo(registro, t)}
                                            error={erroresMotivo[String(registro.id)] ?? ""}
                                            disabled={guardandoId === registro.id}
                                            className="max-w-3xl"
                                          />
                                        </div>
                                      ) : null}
                                      </Fragment>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="border-t border-slate-100 pt-5" data-como-incidencia>
        <h2 className="text-[15px] font-bold text-slate-900">
          Cómo determina ADAMIA una incidencia
        </h2>
        <p className="mt-1 text-[13px] leading-5 text-slate-500">
          Actualmente se detectan faltas, retardos, entradas o salidas incompletas,
          horas extra aún no autorizadas y checadas que coinciden con vacaciones.
          Permisos, vacaciones y festivos se muestran como contexto del periodo, no
          como incidencia por sí solos.
        </p>
      </section>
    </div>
    </>
  );
}
