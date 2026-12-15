"use client";

import { demoCompartida } from "@/lib/demo-compartida.mjs";
// Lista de empleados. (29/11/2026, estilo ADAMIA) Solo cambió a dónde llevan las acciones: «Nuevo empleado» a la página
// /panel/empleados/nuevo, el renglón al DETALLE /panel/empleados/[id] y el lápiz a /panel/empleados/[id]/editar (antes
// las tres abrían el formulario encima de la lista). ?id= (búsqueda global, «Ver ficha» de otras pantallas) lleva al
// detalle y ?id=&modo=editar a editar.
// (01/12/2026) Lista rediseñada con el estándar de listas (docs/estandar-listas.md, referencia Asistencias): encabezado con
// acciones, una ResumenFranja en lugar de las 4 StatCards, fila de filtros sin tarjeta (pestañas de estado, buscador,
// unidad, Limpiar, Columnas) y la tabla con su barra (Exportar Excel y paginación arriba). Celular sin cambios.
// (16/01/2027) Vista «Por completar» (?vista=por-completar, también en celular): activos sin puesto, CURP, NSS, sueldo o
// correo, con «Falta», «Completar» y «Descargar Excel para completar» (PorCompletar.jsx). La lista de siempre no cambia.

import useCamposPersonalizados from "@/hooks/useCamposPersonalizados";
import { FiltrosCamposEmpleado } from "@/components/CamposEmpleado";
import { camposVisibles, registroColumnasCampos } from "@/lib/camposPersonalizados.mjs";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import useDebounce from "@/hooks/useDebounce";
import EmpleadosDataContainer from "./EmpleadosDataContainer";
import PorCompletar, { usePorCompletar } from "./PorCompletar";
import MobileEmpleadosView from "./MobileEmpleadosView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Users,
  Plus,
  Building2,
  Search,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock3,
  Upload,
} from "lucide-react";
import ModalCapacidadAgotada from "@/components/ModalCapacidadAgotada";
import AccesosRapidos from "@/components/AccesosRapidos";
import axios from "@/lib/axios";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import { Pestanas } from "@/components/tabla/estandar/Segmentado";
import {
  FILA_FILTROS,
  BUSCADOR,
  BUSCADOR_ICONO,
  BUSCADOR_CAMPO,
  BOTON_FILTRO,
  SELECT_FILTRO,
  BOTON_LIMPIAR,
} from "@/components/tabla/estandar/estilos";
import ColumnasSelector, {
  cargarColumnasGuardadas,
} from "@/components/tabla/ColumnasSelector";
import VistasGuardadas from "@/components/tabla/VistasGuardadas";
import { COLUMNAS_EMPLEADOS } from "./EmpleadosTable";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const LS_COLUMNAS_EMPLEADOS = "empleados-columnas-visibles";

// (01/12/2026) La columna «Contacto» se separó en «Correo» y «Teléfono»: quien la tenía guardada ve las dos en su lugar.
function migrarColumnasGuardadas() {
  try {
    const guardadas = JSON.parse(window.localStorage.getItem(LS_COLUMNAS_EMPLEADOS));
    if (!Array.isArray(guardadas) || !guardadas.includes("contacto")) return;
    const nuevas = guardadas.flatMap((k) => (k === "contacto" ? ["correo", "telefono"] : [k]));
    window.localStorage.setItem(LS_COLUMNAS_EMPLEADOS, JSON.stringify([...new Set(nuevas)]));
  } catch {
    // sin preferencia guardada
  }
}

const etiquetaTab = (tab) => (tab === "Todos" ? "Todos" : `${tab}s`);

export default function RegistroEmpleados() {
  const isMobile = useIsMobile();
  const [modalCapacidadAbierto, setModalCapacidadAbierto] = useState(false);
  const [mensajeCapacidad, setMensajeCapacidad] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sincronizandoEmpleados, setSincronizandoEmpleados] = useState(false);
  const [modalSincronizacionAbierto, setModalSincronizacionAbierto] =
    useState(false);
  const [modalResultadoAbierto, setModalResultadoAbierto] = useState(false);
  const [resultadoSincronizacion, setResultadoSincronizacion] = useState(null);
  const [errorSincronizacion, setErrorSincronizacion] = useState("");
  const [refreshSincronizacionToken, setRefreshSincronizacionToken] =
    useState(0);
  const searchParams = useSearchParams();
  const router = useRouter();
  const [filtroNombre, setFiltroNombre] = useState(
    searchParams.get("buscar") || "",
  );
  const debouncedFiltroNombre = useDebounce(filtroNombre, 450);

  const refreshSincronizacionIntervalRef = useRef(null);

  // Columnas visibles de la tabla y señal de limpieza para los filtros de
  // encabezado (viven dentro de EmpleadosTable).
  const [visibleColumns, setVisibleColumns] = useState(null);
  const [limpiarFiltrosToken, setLimpiarFiltrosToken] = useState(0);
  // Pestaña de estado (Activo / Inactivo / … / Todos); antes vivía dentro de EmpleadosTable. La tabla reporta los
  // conteos por pestaña (sobre la lista filtrada por la búsqueda) para las Pestanas.
  const [estadoTab, setEstadoTab] = useState("Activo");
  const [conteosEstado, setConteosEstado] = useState(null);
  const elegirEstadoTab = (tab) => {
    setEstadoTab(tab);
    setPage(1);
  };

  // Al cambiar entre escritorio y móvil cambia el tamaño de página.
  // Reiniciar la paginación evita conservar una página que ya no corresponde
  // al nuevo límite.
  useEffect(() => {
    setPage(1);
    setLimit(isMobile ? (demoCompartida ? 100 : 500) : 10);
  }, [isMobile]);

  const { dataUser } = useAuth();
  const [empresaActiva, setEmpresaActiva] = useState("all");

  useEffect(() => {
    if (dataUser?.empresas_detalle?.length === 1) {
      setEmpresaActiva(String(dataUser.empresas_detalle[0].id_empresa));
      return;
    }
    // (16/01/2027) ?empresa= (p. ej. desde «Completar información» de los relojes), si es de la sesión.
    const pedida = searchParams.get("empresa");
    if (pedida && (dataUser?.empresas_detalle ?? []).some((e) => String(e.id_empresa) === pedida)) setEmpresaActiva(pedida);
  }, [dataUser, searchParams]);

  // (16/01/2027) «Todos» o «Por completar».
  const [vista, setVista] = useState(searchParams.get("vista") === "por-completar" ? "por-completar" : "todos");
  const elegirVista = (v) => {
    setVista(v);
    const q = new URLSearchParams(searchParams.toString());
    if (v === "por-completar") q.set("vista", v); else q.delete("vista");
    router.replace(`/panel/empleados${q.toString() ? `?${q}` : ""}`, { scroll: false });
  };

  useEffect(() => {
    return () => {
      if (refreshSincronizacionIntervalRef.current) {
        clearInterval(refreshSincronizacionIntervalRef.current);
      }
    };
  }, []);

  // ?id= (búsqueda global, «Ver ficha» de otras pantallas): al detalle; con ?modo=editar, a editar.
  useEffect(() => {
    const idParam = searchParams.get("id");
    if (!idParam) return;
    router.replace(`/panel/empleados/${encodeURIComponent(idParam)}${searchParams.get("modo") === "editar" ? "/editar" : ""}`);
  }, [searchParams, router]);

  const idEmpresa = empresaActiva;
  const porCompletar = usePorCompletar(idEmpresa, !demoCompartida);
  const selectorVista = demoCompartida ? null : (
    <select value={vista} onChange={(e) => elegirVista(e.target.value)} aria-label="Vista de empleados" data-vista-empleados
      className="h-9 rounded-xl border border-gray-200 bg-white px-3 text-[13px] font-semibold text-gray-700">
      <option value="todos">Todos</option>
      <option value="por-completar">Por completar{porCompletar.total != null ? ` (${porCompletar.total})` : ""}</option>
    </select>
  );
  const [camposFiltros, setCamposFiltros] = useState({});
  const { campos: camposConfigurados, error: errorCampos } = useCamposPersonalizados(idEmpresa, dataUser?.empresas_detalle || []);
  const columnasEmpleados = useMemo(() => [...COLUMNAS_EMPLEADOS, ...registroColumnasCampos(camposConfigurados)], [camposConfigurados]);
  useEffect(() => {
    migrarColumnasGuardadas();
    setVisibleColumns(cargarColumnasGuardadas(columnasEmpleados, LS_COLUMNAS_EMPLEADOS));
  }, [columnasEmpleados]);
  const filtrosCamposVigentes = useMemo(() => {
    const permitidos = new Set(camposVisibles(camposConfigurados, "filtros").map(c => c.id));
    return Object.fromEntries(Object.entries(camposFiltros).filter(([id]) => permitidos.has(id)));
  }, [camposConfigurados, camposFiltros]);
  const cambiarFiltrosCampos = (next) => { setCamposFiltros(next); setPage(1); };
  useEffect(() => { setCamposFiltros({}); setPage(1); }, [idEmpresa]);


  const abrirModalSincronizacion = () => {
    if (!idEmpresa || idEmpresa === "all") {
      setErrorSincronizacion(
        "Selecciona una empresa específica antes de sincronizar los empleados.",
      );
      setResultadoSincronizacion(null);
      setModalResultadoAbierto(true);
      return;
    }

    setModalSincronizacionAbierto(true);
  };

  const sincronizarEmpleadosConReloj = async () => {
    try {
      setSincronizandoEmpleados(true);
      setErrorSincronizacion("");
      setResultadoSincronizacion(null);

      const { data } = await axios.post(
        `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados/sincronizar-empresa/${idEmpresa}`,
      );

      const resultado = data?.resultado;

      if (!data?.ok || !resultado) {
        throw new Error(
          data?.mensaje || "No se pudo iniciar la sincronización.",
        );
      }

      setResultadoSincronizacion(resultado);
      setModalSincronizacionAbierto(false);
      setModalResultadoAbierto(true);
      iniciarRefrescoSincronizacion();
    } catch (error) {
      console.error("Error al sincronizar empleados con el reloj:", error);

      const mensaje =
        error?.response?.data?.error ||
        error?.response?.data?.mensaje ||
        error?.message ||
        "No se pudo sincronizar a los empleados.";

      setErrorSincronizacion(mensaje);
      setModalSincronizacionAbierto(false);
      setModalResultadoAbierto(true);
    } finally {
      setSincronizandoEmpleados(false);
    }
  };
  // console.log(dataUser);

  // (29/11/2026) Nuevo → la página de alta (con la empresa elegida); un empleado → su detalle. Para crear hay que elegir
  // una empresa específica, como antes.
  const abrirFormulario = (empleado = null) => {
    if (!empleado) {
      if (!idEmpresa || idEmpresa === "all") {
        setMensajeCapacidad(
          "Debes seleccionar una empresa específica antes de crear un empleado.",
        );
        setModalCapacidadAbierto(true);
        return;
      }
      router.push(`/panel/empleados/nuevo?empresa=${encodeURIComponent(idEmpresa)}`);
      return;
    }
    router.push(`/panel/empleados/${empleado.id_empleado}`);
  };
  const editarEmpleado = (empleado) => router.push(`/panel/empleados/${empleado.id_empleado}/editar`);

  const resetFilters = () => {
    setCamposFiltros({});
    setEmpresaActiva("all");
    setPage(1);
  };

  const esMultiEmpresa = dataUser?.empresas_detalle?.length > 1;

  // Limpiar del toolbar: búsqueda + empresa + filtros de encabezado (vía token).
  const limpiarFiltros = () => {
    setCamposFiltros({});
    setFiltroNombre("");
    if (esMultiEmpresa) setEmpresaActiva("all");
    setPage(1);
    setLimpiarFiltrosToken((t) => t + 1);
  };

  // ——— Vistas guardadas: solo el estado visible desde esta página ———
  // (los filtros de encabezado viven en EmpleadosTable y no son liftables
  // con las props/callbacks existentes, por lo que no se serializan).
  const hayFiltrosParaVista = Boolean(
    filtroNombre || (esMultiEmpresa && empresaActiva !== "all"),
  );

  const obtenerEstadoVista = () => ({
    filtroNombre,
    empresaActiva,
    visibleColumns,
    estadoTab,
  });

  const aplicarEstadoVista = (v) => {
    if (!v) return;
    setFiltroNombre(v.filtroNombre || "");
    if (v.estadoTab) setEstadoTab(v.estadoTab);
    if (esMultiEmpresa) setEmpresaActiva(v.empresaActiva || "all");
    if (Array.isArray(v.visibleColumns) && v.visibleColumns.length >= 2) {
      setVisibleColumns(v.visibleColumns);
      try {
        window.localStorage.setItem(
          LS_COLUMNAS_EMPLEADOS,
          JSON.stringify(v.visibleColumns),
        );
      } catch {
        // sin persistencia
      }
    }
    setPage(1);
  };

  const iniciarRefrescoSincronizacion = () => {
    const refrescar = () => {
      mutate();
      setRefreshSincronizacionToken((token) => token + 1);
    };

    refrescar();

    if (refreshSincronizacionIntervalRef.current) {
      clearInterval(refreshSincronizacionIntervalRef.current);
    }

    let refrescosRealizados = 0;
    const maxRefrescos = 12;

    refreshSincronizacionIntervalRef.current = setInterval(() => {
      refrescar();

      refrescosRealizados += 1;

      if (refrescosRealizados >= maxRefrescos) {
        clearInterval(refreshSincronizacionIntervalRef.current);
        refreshSincronizacionIntervalRef.current = null;
      }
    }, 5000);
  };

  const { ui, data, mutate } = EmpleadosDataContainer({
    idEmpresa,
    camposConfigurados,
    page,
    limit,
    filtroNombre: debouncedFiltroNombre,
    departamento: "",
    estado: "",
    fechaDesde: "",
    setPage,
    setLimit,
    estadoTab,
    onConteosEstado: setConteosEstado,
    abrirFormulario,
    editarEmpleado,
    resetFilters,
    visibleColumns,
    limpiarFiltrosToken,
    refreshSincronizacionToken,
    onEmployeeChanged: iniciarRefrescoSincronizacion,
  });

  const filtrosCamposUI = <>
    {errorCampos && <p role="alert" className="text-sm text-red-600">No se pudieron cargar los filtros personalizados.</p>}
    <FiltrosCamposEmpleado campos={camposConfigurados} empleados={data?.data || []} value={filtrosCamposVigentes} onChange={cambiarFiltrosCampos} />
  </>;

  if (isMobile && vista === "por-completar") {
    return (
      <div className="space-y-4">
        <EncabezadoPagina icono={Users} titulo="Empleados" subtitulo="Por completar" acciones={selectorVista} />
        <PorCompletar idEmpresa={idEmpresa} datos={porCompletar} />
      </div>
    );
  }

  if (isMobile) {
    return (
      <>
        <div className="-m-5 h-[calc(100dvh-3.5rem)] overflow-hidden">
          {/* <MobileEmpleadosView
            empleados={data?.data || []}
            abrirFormulario={abrirFormulario}
            isLoading={false}
          /> */}
          <MobileEmpleadosView
            camposFiltros={filtrosCamposVigentes}
            filtrosCamposUI={filtrosCamposUI}
            limpiarCampos={() => cambiarFiltrosCampos({})}
            cantidadCamposFiltros={Object.keys(filtrosCamposVigentes).length}
            empleados={data?.data || []}
            abrirFormulario={abrirFormulario}
            isLoading={!data}
          />
        </div>
        <ModalCapacidadAgotada
          open={modalCapacidadAbierto}
          onClose={() => setModalCapacidadAbierto(false)}
          mensaje={mensajeCapacidad}
        />
      </>
    );
  }

  // ——— Indicadores (ResumenFranja): plantilla de la empresa elegida ———
  const estadisticas = data?.estadisticas;
  const totalEmpleados = Number(estadisticas?.total_empleados ?? conteosEstado?.Todos ?? 0);
  const totalActivos = Number(estadisticas?.empleados_activos ?? conteosEstado?.Activo ?? 0);
  const totalInactivos = estadisticas
    ? Math.max(0, totalEmpleados - totalActivos)
    : Number(conteosEstado?.Inactivo ?? 0);
  // Clic en un segmento = la misma pestaña; clic en el activo la quita (vuelve a «Todos»).
  const alternarTab = (tab) => elegirEstadoTab(estadoTab === tab ? "Todos" : tab);
  const segmentosResumen = [
    { id: "activos", label: "Activos", n: totalActivos, color: "#16a34a", activo: estadoTab === "Activo", onClick: () => alternarTab("Activo") },
    { id: "inactivos", label: "Inactivos", n: totalInactivos, color: "#94a3b8", activo: estadoTab === "Inactivo", onClick: () => alternarTab("Inactivo") },
    { id: "nuevos", label: "Nuevos este mes", n: Number(estadisticas?.empleados_nuevos_mes ?? 0), color: "#2563eb", enBarra: false },
  ];

  const opcionesPestanas = (conteosEstado ? Object.keys(conteosEstado) : ["Activo", "Inactivo", "Todos"]).map((tab) => ({
    id: tab,
    texto: etiquetaTab(tab),
    n: conteosEstado?.[tab] ?? 0,
  }));

  const sinEmpresa = !idEmpresa || idEmpresa === "all";

  return (
    <>
      <div className="space-y-5">
        <EncabezadoPagina
          icono={Users}
          titulo="Empleados"
          subtitulo="Plantilla, altas y expedientes"
          acciones={
            <div className="flex flex-wrap items-center gap-2">
              {!demoCompartida && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push(`/panel/empleados/importar?empresa=${encodeURIComponent(idEmpresa)}`)}
                  disabled={sinEmpresa}
                  title={
                    sinEmpresa
                      ? "Selecciona una empresa específica para importar empleados"
                      : "Importar desde Excel"
                  }
                  className={BOTON_FILTRO}
                >
                  <Upload className="mr-1.5 h-4 w-4" />
                  Importar empleados
                </Button>
              )}
              {!demoCompartida && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={abrirModalSincronizacion}
                  disabled={sincronizandoEmpleados || sinEmpresa}
                  title={
                    sinEmpresa
                      ? "Selecciona una empresa específica para sincronizar"
                      : "Sincronizar empleados activos con los relojes checadores"
                  }
                  className={BOTON_FILTRO}
                >
                  <RefreshCw
                    className={`mr-1.5 h-4 w-4 ${sincronizandoEmpleados ? "animate-spin" : ""}`}
                  />
                  {sincronizandoEmpleados ? "Sincronizando..." : "Sincronizar con reloj"}
                </Button>
              )}
              <Button
                type="button"
                onClick={() => abrirFormulario(null)}
                className="rounded-xl font-semibold"
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Nuevo empleado
              </Button>
            </div>
          }
        />

        <ResumenFranja
          cifra={totalEmpleados}
          etiqueta={<>Empleados<br />en plantilla</>}
          segmentos={segmentosResumen}
          cargando={!data}
        >
          {estadisticas?.total_departamentos != null && (
            <span className="inline-flex items-center gap-1.5 px-1 text-xs font-semibold text-gray-600">
              <Building2 className="h-3 w-3 text-gray-400" aria-hidden="true" />
              Departamentos <b className="font-bold tabular-nums text-gray-900">{estadisticas.total_departamentos}</b>
            </span>
          )}
        </ResumenFranja>

        <div className={FILA_FILTROS}>
          {vista !== "por-completar" ? (
            <Pestanas
              etiqueta="Estado del empleado"
              opciones={opcionesPestanas}
              valor={estadoTab}
              onElegir={elegirEstadoTab}
            />
          ) : null}

          {selectorVista}

          {vista !== "por-completar" ? <div className={BUSCADOR}>
            <Search className={BUSCADOR_ICONO} />
            <Input
              type="text"
              placeholder="Buscar empleado..."
              className={BUSCADOR_CAMPO}
              value={filtroNombre}
              onChange={(e) => {
                setFiltroNombre(e.target.value);
                setPage(1);
              }}
            />
          </div> : null}

          {esMultiEmpresa && (
            <Select value={empresaActiva} onValueChange={setEmpresaActiva}>
              <SelectTrigger className={SELECT_FILTRO} aria-label="Unidad de negocio">
                <Building2 className="h-4 w-4 shrink-0 text-gray-500" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las empresas</SelectItem>
                {dataUser.empresas_detalle.map((empresa) => (
                  <SelectItem
                    key={String(empresa.id_empresa)}
                    value={String(empresa.id_empresa)}
                  >
                    {empresa.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button variant="ghost" onClick={limpiarFiltros} className={BOTON_LIMPIAR}>
            <RotateCcw className="mr-1.5 h-4 w-4" />
            Limpiar
          </Button>

          <div className="flex-1" />

          {Array.isArray(visibleColumns) && vista !== "por-completar" ? (
            <ColumnasSelector
              ordenable
              columnas={columnasEmpleados}
              visibles={visibleColumns}
              onChange={setVisibleColumns}
              storageKey={LS_COLUMNAS_EMPLEADOS}
            />
          ) : null}
        </div>

        {vista !== "por-completar" && <VistasGuardadas
          hayFiltros={hayFiltrosParaVista}
          obtenerEstado={obtenerEstadoVista}
          onAplicar={aplicarEstadoVista}
          onLimpiar={limpiarFiltros}
          storageKey="empleados-vistas"
        />}

        {vista === "por-completar" ? <PorCompletar idEmpresa={idEmpresa} datos={porCompletar} /> : ui}

        {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
        <AccesosRapidos />
      </div>
      <ModalCapacidadAgotada
        open={modalCapacidadAbierto}
        onClose={() => setModalCapacidadAbierto(false)}
        mensaje={mensajeCapacidad}
      />
      <Dialog
        open={modalSincronizacionAbierto}
        onOpenChange={(open) => {
          if (!sincronizandoEmpleados) {
            setModalSincronizacionAbierto(open);
          }
        }}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-blue-50">
              <RefreshCw className="h-5 w-5 text-brand" />
            </div>

            <DialogTitle>Sincronizar empleados con el reloj</DialogTitle>

            <DialogDescription className="text-left">
              Se enviarán los empleados activos con NIP a los relojes checadores
              activos de la empresa seleccionada.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 rounded-lg border border-gray-100 bg-gray-50 p-4 text-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Se crearán los usuarios que todavía no existan.</span>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Se actualizarán los nombres de los usuarios existentes.
              </span>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Se conservarán las huellas, rostros, tarjetas y contraseñas.
              </span>
            </div>

            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <span>No se eliminarán usuarios existentes del dispositivo.</span>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalSincronizacionAbierto(false)}
              disabled={sincronizandoEmpleados}
            >
              Cancelar
            </Button>

            <Button
              type="button"
              onClick={sincronizarEmpleadosConReloj}
              disabled={sincronizandoEmpleados}
              className="bg-brand hover:bg-blue-700"
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${
                  sincronizandoEmpleados ? "animate-spin" : ""
                }`}
              />

              {sincronizandoEmpleados
                ? "Sincronizando..."
                : "Sincronizar empleados"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={modalResultadoAbierto}
        onOpenChange={setModalResultadoAbierto}
      >
        <DialogContent className="sm:max-w-[500px]">
          {errorSincronizacion ? (
            <>
              <DialogHeader>
                <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-red-50">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>

                <DialogTitle>No se pudo sincronizar</DialogTitle>

                <DialogDescription className="text-left">
                  {errorSincronizacion}
                </DialogDescription>
              </DialogHeader>

              <DialogFooter>
                <Button
                  type="button"
                  onClick={() => setModalResultadoAbierto(false)}
                >
                  Entendido
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                </div>

                <DialogTitle>Sincronización solicitada</DialogTitle>

                <DialogDescription className="text-left">
                  Los comandos fueron enviados a la cola y el reloj comenzará a
                  procesarlos gradualmente.
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Encontrados</p>
                  <p className="mt-1 text-xl font-bold text-gray-900">
                    {resultadoSincronizacion?.empleadosEncontrados ?? 0}
                  </p>
                </div>

                <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Procesados</p>
                  <p className="mt-1 text-xl font-bold text-gray-900">
                    {resultadoSincronizacion?.empleadosProcesados ?? 0}
                  </p>
                </div>

                <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Comandos creados</p>
                  <p className="mt-1 text-xl font-bold text-gray-900">
                    {resultadoSincronizacion?.comandosCreados ?? 0}
                  </p>
                </div>

                <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Sin NIP</p>
                  <p className="mt-1 text-xl font-bold text-gray-900">
                    {resultadoSincronizacion?.empleadosSinNip ?? 0}
                  </p>
                </div>
              </div>

              {(resultadoSincronizacion?.comandosOmitidos > 0 ||
                resultadoSincronizacion?.errores?.length > 0) && (
                <div className="space-y-2 rounded-lg border border-amber-100 bg-amber-50 p-3 text-sm text-amber-900">
                  {resultadoSincronizacion?.comandosOmitidos > 0 && (
                    <p>
                      Comandos omitidos:{" "}
                      <strong>
                        {resultadoSincronizacion.comandosOmitidos}
                      </strong>
                    </p>
                  )}

                  {resultadoSincronizacion?.errores?.length > 0 && (
                    <p>
                      Errores registrados:{" "}
                      <strong>{resultadoSincronizacion.errores.length}</strong>
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-start gap-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  El proceso continuará en segundo plano mientras el reloj
                  permanezca conectado.
                </span>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  onClick={() => setModalResultadoAbierto(false)}
                  className="bg-brand hover:bg-blue-700"
                >
                  Listo
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

    </>
  );
}
