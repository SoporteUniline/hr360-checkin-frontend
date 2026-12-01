"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import EntradasSalidasDataContainer from "./EntradasSalidasDataContainer";
import AccesosRapidos from "@/components/AccesosRapidos";
import ClockNavigation from '@/components/Clock/ClockNavigation';
import { CalendarDays, ClockArrowUp, Layers, RotateCcw, Search } from "lucide-react";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import {
  BOTON_FILTRO, BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, FILA_FILTROS, SELECT_FILTRO,
} from "@/components/tabla/estandar/estilos";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import RangoFechasModal, {
  etiquetaDeRango,
} from "@/components/filtros/RangoFechasModal";
import VistasGuardadas from "@/components/tabla/VistasGuardadas";
import ColumnasSelector, {
  cargarColumnasGuardadas,
} from "@/components/tabla/ColumnasSelector";
import { COLUMNAS_ENTRADAS } from "./EntradasSalidasTable";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";

dayjs.extend(utc);
dayjs.extend(timezone);

const LS_COLUMNAS_ENTRADAS = "entradas-columnas-visibles";

export default function RegistroEntradasSalidas() {
  const searchParams = useSearchParams();
  const [empresaActiva, setEmpresaActiva] = useState(null);
  const idEmpresa = empresaActiva;
  // =========================
  // Filtro por fechas (desde/hasta)
  // - Retrocompatibilidad:
  //   - Si el rango es un solo día (desde === hasta) derivamos `fecha` para mantener
  //     el comportamiento anterior (tabla muestra solo horas y el título "del día").
  //   - Si es un rango real, `fecha` queda vacío y el backend filtra por `desde/hasta`.
  // =========================
  const today = dayjs().tz("America/Mexico_City").format("YYYY-MM-DD");
  const initialDate = searchParams.get("fecha") || today;
  const [desde, setDesde] = useState(initialDate);
  const [hasta, setHasta] = useState(initialDate);
  const [filtroNombre, setFiltroNombre] = useState(
    searchParams.get("empleado") || "",
  );
  // Filtros homologados Adamia: modal de rango de fechas + etiqueta del botón.
  const [rangoOpen, setRangoOpen] = useState(false);
  const [rangoEtiqueta, setRangoEtiqueta] = useState(() =>
    etiquetaDeRango(initialDate, initialDate),
  );
  // Agrupación y columnas visibles (patrón de Asistencias)
  const [agrupar, setAgrupar] = useState(null);
  const [visibleColumns, setVisibleColumns] = useState(null);

  // Las columnas guardadas se cargan en cliente (localStorage no existe en SSR)
  useEffect(() => {
    setVisibleColumns(
      cargarColumnasGuardadas(COLUMNAS_ENTRADAS, LS_COLUMNAS_ENTRADAS),
    );
  }, []);

  const mostrarPendientes = desde && hasta && desde === hasta;

  // `fecha` se conserva porque otros componentes lo usan como "modo single-day".
  const fecha = desde && hasta && desde === hasta ? desde : "";
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // La más reciente arriba: «fechaEntrada» ordena solo por día y dentro del mismo día
  // las checadas salían de la más vieja a la más nueva; «horaEntrada» usa fecha y hora completas.
  const getDefaultSortConfig = () => ({
    sortBy: "horaEntrada",
    sortOrder: "desc",
  });

  const [sortConfig, setSortConfig] = useState(getDefaultSortConfig);
  const { dataUser } = useAuth();

  useEffect(() => {
    if (dataUser?.empresas?.length > 0 && !empresaActiva) {
      setEmpresaActiva("all");
    }
  }, [dataUser, empresaActiva]);

  const handleLimitChange = (newLimit) => {
    setLimit(newLimit);
  };

  const handleResetFilters = () => {
    setEmpresaActiva("all");
    setDesde(today);
    setHasta(today);
    setFiltroNombre("");
    setPage(1);
    setRangoEtiqueta("Hoy");
    setAgrupar(null);
    setSortConfig(getDefaultSortConfig());
  };

  // ——— Vistas guardadas: serializar/aplicar el estado de la pantalla ———
  // Alcance: filtros de página (buscar, rango), agrupación y columnas
  // visibles. Los filtros de encabezado viven dentro de la tabla y no se
  // capturan (mismo criterio menos invasivo posible).
  const hayFiltrosParaVista = Boolean(
    filtroNombre || agrupar || rangoEtiqueta !== "Hoy",
  );

  const obtenerEstadoVista = () => ({
    desde,
    hasta,
    rangoEtiqueta,
    filtroNombre,
    agrupar,
    visibleColumns,
  });

  const aplicarEstadoVista = (v) => {
    if (!v) return;
    setDesde(v.desde ?? today);
    setHasta(v.hasta ?? today);
    setRangoEtiqueta(v.rangoEtiqueta || "Hoy");
    setFiltroNombre(v.filtroNombre || "");
    setAgrupar(v.agrupar || null);
    if (Array.isArray(v.visibleColumns) && v.visibleColumns.length >= 2) {
      setVisibleColumns(v.visibleColumns);
      try {
        window.localStorage.setItem(
          LS_COLUMNAS_ENTRADAS,
          JSON.stringify(v.visibleColumns),
        );
      } catch {
        // sin persistencia
      }
    }
    setPage(1);
  };

  const { ui, data } = EntradasSalidasDataContainer({
    idEmpresa,
    fecha,
    desde,
    hasta,
    page,
    limit,
    filtroNombre,
    departamento: "",
    estado: "",
    setPage,
    empresaActiva,
    onResetFilters: handleResetFilters,
    sortConfig,
    setSortConfig,
    onLimitChange: handleLimitChange,
    agrupar,
    visibleColumns,
  });

  return (
    <div className="space-y-5">
      <ClockNavigation companyId={empresaActiva} />

      <div>
        <EncabezadoPagina
          icono={ClockArrowUp}
          titulo="Entradas y salidas"
          subtitulo="Consulta y corrige registros de reloj checador por rango de fechas."
        />
      </div>

      {/* (01/12/2026) Homologado (docs/homologacion.md): ResumenFranja en lugar de las tarjetas de números y una sola
          fila de filtros sin tarjeta (buscador, fechas, agrupar, limpiar | columnas). */}
      <ResumenFranja
        cifra={data?.totalHoy || 0}
        etiqueta={mostrarPendientes ? <>Registros<br />hoy</> : <>Registros<br />del periodo</>}
        segmentos={[
          { id: "empleados", label: "Empleados únicos", n: data?.empleados || 0, color: "#2563eb", enBarra: false },
          { id: "jornadas", label: "Jornadas completas", n: data?.jornadas_completas || 0, color: "#22c55e" },
          ...(mostrarPendientes
            ? [{ id: "pendientes", label: "Pendientes", n: data?.pendientes || 0, color: "#f59e0b" }]
            : []),
        ]}
      />

      <div className={FILA_FILTROS}>
        <div className={BUSCADOR}>
          <Search className={BUSCADOR_ICONO} />
          <Input
            type="text"
            aria-label="Empleado"
            placeholder="Buscar empleado..."
            value={filtroNombre}
            onChange={(e) => {
              setFiltroNombre(e.target.value);
              setPage(1);
            }}
            className={BUSCADOR_CAMPO}
          />
        </div>

        <Button variant="outline" onClick={() => setRangoOpen(true)} className={BOTON_FILTRO} aria-label={`Rango de fechas: ${rangoEtiqueta}`}>
          <CalendarDays className="mr-2 h-4 w-4" />
          {rangoEtiqueta}
        </Button>

        <Select
          value={agrupar || "none"}
          onValueChange={(v) => {
            setAgrupar(v === "none" ? null : v);
          }}
        >
          <SelectTrigger className={SELECT_FILTRO} aria-label="Agrupar por">
            <Layers className="h-4 w-4 shrink-0 text-gray-500" />
            <SelectValue placeholder="Agrupar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sin agrupar</SelectItem>
            <SelectItem value="unidad">Unidad de negocio</SelectItem>
            <SelectItem value="departamento">Departamento</SelectItem>
            <SelectItem value="estado">Estado</SelectItem>
          </SelectContent>
        </Select>

        <Button onClick={handleResetFilters} variant="ghost" className={BOTON_LIMPIAR}>
          <RotateCcw className="h-4 w-4 mr-2" />
          Limpiar
        </Button>

        <div className="flex-1" />

        {Array.isArray(visibleColumns) && (
          <ColumnasSelector
            columnas={COLUMNAS_ENTRADAS}
            visibles={visibleColumns}
            onChange={setVisibleColumns}
            storageKey={LS_COLUMNAS_ENTRADAS}
          />
        )}
      </div>

      <VistasGuardadas
        hayFiltros={hayFiltrosParaVista}
        obtenerEstado={obtenerEstadoVista}
        onAplicar={aplicarEstadoVista}
        onLimpiar={handleResetFilters}
        storageKey="entradas-vistas"
      />

      <RangoFechasModal
        open={rangoOpen}
        onOpenChange={setRangoOpen}
        fechaInicio={desde}
        fechaFin={hasta}
        onAplicar={({ inicio, fin, etiqueta }) => {
          setDesde(inicio);
          setHasta(fin);
          setRangoEtiqueta(etiqueta);
          setPage(1);
        }}
      />

      {ui}

      {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
      <AccesosRapidos />
    </div>
  );
}
