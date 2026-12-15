"use client";

import { useState, useEffect, useMemo } from "react";
import { formatearFechaCorta as formatearFecha } from "@/lib/formatDate";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import usePanelEmpleadoData from "@/hooks/usePanelEmpleadoData";
import usePanelEmpleadoDetalle from "@/hooks/usePanelEmpleadoDetalle";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import ErrorPage from "@/components/ErrorPage";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import { Users, Search, Loader2, Menu, UserCircle2 } from "lucide-react";
import { EncabezadoFicha, FranjaDatos, PestanasFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { tonoEstadoEmpleado } from "@/lib/empleado/detalleEmpleado.mjs";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import PanelEmpleadoGeneral from "./components/PanelEmpleadoGeneral";
import { ExpedienteResources } from "@/components/activos/Employees";
import PanelEmpleadoPermisos from "./components/PanelEmpleadoPermisos";
import CuentaHorasEmpleado from "./components/CuentaHorasEmpleado";
import PanelEmpleadoAsistencias from "./components/PanelEmpleadoAsistencias";
import PanelEmpleadoEntradasSalidas from "./components/PanelEmpleadoEntradasSalidas";
import PanelEmpleadoContratos from "./components/PanelEmpleadoContratos";
import PanelEmpleadoVacaciones from "./components/PanelEmpleadoVacaciones";
import PanelEmpleadoDocumentos from "./components/PanelEmpleadoDocumentos";
import PanelEmpleadoFiniquitos from "./components/PanelEmpleadoFiniquitos";
import PanelEmpleadoActas from "./components/PanelEmpleadoActas";
import PanelEmpleadoAguinaldos from "./components/PanelEmpleadoAguinaldos";
import useSWR from "swr";
import dayjs from "dayjs";
import { fetcherWithToken } from "@/lib/fetcher";
import { Combobox } from "@/components/Combobox";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import { useModulosActivos } from "@/components/modulos/useModulos";
import { ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";

// (01/12/2026, homologación) Detalle de la persona con el estándar de fichas (docs/estandar-fichas.md):
// EncabezadoFicha → FranjaDatos → PestanasFicha (subrayado) y el contenido de cada pestaña, sin tarjeta alrededor.
// Mismo tono de estado que la ficha de empleado (empleados/[id]/DetalleEmpleado.jsx).
const tonoEstado = (estado) => {
  const t = tonoEstadoEmpleado(estado);
  return t === "error" ? "neutro" : t;
};

/**
 * Página principal del Panel de Empleados
 * Muestra un sidebar con lista de empleados y un panel principal con información detallada
 * Relacionado con:
 * - Backend: modules/attendance/controllers/empleadoController.js (cargarTodosDatosCompletos)
 * - Hook: src/hooks/usePanelEmpleadoData.js
 */
export default function PanelEmpleadoPage() {
  const { dataUser } = useAuth();
  // Módulos por empresa: pestañas de Vacaciones, Finiquitos y Aguinaldos solo si su módulo está activo.
  const { activos: modulosActivos } = useModulosActivos();
  const conModulo = (clave) => !modulosActivos || modulosActivos.has(clave);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [unidadActiva, setUnidadActiva] = useState("");
  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();
  const unidadSeleccionada = unidadById?.[String(unidadActiva)] || null;
  const idEmpresa = unidadSeleccionada?.id_empresa || "all";
  const sucursalFiltro = unidadSeleccionada?.label || "";

  useEffect(() => {
    if (dataUser?.empresas?.length > 0 && !unidadActiva) {
      setUnidadActiva("all");
    }
  }, [dataUser, unidadActiva]);

  useEffect(() => {
    if (unidadActiva) {
      setBusqueda("");
      setEmpleadoSeleccionado(null);
    }
  }, [unidadActiva]);

  const unidadesOptions = [
    { value: "all", label: "Todas las unidades de negocio" },
    ...unidadOptions,
  ];

  const { data, error, isLoading } = usePanelEmpleadoData(
    idEmpresa,
    dataUser?.empresas || [],
    sucursalFiltro
  );

  const [empleadoSeleccionado, setEmpleadoSeleccionado] = useState(null);

  /**
   * Festivos (empresa) para cálculo consistente de días hábiles en Permisos del Panel de Empleados.
   * Relación:
   * - Se pasa a `PanelEmpleadoPermisos` (misma regla que módulo Permisos y PDF).
   * - Endpoint compartido: `/checador/holidays/:id_empresa` (ver módulo Permisos).
   */
  const { data: festivosResp } = useSWR(
    idEmpresa
      ? `/checador/holidays/${idEmpresa}?page=1&limit=5000&filter=`
      : null,
    fetcherWithToken
  );
  const festivosSet = useMemo(() => {
    const list = festivosResp?.festivos || [];
    const set = new Set();
    list.forEach((f) => {
      if (f?.fecha) {
        try {
          set.add(dayjs(f.fecha).format("YYYY-MM-DD"));
        } catch {}
      }
    });
    return set;
  }, [festivosResp]);

  const [busqueda, setBusqueda] = useState("");
  const [tabActivo, setTabActivo] = useState("general");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Lista lateral A→Z (nombre completo, como se muestra); la primera es la que se abre si no hay ?emp=.
  const empleados = useMemo(() => ordenarEmpleados(data?.lista_empleados || [], (e) => e.nombre_completo), [data?.lista_empleados]);

  // Filtrar empleados por búsqueda
  const empleadosFiltrados = empleados.filter((emp) => {
    const termino = busqueda.toLowerCase();
    return (
      emp.nombre_completo?.toLowerCase().includes(termino) ||
      emp.puesto?.toLowerCase().includes(termino) ||
      emp.departamento?.toLowerCase().includes(termino) ||
      emp.unidad_negocio?.toLowerCase().includes(termino) ||
      emp.empresa?.toLowerCase().includes(termino)
    );
  });

  // Selección con sincronización en URL (?emp=<id>) sin scroll
  const seleccionarEmpleado = (id) => {
    setEmpleadoSeleccionado(id);
    router.replace(`/panel/panel-empleado?emp=${id}`, { scroll: false });
  };

  // Al cargar los datos: si ?emp= es válido se selecciona; si no, el primero
  // (actualizando la URL vía replace en ambos casos).
  useEffect(() => {
    if (empleados.length > 0 && !empleadoSeleccionado) {
      const empParam = searchParams.get("emp");
      const desdeUrl = empParam
        ? empleados.find((e) => String(e.id_empleado) === String(empParam))
        : null;
      const idInicial = desdeUrl
        ? desdeUrl.id_empleado
        : empleados[0].id_empleado;
      setEmpleadoSeleccionado(idInicial);
      router.replace(`/panel/panel-empleado?emp=${idInicial}`, {
        scroll: false,
      });
    }
  }, [empleados, empleadoSeleccionado, searchParams, router]);

  // Cargar detalle del empleado seleccionado bajo demanda
  const { datosEmpleado, isLoading: isLoadingDetalle } =
    usePanelEmpleadoDetalle(empleadoSeleccionado);

  // Empleado seleccionado dentro de la lista ligera (para el estado del header)
  const empleadoActual = empleados.find(
    (e) => e.id_empleado === empleadoSeleccionado
  );

  // Función para obtener iniciales
  const obtenerIniciales = (nombreCompleto) => {
    if (!nombreCompleto) return "??";
    const partes = nombreCompleto.split(" ");
    if (partes.length >= 2) {
      return (partes[0].charAt(0) + partes[1].charAt(0)).toUpperCase();
    }
    return nombreCompleto.substring(0, 2).toUpperCase();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Cargando empleados...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <ErrorPage message={error?.message || "Error al cargar los datos"} />
    );
  }

  const estadoEmpleado = empleadoActual?.estado || "";

  // Foto real del empleado. La app guarda `foto_perfil` como URL absoluta;
  // si no viene (o es ruta local vieja), se muestran las iniciales.
  const fotoPerfil = datosEmpleado?.informacion_general?.foto_perfil;
  const fotoUrl =
    typeof fotoPerfil === "string" && /^https?:\/\//.test(fotoPerfil)
      ? fotoPerfil
      : null;
  const idEmpleadoActual =
    datosEmpleado?.informacion_general?.id_empleado || empleadoSeleccionado;

  // Pestañas (las mismas de antes; Vacaciones, Finiquitos y Aguinaldos según el módulo activo).
  const pestanas = [
    { id: "general", texto: "General" },
    { id: "permisos", texto: "Permisos" },
    { id: "asistencias", texto: "Asistencias" },
    { id: "entradas", texto: "Entradas/Salidas" },
    { id: "contratos", texto: "Contratos" },
    conModulo("vacaciones") ? { id: "vacaciones", texto: "Vacaciones" } : null,
    { id: "documentos", texto: "Documentos" },
    conModulo("nomina") ? { id: "finiquitos", texto: "Finiquitos" } : null,
    { id: "actas", texto: "Actas" },
    conModulo("nomina") ? { id: "aguinaldos", texto: "Aguinaldos" } : null,
    { id: "activos", texto: "Activos asignados" },
    { id: "uniformes", texto: "Uniformes entregados" },
  ].filter(Boolean);

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col bg-white" data-vista="panel-empleado" data-estilo="estandar">
      {/* Encabezado estándar Adamia; el hamburger móvil vive en `acciones` */}
      <div className="px-3 pt-3 sm:px-4 sm:pt-4 lg:px-6">
        <EncabezadoPagina
          icono={UserCircle2}
          titulo="Panel de empleado"
          subtitulo="Expediente 360° por persona"
          acciones={
            <Sheet
              modal={false}
              open={sidebarOpen}
              onOpenChange={setSidebarOpen}
            >
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 lg:hidden"
                  aria-label="Lista de empleados"
                  data-tamano="icon"
                >
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                menu
                className="flex w-[280px] flex-col p-0 sm:w-[320px]"
              >
                <VisuallyHidden>
                  <SheetHeader>
                    <SheetTitle>Lista de empleados</SheetTitle>
                  </SheetHeader>
                </VisuallyHidden>

                <SidebarContent
                  empleados={empleados}
                  empleadosFiltrados={empleadosFiltrados}
                  empleadoSeleccionado={empleadoSeleccionado}
                  busqueda={busqueda}
                  setBusqueda={setBusqueda}
                  unidadOptions={unidadesOptions}
                  unidadActiva={unidadActiva}
                  setUnidadActiva={setUnidadActiva}
                  obtenerIniciales={obtenerIniciales}
                  onSelectEmpleado={(id) => {
                    seleccionarEmpleado(id);
                    setTabActivo("general");
                  }}
                  closeSidebar={() => setSidebarOpen(false)}
                />
              </SheetContent>
            </Sheet>
          }
        />
      </div>

      {/* Layout principal */}
      <div className="mt-3 flex flex-1 overflow-hidden sm:mt-4">
        {/* Directorio desktop - oculto en móvil */}
        <aside className="hidden w-64 flex-col border-r border-t border-slate-200 bg-white lg:flex">
          <SidebarContent
            empleados={empleados}
            empleadosFiltrados={empleadosFiltrados}
            empleadoSeleccionado={empleadoSeleccionado}
            busqueda={busqueda}
            setBusqueda={setBusqueda}
            unidadOptions={unidadesOptions}
            unidadActiva={unidadActiva}
            setUnidadActiva={setUnidadActiva}
            obtenerIniciales={obtenerIniciales}
            onSelectEmpleado={(id) => {
              seleccionarEmpleado(id);
              setTabActivo("general");
            }}
          />
        </aside>

        {/* Contenido principal */}
        <div className="min-w-0 flex-1 overflow-y-auto px-4 pb-8 pt-5 lg:px-8">
          {isLoadingDetalle ? (
            <div className="flex h-full items-center justify-center">
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <p className="text-[13px] text-slate-500">
                  Cargando información...
                </p>
              </div>
            </div>
          ) : !datosEmpleado ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Users className="mb-3 h-10 w-10 text-gray-300" />
              <h3 className="mb-1 text-[15px] font-bold text-slate-900">
                Selecciona un empleado
              </h3>
              <p className="text-[13px] text-slate-500">
                Elige un empleado del directorio para ver su expediente completo
              </p>
            </div>
          ) : (
            <>
              {/* Encabezado de la persona (estándar de fichas): nombre, estado, puesto y Editar; datos clave en franja */}
              <div className="space-y-5" data-ficha-panel-empleado>
                <EncabezadoFicha
                  titulo={datosEmpleado.informacion_general?.nombre_completo}
                  subtitulo={`${datosEmpleado.informacion_general?.puesto || "Sin asignar"} · ${datosEmpleado.informacion_general?.empresa || "Sin empresa"}`}
                  foto={fotoUrl}
                  iniciales={obtenerIniciales(datosEmpleado.informacion_general?.nombre_completo)}
                  estado={{ texto: estadoEmpleado || "N/A", tono: tonoEstado(estadoEmpleado) }}
                  acciones={
                    <BotonTexto
                      accion="editar"
                      variante="primario"
                      data-accion="editar"
                      onClick={() =>
                        router.push(
                          `/panel/empleados?id=${idEmpleadoActual}&modo=editar`
                        )
                      }
                    />
                  }
                />
                <FranjaDatos
                  datos={[
                    {
                      etiqueta: "Núm",
                      valor: `EMP-${String(datosEmpleado.informacion_general?.id_empleado || 0).padStart(3, "0")}`,
                      destacado: true,
                    },
                    {
                      etiqueta: "Ingreso",
                      valor: formatearFecha(datosEmpleado.informacion_general?.fecha_ingreso),
                    },
                    {
                      etiqueta: "Puesto",
                      valor: datosEmpleado.informacion_general?.puesto || "Sin asignar",
                    },
                    {
                      etiqueta: "Empresa",
                      valor: datosEmpleado.informacion_general?.empresa || "Sin empresa",
                    },
                  ]}
                />

                {/* Pestañas (subrayado, como la ficha de empleado) */}
                <PestanasFicha
                  pestanas={pestanas}
                  valor={tabActivo}
                  onElegir={setTabActivo}
                  etiqueta="Secciones del empleado"
                />

                <div className="min-w-0" data-pestana-contenido={tabActivo}>
                  {tabActivo === "activos" && (
                    <ExpedienteResources
                      key={`activos-${idEmpleadoActual}`}
                      employee={{
                        ...datosEmpleado?.informacion_general,
                        id_empleado: idEmpleadoActual,
                      }}
                      companyId={empleadoActual?.id_empresa || idEmpresa}
                      type="asset"
                    />
                  )}
                  {tabActivo === "uniformes" && (
                    <ExpedienteResources
                      key={`uniformes-${idEmpleadoActual}`}
                      employee={{
                        ...datosEmpleado?.informacion_general,
                        id_empleado: idEmpleadoActual,
                      }}
                      companyId={empleadoActual?.id_empresa || idEmpresa}
                      type="uniform"
                    />
                  )}
                  {tabActivo === "general" && (
                    <PanelEmpleadoGeneral datosEmpleado={datosEmpleado} />
                  )}
                  {tabActivo === "permisos" && (
                    <>
                      <CuentaHorasEmpleado
                        idEmpleado={idEmpleadoActual}
                        dadoDeBaja={/baja/i.test(estadoEmpleado)}
                      />
                      <PanelEmpleadoPermisos
                        datosEmpleado={datosEmpleado}
                        festivosSet={festivosSet}
                      />
                    </>
                  )}
                  {tabActivo === "asistencias" && (
                    <PanelEmpleadoAsistencias datosEmpleado={datosEmpleado} />
                  )}
                  {tabActivo === "entradas" && (
                    <PanelEmpleadoEntradasSalidas
                      datosEmpleado={datosEmpleado}
                    />
                  )}
                  {tabActivo === "contratos" && (
                    <PanelEmpleadoContratos datosEmpleado={datosEmpleado} />
                  )}
                  {tabActivo === "vacaciones" && (
                    <PanelEmpleadoVacaciones datosEmpleado={datosEmpleado} />
                  )}
                  {tabActivo === "documentos" && (
                    <PanelEmpleadoDocumentos datosEmpleado={datosEmpleado} />
                  )}
                  {tabActivo === "finiquitos" && (
                    <PanelEmpleadoFiniquitos
                      idEmpleado={idEmpleadoActual}
                      idEmpresa={idEmpresa}
                    />
                  )}
                  {tabActivo === "actas" && (
                    <PanelEmpleadoActas
                      idEmpleado={idEmpleadoActual}
                      idEmpresa={idEmpresa}
                    />
                  )}
                  {tabActivo === "aguinaldos" && (
                    <PanelEmpleadoAguinaldos
                      idEmpleado={idEmpleadoActual}
                      idEmpresa={idEmpresa}
                    />
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Función auxiliar para formatear fechas
 * Relacionado con: src/app/panel/panel-empleado/page.jsx
 */
// Componente del directorio (reutilizable en desktop y Sheet móvil)
const SidebarContent = ({
  empleados,
  empleadosFiltrados,
  empleadoSeleccionado,
  busqueda,
  setBusqueda,
  unidadOptions,
  unidadActiva,
  setUnidadActiva,
  obtenerIniciales,
  onSelectEmpleado,
  closeSidebar,
}) => (
  <>
    {/* Header */}
    <div className="border-b border-slate-200 bg-white px-3 py-3">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-[13px] font-bold text-slate-900">
          Directorio
        </span>
        <span className="text-[13px] tabular-nums text-slate-400">{empleados.length}</span>
      </div>

      <div className="flex flex-col gap-2">
        <div className="[&_button]:h-9 [&_button]:rounded-xl [&_button]:text-[13px] [&_button]:font-normal">
          <Combobox
            options={unidadOptions}
            value={unidadActiva}
            onChange={(val) => setUnidadActiva(val)}
            placeholder="Seleccionar unidad"
          />
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Buscar empleado..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="h-9 rounded-xl pl-9 text-[13px]"
          />
        </div>
      </div>
    </div>

    {/* Lista */}
    <ScrollArea className="flex-1 overflow-y-auto">
      <div className="p-2">
        {empleadosFiltrados.map((emp) => {
          const activo = empleadoSeleccionado === emp.id_empleado;

          return (
            <div
              key={emp.id_empleado}
              onClick={() => {
                onSelectEmpleado(emp.id_empleado);
                closeSidebar?.();
              }}
              className={`relative mb-0.5 cursor-pointer rounded-lg px-2.5 py-2 ${
                activo ? "bg-[#f0f5ff]" : "hover:bg-slate-50"
              }`}
            >
              {activo && (
                <span className="absolute bottom-1.5 left-0 top-1.5 w-[3px] rounded-full bg-brand" />
              )}
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                    activo
                      ? "bg-brand text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {obtenerIniciales(emp.nombre_completo)}
                </div>
                <div className="min-w-0">
                  <div
                    className={`truncate text-[13px] font-semibold ${
                      activo ? "text-[#1d4ed8]" : "text-slate-800"
                    }`}
                  >
                    {emp.nombre_completo}
                  </div>
                  <div className="truncate text-[12px] text-slate-400">
                    {emp.puesto || "Sin asignar"}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  </>
);
