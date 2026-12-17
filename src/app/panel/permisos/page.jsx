"use client";

import { demoCompartida } from "@/lib/demo-compartida.mjs";
// Lista de Permisos (solicitudes_permiso), ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md; referencia
// visual: Asistencias). De arriba a abajo:
//   - EncabezadoPagina: título, descripción y «+ Nuevo permiso»;
//   - ResumenFranja: total de solicitudes del periodo y Aprobados / Pendientes / Rechazados / Todos, que FILTRAN por estado
//     (lo que antes hacían las tarjetas TarjetasFiltro, con el mismo estado `estado`);
//   - fila de filtros: buscador (persona, área, unidad o empresa), rango de fechas, tipo o motivo, Formato Tabla /
//     Calendario y Limpiar;
//   - la tabla (PermisosTable) con BarraTabla arriba: Exportar Excel, registros por página, Columnas y la paginación.
// Datos: sin filtros, la página del servidor (usePermisosData, con paginación del servidor). Con algún filtro, se
// filtra sobre TODOS los permisos del rango (los mismos que ya se pedían para los filtros de las columnas) y se pagina
// aquí; las reglas están en src/lib/permisos/detallePermiso.mjs (probadas en scripts/test-permisos-lista.mjs).
// Relación: hooks `usePermisosData`, `useTiposPermisoData`; API `src/lib/permisosApi.js`; alta, edición y detalle en
// página: /panel/permisos/nuevo, /panel/permisos/[id]/editar (formulario/) y /panel/permisos/[id] ([id]/DetallePermiso.jsx).
import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dayjs from "dayjs";
import useSWR from "swr";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, FileSpreadsheet, List, RotateCcw, Search } from "lucide-react";
import { useSnackbar } from "notistack";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EncabezadoPagina, ListaConBuscador } from "@/components/formulario";
import { BotonAlta } from "@/components/tabla/estandar/Acciones";
import RangoFechasModal from "@/components/filtros/RangoFechasModal";
import ColumnasSelector, { cargarColumnasGuardadas } from "@/components/tabla/ColumnasSelector";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { Formato } from "@/components/tabla/estandar/Segmentado";
import {
  BOTON_BARRA, BOTON_FILTRO, BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, FILA_FILTROS,
} from "@/components/tabla/estandar/estilos";
import AccesosRapidos from "@/components/AccesosRapidos";
import usePermisosData from "@/hooks/usePermisosData";
import { fetcherWithToken } from "@/lib/fetcher";
import { permisosApi, rutaFestivosPermisos } from "@/lib/permisosApi";
import { cn } from "@/lib/utils";
import { rutaDetallePermiso, rutaEditarPermiso, rutaNuevoPermiso } from "@/lib/permisos/paginaPermiso.mjs";
import { TARJETAS_ESTADO, contarEstados, hayFiltros, opcionesTipoMotivo, pasaFiltros } from "@/lib/permisos/detallePermiso.mjs";
import PermisosTable, { COLUMNAS_PERMISOS, COLUMNAS_PERMISOS_DEFECTO } from "./PermisosTable";
import PermisosCalendario from "./PermisosCalendario";
import PermisoDeleteDialog from "./PermisoDeleteDialog";
import RespuestasWhatsapp from "./RespuestasWhatsapp";
import { exportarPermisos } from "./exportarPermisos";

// Estándar de listas (01/12/2026, docs/estandar-listas.md): franja de indicadores, fila de filtros y BarraTabla arriba.
const VISTAS = [{ id: "tabla", texto: "Tabla", Icono: List }, { id: "calendario", texto: "Calendario", Icono: CalendarDays }];
const LS_COLUMNAS_PERMISOS = "permisos-columnas-visibles";
// Colores de la franja (mismos de Asistencias): Aprobados verde, Pendientes ámbar, Rechazados rojo.
const COLOR_ESTADO = { Aprobado: "#22c55e", Pendiente: "#eab308", Rechazado: "#ef4444" };
const ORDEN_FRANJA = ["Aprobado", "Pendiente", "Rechazado"];
// «Tipo de permiso» (ListaConBuscador) con la misma forma que SELECT_FILTRO.
const CONTROL_TIPO = "h-9 min-w-[190px] max-w-[260px] rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-700";
const ID_EMPRESA = "all"; // todas las empresas del usuario (el buscador también busca por unidad y empresa)

export default function PermisosPage() {
  const { dataUser } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const searchParams = useSearchParams();
  const router = useRouter();

  // Filtros
  const [estado, setEstado] = useState("");
  const [texto, setTexto] = useState("");
  const [tipoMotivo, setTipoMotivo] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [rangoOpen, setRangoOpen] = useState(false);
  const [rangoEtiqueta, setRangoEtiqueta] = useState("");
  const filtros = { estado, texto, tipoMotivo };
  const filtrando = hayFiltros(filtros);

  // Paginación
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  useEffect(() => { setPage(1); }, [estado, texto, tipoMotivo, desde, hasta]);

  // Vista principal: 'tabla' | 'calendario'.
  const [vista, setVista] = useState("tabla");
  const [mesActual, setMesActual] = useState(dayjs());
  const [deleteId, setDeleteId] = useState(null);
  const [openDelete, setOpenDelete] = useState(false);
  const [ocupados, setOcupados] = useState(() => new Set());
  // Columnas visibles de la tabla (se recuerdan en localStorage; se leen en cliente, no existe en SSR).
  const [columnas, setColumnas] = useState(COLUMNAS_PERMISOS_DEFECTO);
  useEffect(() => { setColumnas(cargarColumnasGuardadas(COLUMNAS_PERMISOS, LS_COLUMNAS_PERMISOS)); }, []);

  // Alta, edición y detalle: en su propia página (28/11/2026).
  const abrirNuevo = () => router.push(rutaNuevoPermiso({ empresa: ID_EMPRESA }));
  const abrirEditar = (row) => router.push(rutaEditarPermiso(row.id, { empresa: ID_EMPRESA }));
  const abrirDetalle = (row) => router.push(rutaDetallePermiso(row.id));

  // Enlaces de antes (?id=, campana de avisos, búsqueda global): ahora abren la vista de detalle.
  useEffect(() => {
    const id = searchParams.get("id");
    if (id && /^\d+$/.test(id)) router.replace(rutaDetallePermiso(id));
  }, [searchParams, router]);

  const { data, isLoading, mutate } = usePermisosData({
    idEmpresa: ID_EMPRESA, page, limit, empleado: "", idEmpleado: "", idTipoPermiso: "", estado: "", desde, hasta,
    // Por defecto NO mostramos cancelados en "Todos".
    excludeCancelados: true,
  });
  const [cachedData, setCachedData] = useState(null);
  useEffect(() => { if (data) setCachedData(data); }, [data]);
  const effectiveData = data || cachedData;
  const registros = useMemo(() => effectiveData?.data || [], [effectiveData]);
  const total = effectiveData?.total || 0;

  // Todos los permisos del rango (para filtrar por estado, persona, tipo o motivo y para las opciones de «Tipo o motivo»).
  const [todos, setTodos] = useState(null);
  const [vuelta, setVuelta] = useState(0); // se vuelve a pedir al aprobar, rechazar o eliminar
  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const pageSize = demoCompartida ? 100 : 500;
        const base = new URLSearchParams({ empresa: ID_EMPRESA, page: "1", limit: String(pageSize), exclude_cancelados: "1" });
        if (desde) base.set("desde", desde);
        if (hasta) base.set("hasta", hasta);
        const primera = await fetcherWithToken(`/checador/solicitudes-permiso?${base.toString()}`);
        let filas = Array.isArray(primera?.data) ? primera.data : [];
        const paginas = Math.max(1, Math.ceil(Number(primera?.total || filas.length) / pageSize));
        for (let n = 2; n <= paginas; n += 1) {
          const q = new URLSearchParams(base);
          q.set("page", String(n));
          const r = await fetcherWithToken(`/checador/solicitudes-permiso?${q.toString()}`);
          if (Array.isArray(r?.data)) filas = [...filas, ...r.data];
        }
        if (!cancelado) setTodos(filas);
      } catch {
        if (!cancelado) setTodos(null);
      }
    })();
    return () => { cancelado = true; };
  }, [desde, hasta, vuelta]);

  const fuente = todos ?? registros;
  const filtradas = useMemo(() => (filtrando ? fuente.filter((p) => pasaFiltros(p, filtros)) : registros),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtrando, fuente, registros, estado, texto, tipoMotivo]);
  const visibles = filtrando ? filtradas.slice((page - 1) * limit, page * limit) : registros;
  const totalVisible = filtrando ? filtradas.length : total;
  // Los números de las tarjetas: los del servidor (sin el filtro de estado); con buscador o tipo, los de lo que coincide.
  const estadisticas = texto.trim() || tipoMotivo
    ? contarEstados(fuente.filter((p) => pasaFiltros(p, { texto, tipoMotivo })))
    : effectiveData?.estadisticas || contarEstados(fuente);
  const opcionesTipo = useMemo(() => opcionesTipoMotivo(todos ?? registros), [todos, registros]);

  // Festivos de la empresa para el conteo de días hábiles (domingos y festivos no cuentan).
  const { data: festivosResp } = useSWR(rutaFestivosPermisos(ID_EMPRESA), fetcherWithToken);
  const festivosSet = useMemo(() => new Set((festivosResp?.festivos || []).filter((f) => f?.fecha).map((f) => String(f.fecha).slice(0, 10))), [festivosResp]);
  const festivosMap = useMemo(() => new Map((festivosResp?.festivos || []).filter((f) => f?.fecha).map((f) => [String(f.fecha).slice(0, 10), f.descripcion || "Festivo"])), [festivosResp]);

  // Calendario mensual: el mes visible (columnas y datos usan SIEMPRE ese mes).
  const desdeMes = useMemo(() => mesActual.startOf("month").format("YYYY-MM-DD"), [mesActual]);
  const hastaMes = useMemo(() => mesActual.endOf("month").format("YYYY-MM-DD"), [mesActual]);
  const { data: calendarioResp, mutate: mutateCalendario } = usePermisosData({
    idEmpresa: vista === "calendario" ? ID_EMPRESA : null, page: 1, limit: demoCompartida ? 100 : 1000, empleado: "", idEmpleado: "", idTipoPermiso: "", estado: "",
    desde: desdeMes, hasta: hastaMes, excludeCancelados: true,
  });
  const registrosCalendario = useMemo(() => (calendarioResp?.data || []).filter((p) => pasaFiltros(p, filtros)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [calendarioResp, estado, texto, tipoMotivo]);

  const refrescar = () => { mutate(); mutateCalendario?.(); setVuelta((v) => v + 1); };

  // Aprobar/Rechazar una solicitud Pendiente en un solo clic desde la tabla (el mismo endpoint de siempre).
  const cambiarEstadoRapido = async (row, nuevoEstado) => {
    const id = row?.id;
    if (!id || ocupados.has(id)) return;
    setOcupados((s) => new Set(s).add(id));
    try {
      await permisosApi.actualizarEstado(id, nuevoEstado, dataUser?.id_usuario ?? null);
      enqueueSnackbar(nuevoEstado === "Aprobado" ? "Permiso aprobado" : "Permiso rechazado", { variant: "success" });
      refrescar();
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.error || "No se pudo actualizar el permiso", { variant: "error" });
    } finally {
      setOcupados((s) => { const n = new Set(s); n.delete(id); return n; });
    }
  };

  const limpiar = () => {
    setEstado(""); setTexto(""); setTipoMotivo(""); setDesde(""); setHasta(""); setRangoEtiqueta("");
  };
  const hayAlgo = filtrando || desde || hasta;
  const exportar = () => exportarPermisos({
    registros: filtrando ? filtradas : registros,
    desde, hasta, festivosSet,
    filtrosTexto: [
      ["Estado", estado || "Todos"],
      ["Buscar", texto.trim() || "—"],
      ["Tipo o motivo", opcionesTipo.find((o) => o.value === tipoMotivo)?.label || "Todos"],
      ["Desde", desde || "—"],
      ["Hasta", hasta || "—"],
    ],
  });

  // Franja de indicadores: filtra igual que las tarjetas de antes (mismo estado `estado`; otro clic en el activo lo quita).
  const totalEstados = Number(estadisticas?.total ?? 0);
  const segmentos = ORDEN_FRANJA.map((e) => TARJETAS_ESTADO.find((t) => t.estado === e)).map((t) => ({
    id: t.estado, label: t.texto, n: Number(estadisticas?.[t.clave] ?? 0), color: COLOR_ESTADO[t.estado],
    activo: estado === t.estado, onClick: () => setEstado(estado === t.estado ? "" : t.estado),
  }));
  const vacio = filtrando || desde || hasta
    ? { titulo: "Nada con estos filtros", texto: "Prueba con otro estado, otro nombre o quita las fechas." }
    : { titulo: "Sin permisos para mostrar", texto: "Cuando registres un permiso aparecerá aquí." };

  return (
    <>
    <div className="space-y-5" data-vista="lista-permisos" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Permisos"
        descripcion="Solicitudes de tu equipo: apruébalas, revisa sus días y quién falta."
        alta={<BotonAlta corto="Nuevo" onClick={abrirNuevo} data-accion="nuevo-permiso">Nuevo permiso</BotonAlta>}
      />

      <ResumenFranja
        cifra={totalEstados}
        etiqueta={<>Solicitudes<br />del periodo</>}
        segmentos={segmentos}
        cargando={isLoading && !effectiveData}
      >
        <button type="button" onClick={() => setEstado("")} aria-pressed={!estado} data-franja-todos
          className={`inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors ${!estado ? "text-brand shadow-[0_1.5px_0_0_#2563eb]" : "text-gray-600 hover:text-gray-900"}`}>
          Todos <b className="font-bold tabular-nums text-gray-900">{totalEstados}</b>
        </button>
      </ResumenFranja>

      {/* Respuestas de WhatsApp que parecen aprobar/rechazar solicitudes Pendiente (solo si el servidor encontró alguna). */}
      <RespuestasWhatsapp idEmpresa={ID_EMPRESA} idUsuario={dataUser?.id_usuario} onAplicado={refrescar} />

      <div role="search" aria-label="Filtros de permisos" className={FILA_FILTROS} data-filtros-permisos>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar persona, área, unidad o empresa</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar empleado…"
            title="Busca por persona, área, unidad o empresa" data-buscar-permisos className={BUSCADOR_CAMPO} />
        </label>
        <Button variant="outline" onClick={() => setRangoOpen(true)} data-filtro="fechas" aria-label={`Rango de fechas: ${rangoEtiqueta || "todo el historial"}`}
          className={cn(BOTON_FILTRO, (desde || hasta) && "border-blue-300 text-[#1d4ed8]")}>
          <CalendarDays className="mr-1.5 h-4 w-4" aria-hidden="true" />
          {rangoEtiqueta || "Todo el historial"}
          <ChevronDown className="ml-1 h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
        </Button>
        <ListaConBuscador id="permisos-filtro-tipo" opciones={opcionesTipo} valor={tipoMotivo} onCambio={setTipoMotivo} vacio="Tipo de permiso"
          opcionVacia={tipoMotivo ? "Todos los tipos y motivos" : null} buscar="Buscar tipo o motivo…" sinResultados="No hay ese tipo ni motivo."
          aria-label="Tipo de permiso o motivo" data-filtro="tipo"
          className={cn(CONTROL_TIPO, tipoMotivo && "border-blue-300 text-[#1d4ed8]")} />
        <Formato opciones={VISTAS} valor={vista} onElegir={setVista} etiqueta="Formato de permisos" />
        <Button variant="ghost" onClick={limpiar} disabled={!hayAlgo} data-accion="limpiar" className={BOTON_LIMPIAR}>
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
        <p className="sr-only" role="status" data-cuantos>{totalVisible === 1 ? "1 permiso" : `${totalVisible} permisos`}</p>
      </div>

      <RangoFechasModal open={rangoOpen} onOpenChange={setRangoOpen} fechaInicio={desde} fechaFin={hasta}
        onAplicar={({ inicio, fin, etiqueta }) => { setDesde(inicio); setHasta(fin); setRangoEtiqueta(etiqueta); }} />

      <div id="permisos-vista" role="region" aria-label={vista === "tabla" ? "Tabla" : "Calendario"}>
        {vista === "tabla" ? (
          <PermisosTable
            items={visibles}
            loading={isLoading && !effectiveData}
            festivosSet={festivosSet}
            ocupados={ocupados}
            columnas={columnas}
            onCreate={hayAlgo ? null : abrirNuevo}
            onEdit={abrirEditar}
            onView={abrirDetalle}
            onDelete={(row) => { setDeleteId(row?.id ?? null); setOpenDelete(true); }}
            onAprobar={(row) => cambiarEstadoRapido(row, "Aprobado")}
            onRechazar={(row) => cambiarEstadoRapido(row, "Rechazado")}
            vacio={vacio}
            barra={(
              <BarraTabla
                page={page}
                limit={limit}
                total={totalVisible}
                onPageChange={setPage}
                onLimitChange={setLimit}
                izquierda={(
                  <Button variant="outline" onClick={exportar} disabled={!visibles.length} data-accion="exportar" className={BOTON_BARRA}>
                    <FileSpreadsheet className="mr-2 h-4 w-4" aria-hidden="true" /> Exportar Excel
                  </Button>
                )}
                derecha={<ColumnasSelector columnas={COLUMNAS_PERMISOS} visibles={columnas} onChange={setColumnas} storageKey={LS_COLUMNAS_PERMISOS} />}
              />
            )}
          />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <Button variant="outline" onClick={() => setMesActual((m) => m.subtract(1, "month"))} aria-label="Mes anterior"><ChevronLeft aria-hidden="true" /> <span className="max-sm:sr-only">Anterior</span></Button>
              <p className="m-0 font-titulo text-[20px] font-bold capitalize text-navy" data-mes-calendario>{mesActual.format("MMMM YYYY")}</p>
              <Button variant="outline" onClick={() => setMesActual((m) => m.add(1, "month"))} aria-label="Mes siguiente"><span className="max-sm:sr-only">Siguiente</span> <ChevronRight aria-hidden="true" /></Button>
            </div>
            <PermisosCalendario idEmpresa={ID_EMPRESA} desde={desdeMes} hasta={hastaMes} registros={registrosCalendario} festivosSet={festivosSet}
              festivosMap={festivosMap} onVerPermiso={abrirDetalle} titulo="Calendario mensual" headerTone="suave" />
          </div>
        )}
      </div>

      <PermisoDeleteDialog open={openDelete} setOpen={setOpenDelete} deleteId={deleteId} onDeleted={() => { setDeleteId(null); refrescar(); }} />
    </div>
    {/* Accesos Rápidos - Componente reutilizable (al final de la página; todavía con su estilo de siempre). */}
    <div className="mt-6"><AccesosRapidos /></div>
    </>
  );
}
