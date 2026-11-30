"use client";

import { memo, useCallback, useState, useMemo, useEffect, useRef } from "react";
import {
  Search,
  ChevronUp,
  ChevronDown,
  Plus,
  ListFilter,
  Download,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/context/AuthContext";
import MobileFiltersDrawer from "./MobileFiltersDrawer";
import MobileEmpleadoDetalle from "./MobileEmpleadoDetalle";
import EtiquetaPermisoHoras from "./EtiquetaPermisoHoras";
import { estadoHorasExtra } from "@/lib/asistencia/horasExtra.mjs";
import { permisoFila } from "@/lib/asistencia/tiposGoce.mjs";
import { estadoMotivo } from "@/lib/asistencia/quePasoMotivo.mjs";
import { actaFila } from "@/lib/actasEstatus.mjs";
import { formatearMinutos, sinSalidaAComer } from "@/lib/asistencia/jornada.mjs";
import ClockNavigation from '@/components/Clock/ClockNavigation';
import LocalClockCaptures from '@/components/Clock/LocalClockCaptures';
import { ArrowLeft, ArrowRight } from "lucide-react";
import { hora12 } from "@/lib/hora12.mjs";
import { SIN_PORCENTAJE, aplanarArbol, armarArbol, rutasDelNivel, textoPorcentaje, textoRegistros } from "@/lib/asistencia/agruparNiveles.mjs";
import { BarraPlegado, HojaAgruparNiveles, resumenNiveles } from "./AgruparNiveles";
import { Avatar, PUNTO_GRUPO, TONO_GRUPO } from "@/app/panel/monitor/comunes";

dayjs.extend(utc);
dayjs.extend(timezone);

const DB_TZ = "America/Mexico_City";

const MESES_ES = [
  "ENERO",
  "FEBRERO",
  "MARZO",
  "ABRIL",
  "MAYO",
  "JUNIO",
  "JULIO",
  "AGOSTO",
  "SEPTIEMBRE",
  "OCTUBRE",
  "NOVIEMBRE",
  "DICIEMBRE",
];
const DIAS_ES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];


function getInitials(nombre = "", apellido = "") {
  return `${nombre[0] || ""}${apellido[0] || ""}`.toUpperCase();
}

const TABS = [
  { key: "all", label: "Todos", dotClass: null },
  { key: "Presente", label: "Presentes", dotClass: "bg-green-500" },
  { key: "Tardanza", label: "Tarde", dotClass: "bg-amber-500" },
  // { key: "Pendiente", label: "Pendiente", dotClass: "bg-slate-400" },
  { key: "Ausente", label: "Ausente", dotClass: "bg-red-500" },
  { key: "extra", label: "H. extra", dotClass: "bg-brand-accent" },
];

// Mismo cálculo que escritorio: lo que manda el servidor (regla diaria: trabajado del día − su jornada).
const infoExtra = (r) => estadoHorasExtra(r, r.zona_horaria || DB_TZ);
const tieneExtra = (r) => infoExtra(r).estado !== "sin";

const GRUPO_CONFIG = {
  Presente: {
    label: "PRESENTES",
    dotClass: "bg-green-500",
    badgeClass: "bg-green-600",
  },
  Tardanza: {
    label: "TARDANZAS",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-500",
  },
  Pendiente: {
    label: "PENDIENTES",
    dotClass: "bg-slate-400",
    badgeClass: "bg-slate-400",
  },
  Ausente: {
    label: "AUSENTES",
    dotClass: "bg-red-500",
    badgeClass: "bg-red-600",
  },
};

// memo: con 200 personas, cada render del padre (llegada de datos, abrir filtros, escribir en el buscador) volvía a
// pintar todas las tarjetas (cada una con dayjs.tz). Solo se repinta la tarjeta cuyo registro cambió.
// grupoMonitor (30/11/2026): con «Agrupar por niveles» el círculo de iniciales va como en el Monitor (color de su grupo si
// se agrupa por «Situación de hoy», gris neutro con otros campos); undefined = el cuadro azul de siempre.
const EmpleadoCard = memo(function EmpleadoCard({ registro, index, totalCount, onClick, grupoMonitor = undefined }) {
  const nombreCompleto = [
    registro.nombre,
    registro.apellido_paterno,
    registro.apellido_materno,
  ]
    .filter(Boolean)
    .join(" ");

  const initials = getInitials(registro.nombre, registro.apellido_paterno);
  const empresa =
    registro.unidad_negocio ||
    registro.sucursal ||
    registro.empresa_nombre ||
    "";

  const entradaFmt = registro.entrada
    ? hora12(dayjs.tz(registro.entrada, DB_TZ))
    : null;
  const salidaFmt = registro.salida
    ? hora12(dayjs.tz(registro.salida, DB_TZ))
    : null;

  const esTarde = registro.estadoAsistencia === "Tardanza";
  const extra = infoExtra(registro);
  // «⌚ Entrada tarde · Visita al médico · 2 h · las repone» / «📝 Inasistencia · Permiso personal · sin goce».
  const linea = estadoMotivo(registro, null, { ley: false });
  const permiso = linea ? null : permisoFila(registro);
  const acta = actaFila(registro);

  return (
    <button
      onClick={() => onClick(registro, index)}
      className="w-[calc(100%-1.5rem)] mx-3 my-1.5 min-h-[64px] flex items-center gap-3 px-3.5 py-3 bg-white rounded-2xl border border-gray-100 shadow-sm hover:bg-gray-50/60 active:bg-gray-50 text-left transition-colors"
    >
      {/* Avatar */}
      {grupoMonitor !== undefined ? (
        <Avatar registro={registro} tono={TONO_GRUPO[grupoMonitor] ?? "neutro"} data-avatar-grupo={grupoMonitor ?? "neutro"} className="size-10 text-[13px]" />
      ) : (
        <div className="w-10 h-10 rounded-xl bg-brand flex items-center justify-center text-sm font-bold text-white shrink-0">
          {initials}
        </div>
      )}

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 text-sm truncate leading-tight">
          {nombreCompleto}
        </p>
        <p className="text-xs text-gray-400 truncate mt-0.5">
          {registro.departamento}
          {empresa ? ` · ${empresa}` : ""}
        </p>
        {extra.estado === "pendiente" && (
          <p className="mt-0.5 truncate text-[11px] font-semibold text-orange-700">
            {formatearMinutos(extra.minutos)} extra por autorizar
          </p>
        )}
        {sinSalidaAComer(registro) && (
          <p className="mt-0.5 truncate text-[11px] font-semibold text-amber-700">⚠ No marcó salida a comer</p>
        )}
        {registro.permiso_horas && <EtiquetaPermisoHoras permiso={registro.permiso_horas} className="mt-1" />}
        {linea ? <p data-permiso-movil className="mt-0.5 whitespace-normal break-words text-[12px] font-medium leading-snug text-slate-700">{linea}</p> : null}
        {permiso ? (
          <p data-permiso-movil className="mt-0.5 whitespace-normal break-words text-[12px] leading-snug text-slate-500">
            {permiso.tipo ? <span className="font-medium text-slate-700">{permiso.tipo}</span> : null}
            {permiso.tipo && permiso.detalle ? " · " : ""}{permiso.detalle}
          </p>
        ) : null}
        {acta ? <p data-acta-movil className="mt-0.5 text-[12px] font-medium text-blue-700">{acta.texto}</p> : null}
      </div>

      {/* Times */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* IN badge */}
        {entradaFmt ? (
          <div
            className={cn(
              "flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border",
              esTarde
                ? "text-amber-700 bg-amber-50 border-amber-200"
                : "text-green-700 bg-green-50 border-green-200",
            )}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            <span className="font-semibold tabular-nums">{entradaFmt}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 text-[11px] font-semibold text-gray-300 px-2.5 py-1 rounded-full border border-dashed border-gray-200">
            <span className="text-[9px] font-bold opacity-70">IN</span>
            <span>—</span>
          </div>
        )}

        {/* OUT badge */}
        {salidaFmt ? (
          <div className="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border text-violet-700 bg-violet-50 border-violet-200">
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            <span className="font-semibold tabular-nums">{salidaFmt}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 text-[11px] font-semibold text-gray-300 px-2.5 py-1">
            <span className="text-[9px] font-bold opacity-70">OUT</span>
            <span>—</span>
          </div>
        )}
      </div>
    </button>
  );
});

const GrupoSection = memo(function GrupoSection({
  estado,
  registros,
  allRegistros,
  totalCount,
  totalFromStats,
  onEmpleadoClick,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const config = GRUPO_CONFIG[estado] || GRUPO_CONFIG.Pendiente;

  if (registros.length === 0) return null;

  return (
    <div>
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="w-full min-h-[44px] flex items-center justify-between px-4 py-2.5 bg-gray-50/95 backdrop-blur-sm sticky top-0 z-10"
      >
        <div className="flex items-center gap-2">
          <span className={cn("w-2 h-2 rounded-full", config.dotClass)} />
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
            {config.label}
          </span>
          <span className="text-xs font-extrabold text-brand tabular-nums">
            {totalFromStats ?? registros.length}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[11px] text-gray-400 font-medium">
          {collapsed ? "Expandir" : "Contraer"}
          {collapsed ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5" />
          )}
        </div>
      </button>
      {!collapsed &&
        registros.map((reg, i) => {
          const globalIndex = allRegistros.findIndex((r) => r.id === reg.id);
          return (
            <EmpleadoCard
              key={reg.id ?? i}
              registro={reg}
              index={globalIndex >= 0 ? globalIndex : i}
              totalCount={totalCount}
              onClick={onEmpleadoClick}
            />
          );
        })}
    </div>
  );
});

// Filtro de los chips (Todos, Presentes, Tarde…), en pantalla, sin pedir nada al servidor.
function filtrarPorTab(registros, tab) {
  if (tab === "all") return registros;
  if (tab === "extra") return registros.filter(tieneExtra);
  if (tab === "Pendiente") return registros.filter((r) => !r.estadoAsistencia || r.estadoAsistencia === "Pendiente");
  return registros.filter((r) => r.estadoAsistencia === tab);
}

// (30/11/2026) «Agrupar por niveles» en celular: encabezados con sangría por nivel que se pliegan, el número de registros
// y el % de asistencia del grupo; dentro, las mismas tarjetas de siempre. Reglas en lib/asistencia/agruparNiveles.mjs.
function GruposPorNiveles({ filas, niveles, onEmpleadoClick }) {
  const arbol = useMemo(() => armarArbol(filas, niveles), [filas, niveles]);
  const [plegados, setPlegados] = useState(() => new Set());
  const clave = niveles.join(">");
  useEffect(() => { setPlegados(new Set()); }, [clave]);
  const renglones = useMemo(() => aplanarArbol(arbol, plegados), [arbol, plegados]);
  const alternar = (ruta) => setPlegados((prev) => {
    const s = new Set(prev);
    if (s.has(ruta)) s.delete(ruta); else s.add(ruta);
    return s;
  });
  return (
    <div data-grupos-movil>
      <BarraPlegado className="px-4 py-2" niveles={niveles}
        onPlegarHasta={(nivel) => setPlegados(rutasDelNivel(arbol, nivel))} onDesplegar={() => setPlegados(new Set())} />
      {renglones.map((r, i) => (r.tipo === "fila" ? (
        <div key={`f-${r.fila.id ?? i}`} style={{ paddingLeft: `${(r.nivel - 1) * 12}px` }}>
          <EmpleadoCard registro={r.fila} index={i} totalCount={filas.length} onClick={onEmpleadoClick} grupoMonitor={r.grupoMonitor} />
        </div>
      ) : (
        <button key={r.grupo.ruta} type="button" data-grupo={r.grupo.etiqueta} data-nivel={r.grupo.nivel}
          aria-expanded={!r.plegado} onClick={() => alternar(r.grupo.ruta)}
          style={{ paddingLeft: `${16 + r.grupo.nivel * 12}px` }}
          className={cn("flex min-h-12 w-full items-center gap-2 border-b border-gray-100 py-2 pr-4 text-left",
            r.grupo.nivel === 0 ? "bg-slate-100" : "bg-gray-50")}>
          <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-gray-500 transition-transform", r.plegado && "-rotate-90")} />
          {r.grupoMonitor ? <span aria-hidden="true" data-punto-grupo={r.grupoMonitor} className={cn("size-2.5 shrink-0 rounded-full", PUNTO_GRUPO[r.grupoMonitor])} /> : null}
          <span className="min-w-0 flex-1">
            <span className={cn("block break-words text-[15px] text-gray-900", r.grupo.nivel === 0 ? "font-bold" : "font-semibold")}>
              {r.grupo.etiqueta}
            </span>
            <span className="block text-[14px] text-gray-600" data-grupo-cuenta>
              {textoRegistros(r.grupo.total)}
              {SIN_PORCENTAJE.has(r.grupo.campo) ? "" : ` · ${textoPorcentaje(r.grupo.porcentaje)}`}
            </span>
          </span>
        </button>
      )))}
    </div>
  );
}

export default function MobileAsistenciaView({
  localEvents = [],
  registros = [],
  data,
  mutate,
  fechaInicio,
  fechaFin,
  setFechaInicio,
  setFechaFin,
  filtroEmpleado,
  setFiltroEmpleado,
  filtroEstadoAsistencia,
  setFiltroEstadoAsistencia,
  filtroDepartamento,
  setFiltroDepartamento,
  soloPresentes,
  setSoloPresentes,
  page,
  setPage,
  limit,
  setLimit,
  empresaActiva,
  departamentos,
  abrirFormulario,
  isLoading,
  onResetFilters,
  // (30/11/2026) Agrupar por niveles: la elección, cómo cambiarla y TODO el periodo (las páginas de 500 no bastan).
  niveles = [],
  onNiveles = null,
  esHoy = false,
  filasPeriodo = null,
  periodoEstado = "completo",
}) {
  const [activeTab, setActiveTab] = useState("all");
  const [showAgrupar, setShowAgrupar] = useState(false);
  const agrupando = niveles.length > 0;
  const [showFilters, setShowFilters] = useState(false);
  const [selectedEmpleado, setSelectedEmpleado] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showDetalle, setShowDetalle] = useState(false);
  // (27/11/2026) Se quitó «lastUpdated»: no se mostraba en ningún lado y su efecto repintaba toda la lista cada vez
  // que llegaban datos.

  const today = dayjs().tz(DB_TZ).format("YYYY-MM-DD");
  const isToday = fechaInicio === today && fechaFin === today;
  const isSingleDay = fechaInicio === fechaFin;

  // Date header
  const fechaObj = fechaInicio
    ? dayjs.tz(fechaInicio, DB_TZ)
    : dayjs().tz(DB_TZ);
  const fechaFinObj = fechaFin ? dayjs.tz(fechaFin, DB_TZ) : dayjs().tz(DB_TZ);
  const diaNumero = fechaObj.date();
  const mesNombre = MESES_ES[fechaObj.month()];
  const año = fechaObj.year();
  const diaNombre = DIAS_ES[fechaObj.day()];
  // Range display helpers
  const startYear = fechaObj.year();
  const endYear = fechaFinObj.year();
  const rangoLabel =
    `${fechaObj.date()} ${MESES_ES[fechaObj.month()].slice(0, 3)}${
      startYear !== endYear ? ` ${startYear}` : ""
    } — ` +
    `${fechaFinObj.date()} ${MESES_ES[fechaFinObj.month()].slice(
      0,
      3,
    )} ${endYear}`;

  const handlePrevDay = () => {
    if (!isSingleDay) return;
    const prev = dayjs(fechaInicio).subtract(1, "day").format("YYYY-MM-DD");
    setFechaInicio(prev);
    setFechaFin(prev);
    setPage(1);
  };

  const handleNextDay = () => {
    if (!isSingleDay) return;
    const next = dayjs(fechaInicio).add(1, "day").format("YYYY-MM-DD");
    setFechaInicio(next);
    setFechaFin(next);
    setPage(1);
  };

  const handleGoToToday = () => {
    setFechaInicio(today);
    setFechaFin(today);
    setFiltroEstadoAsistencia("");
    setFiltroDepartamento([]);
    setSoloPresentes(false);
    setPage(1);
  };

  // Stats
  const totalEmpleados = data?.total_empleados ?? 0;
  const totalPresentes = data?.total_presentes ?? 0;
  const totalTardanzas = data?.total_tardanzas ?? 0;
  const totalAusencias = data?.total_ausencias ?? 0;

  const progressPresentes =
    totalEmpleados > 0 ? (totalPresentes / totalEmpleados) * 100 : 0;
  const progressTarde =
    totalEmpleados > 0 ? (totalTardanzas / totalEmpleados) * 100 : 0;

  // Local tab filtering (client-side, no API call)
  const displayedRegistros = useMemo(() => filtrarPorTab(registros, activeTab), [registros, activeTab]);
  // Con niveles se agrupa todo el periodo (si no se pudo descargar, la página, con aviso).
  const filasAgrupar = useMemo(() => {
    if (!agrupando || periodoEstado === "cargando") return null;
    const base = periodoEstado === "completo" && Array.isArray(filasPeriodo) ? filasPeriodo : registros;
    return filtrarPorTab(base, activeTab);
  }, [agrupando, periodoEstado, filasPeriodo, registros, activeTab]);

  // Grouped when tab === "all"
  const grouped = useMemo(() => {
    if (activeTab !== "all" || agrupando) return null;
    return {
      Presente: registros.filter((r) => r.estadoAsistencia === "Presente"),
      Tardanza: registros.filter((r) => r.estadoAsistencia === "Tardanza"),
      Pendiente: registros.filter(
        (r) => !r.estadoAsistencia || r.estadoAsistencia === "Pendiente",
      ),
      Ausente: registros.filter((r) => r.estadoAsistencia === "Ausente"),
    };
  }, [registros, activeTab, agrupando]);

  // Tab counts — always from loaded registros so badges match what's visible in the list
  const tabCounts = useMemo(
    () => ({
      all: registros.length,
      Presente: registros.filter((r) => r.estadoAsistencia === "Presente")
        .length,
      Tardanza: registros.filter((r) => r.estadoAsistencia === "Tardanza")
        .length,
      Pendiente: registros.filter(
        (r) => !r.estadoAsistencia || r.estadoAsistencia === "Pendiente",
      ).length,
      Ausente: registros.filter((r) => r.estadoAsistencia === "Ausente").length,
      extra: registros.filter(tieneExtra).length,
    }),
    [registros],
  );

  // Active filter count for badge
  const activeFiltersCount = [
    filtroEstadoAsistencia,
    filtroDepartamento,
    soloPresentes,
    !isToday,
  ].filter(Boolean).length;

  // Estable (solo usa setters): así las tarjetas memoizadas no se repintan por recibir una función nueva.
  const handleEmpleadoClick = useCallback((registro, index) => {
    setSelectedEmpleado(registro);
    setSelectedIndex(index);
    setShowDetalle(true);
  }, []);

  // Pagination info
  const totalRegistros = data?.total ?? registros.length;
  const totalPages = limit > 0 ? Math.ceil(totalRegistros / limit) : 1;

  const isPast = fechaInicio < today;
  const isFuture = fechaInicio > today;

  return (
    <div className="flex flex-col h-full bg-gray-50 overflow-hidden">
      {/* ─── Header ─── */}
      <div className="bg-white px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 shrink-0">
        <div className="mb-3"><ClockNavigation companyId={empresaActiva} /></div>
        {/* Title row */}
        <div className="mb-3">
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900 leading-tight">
            Asistencia
          </h1>
          <div className="mt-1.5 h-0.5 w-12 rounded-full bg-brand" />
        </div>

        {/* Date navigator */}
        <div className="flex items-center justify-between gap-2">
          {isSingleDay ? (
            <>
              <button
                onClick={handlePrevDay}
                className="w-11 h-11 flex items-center justify-center rounded-xl border border-gray-100 bg-white text-gray-600 text-lg font-bold shadow-sm active:bg-gray-50 cursor-pointer shrink-0"
              >
                ‹
              </button>
              <div className="flex-1 min-h-[44px] rounded-xl border border-gray-100 bg-white shadow-sm px-3 flex items-center justify-between min-w-0">
                <div className="flex items-center py-2">
                  <span className="text-2xl font-extrabold tracking-tight text-gray-900 tabular-nums">
                    {diaNumero}
                  </span>
                  <div className="flex flex-col justify-start px-2 gap-0">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 text-left">
                      {mesNombre} {año}
                    </span>
                    <div className="font-semibold text-gray-900 text-left">
                      <span className="text-xs"> {diaNombre}</span>
                      {isToday && (
                        <span className="text-xs text-gray-400"> · Hoy</span>
                      )}
                    </div>
                  </div>
                </div>

                {!isToday && (
                  <button
                    onClick={handleGoToToday}
                    className="text-brand text-sm font-semibold flex items-center gap-1 cursor-pointer shrink-0 min-h-[44px]"
                  >
                    {isPast ? (
                      <>
                        Ir a hoy
                        <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        <ArrowLeft className="w-4 h-4" />
                        Ir a hoy
                      </>
                    )}
                  </button>
                )}

                {isToday && (
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-green-600 text-[10px] font-bold uppercase tracking-widest">
                      LIVE
                    </span>
                  </div>
                )}
              </div>
              <button
                onClick={handleNextDay}
                className="w-11 h-11 flex items-center justify-center rounded-xl border border-gray-100 bg-white text-gray-600 text-lg font-bold shadow-sm active:bg-gray-50 cursor-pointer shrink-0"
              >
                ›
              </button>
            </>
          ) : (
            <>
              <div className="flex-1 min-h-[44px] rounded-xl border border-gray-100 bg-white shadow-sm px-3 flex items-center justify-center">
                <span className="text-sm font-semibold text-gray-900 tabular-nums">
                  {rangoLabel}
                </span>
              </div>
              <button
                onClick={handleGoToToday}
                className="text-xs font-semibold px-4 min-h-[44px] rounded-xl bg-brand text-white shadow-[0_8px_20px_rgba(37,99,235,0.32)] shrink-0 cursor-pointer active:opacity-90"
              >
                × Hoy
              </button>
            </>
          )}
        </div>

        {/* Stats + progress — solo en vista de un día */}
        {/* {isSingleDay && (
          <div className="bg-gray-900 py-3 rounded-2xl px-5 mt-2">
            <div className="flex justify-between mt-3 mb-2">
              <div className="text-center min-w-0 flex-1">
                <div className="flex items-center gap-1 justify-center mb-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
                  <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">
                    Presentes
                  </span>
                </div>
                <div className="text-2xl font-bold text-white leading-tight">
                  {totalPresentes}
                </div>
                <div className="text-[10px] text-white/40 mt-0.5">
                  {totalEmpleados > 0
                    ? `↑${Math.min(
                        100,
                        Math.round((totalPresentes / totalEmpleados) * 100),
                      )}%`
                    : "—"}
                </div>
              </div>
              <div className="text-center min-w-0 flex-1">
                <div className="flex items-center gap-1 justify-center mb-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">
                    Tarde
                  </span>
                </div>
                <div className="text-2xl font-bold text-white leading-tight">
                  {totalTardanzas}
                </div>
                <div className="text-[10px] text-white/40 mt-0.5">
                  tardanzas
                </div>
              </div>
              <div className="text-center min-w-0 flex-1">
                <div className="flex items-center gap-1 justify-center mb-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                  <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">
                    Pendiente
                  </span>
                </div>
                <div className="text-2xl font-bold text-white leading-tight">
                  {totalAusencias}
                </div>
                <div className="text-[10px] text-white/40 mt-0.5">
                  sin checar
                </div>
              </div>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden flex mt-1">
              <div
                className="h-full bg-green-400 transition-all duration-500"
                style={{ width: `${Math.min(100, progressPresentes)}%` }}
              />
              <div
                className="h-full bg-amber-400 transition-all duration-500"
                style={{ width: `${Math.min(100, progressTarde)}%` }}
              />
            </div>
          </div>
        )} */}
      </div>

      {/* ─── Search + Filter ─── */}
      <div className="px-4 py-3 bg-white shrink-0 flex items-center gap-2">
        <div className="flex-1 min-h-[44px] flex items-center gap-2 bg-white rounded-xl px-3 border border-gray-200 shadow-sm transition-shadow focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
          <Search className="w-4 h-4 text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder={`Buscar ${totalEmpleados || ""} empleados...`}
            value={filtroEmpleado}
            onChange={(e) => {
              setFiltroEmpleado(e.target.value);
              setPage(1);
            }}
            className="flex-1 h-full py-2.5 bg-transparent text-sm text-gray-900 placeholder:text-gray-400 outline-none min-w-0"
          />
          {filtroEmpleado && (
            <button
              onClick={() => {
                setFiltroEmpleado("");
                setPage(1);
              }}
              className="w-6 h-6 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 text-xs shrink-0"
            >
              ✕
            </button>
          )}
        </div>
        {onNiveles ? (
          <button
            type="button"
            onClick={() => setShowAgrupar(true)}
            aria-label={agrupando ? `Agrupar: ${resumenNiveles(niveles)}` : "Agrupar"}
            aria-pressed={agrupando}
            className={cn(
              "w-11 h-11 flex items-center justify-center rounded-xl border shrink-0",
              agrupando ? "border-brand bg-seleccion text-seleccion-texto" : "border-gray-200 bg-white text-gray-600",
            )}
          >
            <Layers className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : null}
        <button
          onClick={() => setShowFilters(true)}
          className="relative w-11 h-11 flex items-center justify-center bg-brand rounded-xl text-white shadow-[0_8px_20px_rgba(37,99,235,0.32)] shrink-0 active:opacity-90"
        >
          <ListFilter className="w-4 h-4" />
          {activeFiltersCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-white text-brand border border-brand/20 text-[10px] font-bold flex items-center justify-center shadow-sm">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {agrupando ? (
        <div className="flex shrink-0 items-center gap-2 bg-white px-4 pb-2" data-agrupado-movil>
          <button type="button" onClick={() => setShowAgrupar(true)}
            className="min-h-11 min-w-0 flex-1 rounded-full border border-gray-200 px-3.5 text-left text-[14px] font-semibold text-gray-700">
            <span className="block truncate">Agrupado: {resumenNiveles(niveles)}</span>
          </button>
          <button type="button" onClick={() => onNiveles([])}
            className="min-h-11 shrink-0 px-2 text-[14px] font-semibold text-brand">Quitar</button>
        </div>
      ) : null}

      {/* ─── Status tabs ─── */}
      <div className="bg-white border-b border-gray-100 shrink-0">
        <div className="flex overflow-x-auto scrollbar-hide px-4 gap-2 py-2">
          {TABS.map((tab) => {
            const count = tabCounts[tab.key] ?? 0;
            const isActive = activeTab === tab.key;

            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors shrink-0",
                  isActive
                    ? "bg-brand text-white shadow-[0_8px_20px_rgba(37,99,235,0.32)]"
                    : "text-gray-600 border border-gray-200 bg-white hover:bg-gray-50",
                )}
              >
                {tab.dotClass && (
                  <span
                    className={cn("w-1.5 h-1.5 rounded-full", tab.dotClass)}
                  />
                )}
                {tab.label}

                <span
                  className={cn(
                    "ml-0.5 rounded-full px-2 py-0.5 tabular-nums font-bold",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-gray-100 text-gray-500",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── List ─── */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-3 py-2"><LocalClockCaptures events={localEvents} /></div>
        {isLoading && registros.length === 0 && (
          <div className="flex flex-col gap-3 p-3">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="min-h-[64px] flex items-center gap-3 px-3.5 py-3 bg-white rounded-2xl border border-gray-100 shadow-sm animate-pulse"
              >
                <div className="w-10 h-10 rounded-xl bg-gray-100 shrink-0" />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="h-3 w-2/3 rounded-full bg-gray-100" />
                  <div className="h-2.5 w-1/2 rounded-full bg-gray-100/80" />
                </div>
                <div className="h-6 w-16 rounded-full bg-gray-100 shrink-0" />
              </div>
            ))}
          </div>
        )}

        {!isLoading && registros.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <div className="w-12 h-12 rounded-2xl border border-gray-100 bg-white shadow-sm flex items-center justify-center mb-3">
              <Search className="w-5 h-5 text-gray-300" />
            </div>
            <p className="text-sm font-semibold text-gray-500">Sin registros</p>
            <p className="text-xs mt-1">Intenta con otros filtros</p>
          </div>
        )}

        {agrupando ? (
          periodoEstado === "cargando" ? (
            <p className="px-4 py-10 text-center text-[15px] text-gray-500" data-cargando-periodo>Cargando todo el periodo para agrupar…</p>
          ) : (
            <>
              {periodoEstado === "error" ? (
                <p role="alert" className="mx-4 mt-2 rounded-xl bg-estado-aviso px-3 py-2 text-[14px] font-semibold text-estado-aviso-texto">
                  No se pudo cargar todo el periodo: los grupos solo cuentan esta página.
                </p>
              ) : null}
              <GruposPorNiveles filas={filasAgrupar ?? []} niveles={niveles} onEmpleadoClick={handleEmpleadoClick} />
            </>
          )
        ) : activeTab === "all" && grouped ? (
          <>
            <GrupoSection
              estado="Presente"
              registros={grouped.Presente}
              allRegistros={registros}
              totalCount={registros.length}
              onEmpleadoClick={handleEmpleadoClick}
            />
            <GrupoSection
              estado="Tardanza"
              registros={grouped.Tardanza}
              allRegistros={registros}
              totalCount={registros.length}
              onEmpleadoClick={handleEmpleadoClick}
            />
            <GrupoSection
              estado="Pendiente"
              registros={grouped.Pendiente}
              allRegistros={registros}
              totalCount={registros.length}
              onEmpleadoClick={handleEmpleadoClick}
            />
            <GrupoSection
              estado="Ausente"
              registros={grouped.Ausente}
              allRegistros={registros}
              totalCount={registros.length}
              onEmpleadoClick={handleEmpleadoClick}
            />
          </>
        ) : (
          displayedRegistros.map((reg, i) => (
            <EmpleadoCard
              key={reg.id ?? i}
              registro={reg}
              index={i}
              totalCount={displayedRegistros.length}
              onClick={handleEmpleadoClick}
            />
          ))
        )}

        {/* Spacer for bottom bar */}
        <div className="h-16" />
      </div>

      {/* ─── Bottom bar ─── */}
      <div className="shrink-0 bg-white border-t border-gray-100 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
        <div className="text-[11px] text-gray-400 leading-tight min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
            <span className="text-sm font-extrabold text-brand tabular-nums normal-case tracking-normal">
              {totalRegistros}
            </span>{" "}
            registros
          </span>
          {totalPages > 1 && (
            <div className="flex items-center gap-2 mt-1">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-full border border-gray-200 bg-white text-gray-600 font-semibold shadow-sm disabled:opacity-50"
              >
                Anterior
              </button>

              <span className="text-xs font-semibold text-gray-500 tabular-nums">
                Pág. {page} / {totalPages}
              </span>

              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-full border border-gray-200 bg-white text-gray-600 font-semibold shadow-sm disabled:opacity-50"
              >
                Siguiente
              </button>

              <button
                onClick={() => {
                  setPage(1);
                  setLimit(10000);
                }}
                className="text-brand font-semibold"
              >
                Ver todos
              </button>
            </div>
          )}
        </div>
        {abrirFormulario ? (
        <button
          onClick={abrirFormulario}
          className="flex items-center gap-1.5 bg-brand text-white text-xs font-semibold px-4 min-h-[44px] rounded-xl shadow-[0_8px_20px_rgba(37,99,235,0.32)] shrink-0 active:opacity-90"
        >
          <Plus className="w-3.5 h-3.5" />
          Masivo
        </button>
        ) : null}
      </div>

      {/* ─── Drawers ─── */}
      <MobileFiltersDrawer
        open={showFilters}
        onOpenChange={setShowFilters}
        fechaInicio={fechaInicio}
        fechaFin={fechaFin}
        setFechaInicio={setFechaInicio}
        setFechaFin={setFechaFin}
        filtroEstadoAsistencia={filtroEstadoAsistencia}
        setFiltroEstadoAsistencia={setFiltroEstadoAsistencia}
        filtroDepartamento={filtroDepartamento}
        setFiltroDepartamento={setFiltroDepartamento}
        soloPresentes={soloPresentes}
        setSoloPresentes={setSoloPresentes}
        setPage={setPage}
        data={data}
        departamentos={departamentos}
        onResetFilters={onResetFilters}
      />

      {onNiveles ? (
        <HojaAgruparNiveles open={showAgrupar} onOpenChange={setShowAgrupar} niveles={niveles} onChange={onNiveles} esHoy={esHoy} />
      ) : null}

      <MobileEmpleadoDetalle
        open={showDetalle}
        onOpenChange={setShowDetalle}
        registro={selectedEmpleado}
        currentIndex={selectedIndex}
        totalCount={registros.length}
        mutateAsistencia={mutate}
        idEmpresa={empresaActiva}
      />
    </div>
  );
}
