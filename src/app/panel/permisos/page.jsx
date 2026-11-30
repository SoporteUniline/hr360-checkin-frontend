"use client";

import { demoCompartida } from "@/lib/demo-compartida.mjs";
// Lista de Permisos (solicitudes_permiso), ESTILO ADAMIA (28/11/2026, mockup «EstiloAsistencias»; pedido del dueño:
// «hazme Permisos con ese estilo»; antes: «en la vista principal el título roba demasiado espacio y los filtros se ven
// feos»). Página blanca a todo lo ancho:
//   - título Outfit sin caja con su descripción; a la derecha Tabla · Calendario (selector suave), Exportar y
//     «+ Nuevo permiso» (la única azul);
//   - tarjetas de resumen que FILTRAN (Todos, Pendientes, Aprobados, Rechazados) con los números del servidor;
//   - UNA barra de filtros de 40 px: buscador (persona, área, unidad o empresa), rango de fechas, tipo o motivo, Limpiar;
//   - la tabla (PermisosTable): picar el renglón abre el detalle /panel/permisos/[id]; Aprobar y Rechazar en un clic.
// Datos: sin filtros, la página del servidor (usePermisosData, con paginación del servidor). Con algún filtro, se
// filtra sobre TODOS los permisos del rango (los mismos que ya se pedían para los filtros de las columnas) y se pagina
// aquí; las reglas están en src/lib/permisos/detallePermiso.mjs (probadas en scripts/test-permisos-lista.mjs).
// Relación: hooks `usePermisosData`, `useTiposPermisoData`; API `src/lib/permisosApi.js`; alta, edición y detalle en
// página: /panel/permisos/nuevo, /panel/permisos/[id]/editar (formulario/) y /panel/permisos/[id] ([id]/DetallePermiso.jsx).
import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dayjs from "dayjs";
import useSWR from "swr";
import { CalendarDays, ChevronLeft, ChevronRight, Download, Plus, RotateCcw, Search } from "lucide-react";
import { useSnackbar } from "notistack";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { EncabezadoPagina, ListaConBuscador } from "@/components/formulario";
import TarjetasFiltro from "@/components/lista/TarjetasFiltro";
import SelectorSuave from "@/components/lista/SelectorSuave";
import RangoFechasModal from "@/components/filtros/RangoFechasModal";
import TablePagination from "@/components/TablePagination";
import AccesosRapidos from "@/components/AccesosRapidos";
import usePermisosData from "@/hooks/usePermisosData";
import { fetcherWithToken } from "@/lib/fetcher";
import { permisosApi } from "@/lib/permisosApi";
import { cn } from "@/lib/utils";
import { rutaDetallePermiso, rutaEditarPermiso, rutaNuevoPermiso } from "@/lib/permisos/paginaPermiso.mjs";
import { TARJETAS_ESTADO, contarEstados, hayFiltros, opcionesTipoMotivo, pasaFiltros } from "@/lib/permisos/detallePermiso.mjs";
import PermisosTable from "./PermisosTable";
import PermisosCalendario from "./PermisosCalendario";
import PermisoDeleteDialog from "./PermisoDeleteDialog";
import RespuestasWhatsapp from "./RespuestasWhatsapp";
import { exportarPermisos } from "./exportarPermisos";

// Los controles de la barra de filtros: todos del mismo alto (40 px en escritorio; 48 en celular, para el dedo).
const CONTROL_FILTRO = "h-12 rounded-boton border border-borde-campo bg-white px-3.5 text-[17px] text-texto lg:h-10 lg:text-[15px]";
const VISTAS = [{ valor: "tabla", texto: "Tabla" }, { valor: "calendario", texto: "Calendario" }];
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
  const { data: festivosResp } = useSWR(`/checador/holidays/${ID_EMPRESA}?page=1&limit=5000&filter=`, fetcherWithToken);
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

  const tarjetas = TARJETAS_ESTADO.map((t) => ({ clave: t.estado || "todos", texto: t.texto, punto: t.punto, valor: Number(estadisticas?.[t.clave] ?? 0) }));
  const vacio = filtrando || desde || hasta
    ? { titulo: "Nada con estos filtros", texto: "Prueba con otro estado, otro nombre o quita las fechas." }
    : { titulo: "Sin permisos para mostrar", texto: "Cuando registres un permiso aparecerá aquí." };

  return (
    <>
    <div className="-m-5 flex min-h-[calc(100dvh-4rem)] flex-col gap-5 bg-white px-4 pb-6 pt-5 text-cuerpo text-texto lg:px-10 lg:pt-7" data-vista="lista-permisos" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Permisos"
        descripcion="Solicitudes de tu equipo: apruébalas, revisa sus días y quién falta."
        acciones={(
          <>
            <Button variant="outline" onClick={exportar} disabled={!visibles.length} data-accion="exportar"><Download aria-hidden="true" /> Exportar</Button>
            <Button onClick={abrirNuevo} data-accion="nuevo-permiso"><Plus aria-hidden="true" /> Nuevo permiso</Button>
          </>
        )}
      />

      <TarjetasFiltro tarjetas={tarjetas} activa={estado || "todos"} alElegir={(c) => setEstado(c === "todos" ? "" : c)} etiqueta="Filtrar por estado" />

      {/* Respuestas de WhatsApp que parecen aprobar/rechazar solicitudes Pendiente (solo si el servidor encontró alguna). */}
      <RespuestasWhatsapp idEmpresa={ID_EMPRESA} idUsuario={dataUser?.id_usuario} onAplicado={refrescar} />

      <div role="search" aria-label="Filtros de permisos" className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center" data-filtros-permisos>
        <label className="relative w-full sm:min-w-[220px] sm:max-w-[340px] sm:flex-1">
          <span className="sr-only">Buscar persona, área, unidad o empresa</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-texto-secundario" />
          <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar persona, área, unidad o empresa…"
            data-compacto data-buscar-permisos className={cn(CONTROL_FILTRO, "w-full pl-10 font-normal placeholder:text-texto-deshabilitado focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25")} />
        </label>
        <button type="button" onClick={() => setRangoOpen(true)} data-filtro="fechas" aria-label={`Rango de fechas: ${rangoEtiqueta || "todo el historial"}`}
          className={cn(CONTROL_FILTRO, "inline-flex items-center gap-2 font-semibold", (desde || hasta) && "border-brand text-seleccion-texto")}>
          <CalendarDays aria-hidden="true" className="size-[18px] text-texto-secundario" />
          {rangoEtiqueta || "Todo el historial"}
        </button>
        <ListaConBuscador id="permisos-filtro-tipo" opciones={opcionesTipo} valor={tipoMotivo} onCambio={setTipoMotivo} vacio="Tipo o motivo"
          opcionVacia={tipoMotivo ? "Todos los tipos y motivos" : null} buscar="Buscar tipo o motivo…" sinResultados="No hay ese tipo ni motivo."
          aria-label="Tipo o motivo" data-filtro="tipo"
          className={cn(CONTROL_FILTRO, "w-full font-semibold sm:w-56", tipoMotivo && "border-brand text-seleccion-texto")} />
        <Button variant="ghost" onClick={limpiar} disabled={!hayAlgo} data-accion="limpiar" className="h-12 lg:h-10">
          <RotateCcw aria-hidden="true" /> Limpiar
        </Button>
        <p className="sr-only" role="status" data-cuantos>{totalVisible === 1 ? "1 permiso" : `${totalVisible} permisos`}</p>
        <SelectorSuave opciones={VISTAS} valor={vista} alCambiar={setVista} etiqueta="Vista de permisos" idPanel="permisos-vista" className="w-full sm:ml-auto sm:w-auto" />
      </div>

      <RangoFechasModal open={rangoOpen} onOpenChange={setRangoOpen} fechaInicio={desde} fechaFin={hasta}
        onAplicar={({ inicio, fin, etiqueta }) => { setDesde(inicio); setHasta(fin); setRangoEtiqueta(etiqueta); }} />

      <div id="permisos-vista" role="tabpanel" aria-label={vista === "tabla" ? "Tabla" : "Calendario"}>
        {vista === "tabla" ? (
          <PermisosTable
            items={visibles}
            loading={isLoading && !effectiveData}
            festivosSet={festivosSet}
            ocupados={ocupados}
            onCreate={hayAlgo ? null : abrirNuevo}
            onEdit={abrirEditar}
            onView={abrirDetalle}
            onDelete={(row) => { setDeleteId(row?.id ?? null); setOpenDelete(true); }}
            onAprobar={(row) => cambiarEstadoRapido(row, "Aprobado")}
            onRechazar={(row) => cambiarEstadoRapido(row, "Rechazado")}
            vacio={vacio}
            footer={visibles.length ? <TablePagination tamano="adamia" page={page} limit={limit} total={totalVisible} onPageChange={setPage} onLimitChange={setLimit} /> : null}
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
