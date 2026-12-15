// src/app/panel/reportes-personalizados/page.jsx
// Panel principal de Reportes Personalizados — ADAMIA
// Plantillas persistidas en BD (tabla reporte_plantillas) vía API REST.
// Relacionado con: reportesPersonalizadosApi.js, ReporteDialog, ReporteCard, ReporteResultados

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useSnackbar } from "notistack";
import { useAuth } from "@/context/AuthContext";
import {
  Plus,
  ClipboardCheck,
  ClockArrowUp,
  Loader2,
  Play,
  Upload,
  Clock,
  AlertTriangle,
  Building2,
  Zap,
  CalendarClock,
  Plane,
} from "lucide-react";
import { EncabezadoPagina } from "@/components/formulario";
import { AvisoFicha, PestanasFicha } from "@/components/ficha/estandar/Ficha";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
} from "@/components/tabla/estandar/estilos";

import ReporteDialog from "./components/ReporteDialog";
import ReporteCard from "./components/ReporteCard";
import ReporteResultados from "./components/ReporteResultados";
import AccesosRapidos from "@/components/AccesosRapidos";
import useReportePersonalizado, { COLUMNAS_ASISTENCIA, COLUMNAS_SOLICITUD } from "@/hooks/useReportePersonalizado";
import {
  listarPlantillas,
  crearPlantilla,
  actualizarPlantilla,
  eliminarPlantilla,
} from "@/lib/reportesPersonalizadosApi";

const LS_KEY = "hr360_reportes_personalizados";

const ICONO_FUENTE = { asistencia: ClipboardCheck, reloj: ClockArrowUp, permisos: CalendarClock, vacaciones: Plane };
const LABEL_FUENTE = { asistencia: "Asistencia", reloj: "Reloj Checador", permisos: "Permisos", vacaciones: "Vacaciones" };

// (12/12/2026) Reportes rápidos: reportes de un clic ya armados sobre la fuente «asistencia». Al usar uno se crea como
// plantilla (si no existe ya con ese nombre en la empresa) y se abre, reusando todo el motor (filtros, agrupar,
// columnas, vistas y export). Las columnas salen del catálogo COLUMNAS_ASISTENCIA para conservar label/grupo.
const pick = (catalogo, keys) =>
  keys
    .map((k) => catalogo.find((c) => c.key === k))
    .filter(Boolean)
    .map((c) => ({ ...c, defaultOn: true }));
const colsDe = (...keys) => pick(COLUMNAS_ASISTENCIA, keys);
const colsSol = (...keys) => pick(COLUMNAS_SOLICITUD, keys);

const SIN_FILTRO = { estadoAsistencia: [], estadoMovimiento: [] };

const REPORTES_RAPIDOS = [
  {
    clave: "rapido-asistencia",
    nombre: "Asistencia — detalle",
    descripcion: "Entrada, salida, horas y estado por persona y día.",
    Icono: ClipboardCheck,
    fuente: "asistencia",
    columnas: colsDe("nombre", "apellido_paterno", "departamento", "fecha", "entrada", "salida", "hrs_debia", "hrs_trabajo", "estadoAsistencia"),
    filtrosDefecto: SIN_FILTRO,
    agrupacionDefecto: "ninguna",
  },
  {
    clave: "rapido-horas-extra",
    nombre: "Horas extra",
    descripcion: "Horas extra por persona y día, con forma de pago y quién las autorizó.",
    Icono: Clock,
    fuente: "asistencia",
    columnas: colsDe("nombre", "departamento", "fecha", "hrs_trabajo", "hrs_extra", "forma_pago_extras", "extras_autorizadas_por"),
    filtrosDefecto: SIN_FILTRO,
    agrupacionDefecto: "empleado",
  },
  {
    clave: "rapido-retardos-faltas",
    nombre: "Retardos y faltas",
    descripcion: "Solo los días con retardo o falta, agrupados por fecha.",
    Icono: AlertTriangle,
    fuente: "asistencia",
    columnas: colsDe("nombre", "departamento", "fecha", "entrada", "estadoAsistencia"),
    filtrosDefecto: { estadoAsistencia: ["Ausente", "Tardanza"], estadoMovimiento: [] },
    agrupacionDefecto: "fecha",
  },
  {
    clave: "rapido-por-departamento",
    nombre: "Resumen por departamento",
    descripcion: "Horas trabajadas y extra, agrupadas por departamento.",
    Icono: Building2,
    fuente: "asistencia",
    columnas: colsDe("departamento", "nombre", "fecha", "hrs_trabajo", "hrs_extra", "estadoAsistencia"),
    filtrosDefecto: SIN_FILTRO,
    agrupacionDefecto: "departamento",
  },
  {
    clave: "rapido-permisos",
    nombre: "Permisos",
    descripcion: "Permisos del periodo: tipo, fechas, días y estado.",
    Icono: CalendarClock,
    fuente: "permisos",
    columnas: colsSol("empleado_nombre", "departamento", "tipo_permiso_nombre", "fecha_inicio", "fecha_fin", "dias", "goce_sueldo", "estado"),
    filtrosDefecto: SIN_FILTRO,
    agrupacionDefecto: "ninguna",
  },
  {
    clave: "rapido-vacaciones",
    nombre: "Vacaciones",
    descripcion: "Vacaciones solicitadas y tomadas: del–al, días y estado.",
    Icono: Plane,
    fuente: "vacaciones",
    columnas: colsSol("empleado_nombre", "departamento", "fecha_inicio", "fecha_fin", "dias", "estado"),
    filtrosDefecto: SIN_FILTRO,
    agrupacionDefecto: "empleado",
  },
];

function cargarPlantillasLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function limpiarPlantillasLocal() {
  try {
    localStorage.removeItem(LS_KEY);
  } catch {}
}

export default function ReportesPersonalizadosPage() {
  const { enqueueSnackbar } = useSnackbar();
  const { dataUser } = useAuth();
  const { datos, loading, error, fetchReporte } = useReportePersonalizado();

  const [plantillas, setPlantillas] = useState([]);
  const [cargandoPlantillas, setCargandoPlantillas] = useState(true);
  const [tabActiva, setTabActiva] = useState("mis-reportes");
  const [dialogAbierto, setDialogAbierto] = useState(false);
  const [plantillaEditar, setPlantillaEditar] = useState(null);
  const [ejecuciones, setEjecuciones] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [mostrarImportBanner, setMostrarImportBanner] = useState(false);
  const [importando, setImportando] = useState(false);
  // Paginación de «Mis reportes» (estándar de listas: arriba, en BarraTabla).
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Ref para acceder a las funciones de exportación de ReporteResultados
  const resultadosRef = useRef(null);

  const empresaDefault =
    dataUser?.empresas_detalle?.[0]?.id_empresa || dataUser?.id_empresa || null;

  const recargarPlantillas = useCallback(async () => {
    setCargandoPlantillas(true);
    try {
      const data = await listarPlantillas("all");
      setPlantillas(data);

      const locales = cargarPlantillasLocal();
      if (data.length === 0 && locales.length > 0) {
        setMostrarImportBanner(true);
      } else {
        setMostrarImportBanner(false);
      }
    } catch (err) {
      enqueueSnackbar(
        err?.response?.data?.error || "Error al cargar plantillas de reporte",
        { variant: "error" },
      );
    } finally {
      setCargandoPlantillas(false);
    }
  }, [enqueueSnackbar]);

  useEffect(() => {
    if (dataUser) recargarPlantillas();
  }, [dataUser, recargarPlantillas]);

  const plantillaActiva =
    plantillas.find((p) => String(p.id) === String(tabActiva)) || null;

  const handleGuardarPlantilla = useCallback(
    async (payload) => {
      setGuardando(true);
      try {
        let guardada;
        if (plantillaEditar?.id) {
          guardada = await actualizarPlantilla(plantillaEditar.id, {
            nombre: payload.nombre,
            descripcion: payload.descripcion,
            fuente: payload.fuente,
            columnas: payload.columnas,
            filtrosDefecto: payload.filtrosDefecto,
            agrupacionDefecto: payload.agrupacionDefecto || "ninguna",
          });
        } else {
          guardada = await crearPlantilla(payload.idEmpresa, {
            nombre: payload.nombre,
            descripcion: payload.descripcion,
            fuente: payload.fuente,
            columnas: payload.columnas,
            filtrosDefecto: payload.filtrosDefecto,
            agrupacionDefecto: payload.agrupacionDefecto || "ninguna",
          });
        }

        await recargarPlantillas();
        setDialogAbierto(false);
        setPlantillaEditar(null);
        setTabActiva(String(guardada.id));
        enqueueSnackbar(
          plantillaEditar
            ? "Reporte actualizado."
            : "Reporte creado correctamente.",
          { variant: "success" },
        );
      } catch (err) {
        enqueueSnackbar(
          err?.response?.data?.error || "Error al guardar el reporte",
          { variant: "error" },
        );
      } finally {
        setGuardando(false);
      }
    },
    [plantillaEditar, recargarPlantillas, enqueueSnackbar],
  );

  const handleEliminarPlantilla = useCallback(
    async (id) => {
      try {
        await eliminarPlantilla(id);
        if (String(tabActiva) === String(id)) setTabActiva("mis-reportes");
        setEjecuciones((prev) => {
          const copia = { ...prev };
          delete copia[id];
          return copia;
        });
        await recargarPlantillas();
        enqueueSnackbar("Reporte eliminado.", { variant: "info" });
      } catch (err) {
        enqueueSnackbar(
          err?.response?.data?.error || "Error al eliminar el reporte",
          { variant: "error" },
        );
      }
    },
    [tabActiva, recargarPlantillas, enqueueSnackbar],
  );

  const handleImportarLocal = useCallback(async () => {
    if (!empresaDefault) {
      enqueueSnackbar("No hay empresa disponible para importar.", {
        variant: "warning",
      });
      return;
    }

    const locales = cargarPlantillasLocal();
    if (!locales.length) return;

    setImportando(true);
    try {
      for (const local of locales) {
        await crearPlantilla(empresaDefault, {
          nombre: local.nombre,
          descripcion: local.descripcion || "",
          fuente: local.fuente || "asistencia",
          columnas: local.columnas || [],
          filtrosDefecto: local.filtrosDefecto || {
            estadoAsistencia: [],
            estadoMovimiento: [],
          },
          agrupacionDefecto: local.agrupacionDefecto || "ninguna",
        });
      }
      limpiarPlantillasLocal();
      setMostrarImportBanner(false);
      await recargarPlantillas();
      enqueueSnackbar("Reportes importados correctamente.", {
        variant: "success",
      });
    } catch (err) {
      enqueueSnackbar(
        err?.response?.data?.error ||
          "Error al importar reportes del navegador",
        { variant: "error" },
      );
    } finally {
      setImportando(false);
    }
  }, [empresaDefault, recargarPlantillas, enqueueSnackbar]);

  // (12/12/2026) Usar un reporte rápido: si ya existe una plantilla con ese nombre en la empresa, la abre; si no, la crea
  // y la abre. Así el reporte rápido queda también como «mis reportes» y se puede editar o guardar vistas como cualquiera.
  const [usandoRapido, setUsandoRapido] = useState(null);
  const usarReporteRapido = useCallback(
    async (preset) => {
      const existente = plantillas.find(
        (p) => p.nombre === preset.nombre && p.fuente === preset.fuente,
      );
      if (existente) {
        setTabActiva(String(existente.id));
        return;
      }
      if (!empresaDefault) {
        enqueueSnackbar("No hay empresa disponible para crear el reporte.", { variant: "warning" });
        return;
      }
      setUsandoRapido(preset.clave);
      try {
        const creada = await crearPlantilla(empresaDefault, {
          nombre: preset.nombre,
          descripcion: preset.descripcion,
          fuente: preset.fuente,
          columnas: preset.columnas,
          filtrosDefecto: preset.filtrosDefecto,
          agrupacionDefecto: preset.agrupacionDefecto,
        });
        await recargarPlantillas();
        setTabActiva(String(creada.id));
      } catch (err) {
        enqueueSnackbar(err?.response?.data?.error || "No se pudo abrir el reporte rápido", { variant: "error" });
      } finally {
        setUsandoRapido(null);
      }
    },
    [plantillas, empresaDefault, recargarPlantillas, enqueueSnackbar],
  );

  const abrirEditar = (plantilla) => {
    setPlantillaEditar(plantilla);
    setDialogAbierto(true);
  };

  const abrirNuevo = () => {
    setPlantillaEditar(null);
    setDialogAbierto(true);
  };

  const handleEjecutar = useCallback(
    async (filtros, agrupacion) => {
      if (!plantillaActiva) return;
      setEjecuciones((prev) => ({
        ...prev,
        [plantillaActiva.id]: { filtros, agrupacion },
      }));
      await fetchReporte({ tipoReporte: plantillaActiva.fuente, filtros });
    },
    [plantillaActiva, fetchReporte],
  );

  const ejecucionActiva = plantillaActiva
    ? ejecuciones[plantillaActiva.id]
    : null;

  const paginaPlantillas = plantillas.slice((page - 1) * limit, page * limit);

  return (
    <>
    <div className="space-y-5" data-vista="lista-reportes" data-estilo="adamia">
      {/* ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina con «Nuevo reporte» →
          aviso de importación (AvisoFicha) → pestañas (PestanasFicha: Mis reportes y una por reporte) → «Mis reportes»
          como tabla (antes tarjetas en 3 columnas) con BarraTabla arriba y AccionesFila: Ejecutar, Editar y Eliminar. */}
      <EncabezadoPagina
        titulo="Reportes personalizados"
        descripcion="Crea y ejecuta reportes a la medida con tus propias columnas y filtros"
        acciones={(
          <Button onClick={abrirNuevo} className="rounded-xl" data-accion="nuevo-reporte">
            <Plus aria-hidden="true" />
            Nuevo reporte
          </Button>
        )}
      />

      {mostrarImportBanner && (
        <AvisoFicha>
          Tienes reportes guardados en este navegador. ¿Deseas importarlos al servidor?{" "}
          <button type="button" onClick={handleImportarLocal} disabled={importando}
            className="inline-flex items-center gap-1 font-semibold text-[#2563eb] hover:underline disabled:opacity-50">
            {importando ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Upload className="h-3.5 w-3.5" aria-hidden="true" />}
            Importar
          </button>
          {" · "}
          <button type="button" onClick={() => setMostrarImportBanner(false)} className="font-semibold text-slate-600 hover:underline">
            Omitir
          </button>
        </AvisoFicha>
      )}

      <PestanasFicha
        etiqueta="Reportes"
        valor={String(tabActiva)}
        onElegir={setTabActiva}
        pestanas={[{ id: "mis-reportes", texto: "Mis reportes" }, ...plantillas.map((p) => ({ id: String(p.id), texto: p.nombre }))]}
      />

      <div>
        {cargandoPlantillas ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            <p className="text-[13px] text-slate-500">Cargando reportes...</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {tabActiva === "mis-reportes" && (
              <motion.div
                key="mis-reportes"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
              >
                {/* (12/12/2026) Reportes rápidos: un clic y listo; reusan el motor. */}
                <section className="mb-5" aria-label="Reportes rápidos" data-reportes-rapidos>
                  <div className="mb-2.5 flex items-center gap-2">
                    <Zap className="h-4 w-4 text-[#2563eb]" aria-hidden="true" />
                    <h2 className="text-[13px] font-semibold text-slate-900">Reportes rápidos</h2>
                    <span className="text-[12px] text-slate-500">Ábrelos de un clic y ajústalos a tu gusto</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {REPORTES_RAPIDOS.map((preset) => {
                      const Icono = preset.Icono;
                      const cargando = usandoRapido === preset.clave;
                      return (
                        <button
                          key={preset.clave}
                          type="button"
                          data-reporte-rapido={preset.clave}
                          disabled={cargando}
                          onClick={() => usarReporteRapido(preset)}
                          className="group flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#2563eb]/40 hover:shadow-md disabled:opacity-60"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef4ff] text-[#2563eb]">
                            {cargando ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Icono className="h-5 w-5" aria-hidden="true" />}
                          </span>
                          <span className="text-[13.5px] font-semibold text-slate-900">{preset.nombre}</span>
                          <span className="text-[12px] leading-snug text-slate-500">{preset.descripcion}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className={TARJETA_TABLA} aria-label="Mis reportes" data-tabla-reportes>
                  <BarraTabla page={page} limit={limit} total={plantillas.length} onPageChange={setPage} onLimitChange={setLimit} />
                  {plantillas.length === 0 ? (
                    <div className={SIN_DATOS}>
                      <p className="font-semibold text-slate-700">Sin reportes creados</p>
                      <p className="mx-auto mt-1 max-w-xs">
                        Crea tu primer reporte personalizado eligiendo la fuente de datos y
                        las columnas que necesitas.
                      </p>
                      <Button onClick={abrirNuevo} className="mt-4 rounded-xl">
                        <Plus aria-hidden="true" />
                        Crear primer reporte
                      </Button>
                    </div>
                  ) : (
                    <div className={DESPLAZA_TABLA}>
                      <table className="w-full border-collapse" data-tabla-reportes-estandar>
                        <thead>
                          <tr className={FILA_ENCABEZADO}>
                            <th scope="col" className={TH_NOMBRE}>Reporte</th>
                            <th scope="col" className={TH}>Fuente</th>
                            <th scope="col" className={TH}>Empresa</th>
                            <th scope="col" className={TH}>Descripción</th>
                            <th scope="col" className={`${TH} text-right`}>Columnas</th>
                            <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                          </tr>
                        </thead>
                        <tbody>
                          {paginaPlantillas.map((p) => {
                            const Icono = ICONO_FUENTE[p.fuente] || ClipboardCheck;
                            return (
                              <tr key={p.id} className={FILA_CLIC} data-reporte={p.id} onClick={() => setTabActiva(String(p.id))}>
                                <td className={CELDA_NOMBRE}>
                                  <span className="inline-flex items-center gap-2">
                                    <Icono className="h-4 w-4 shrink-0 text-[#2563eb]" aria-hidden="true" />
                                    {p.nombre}
                                  </span>
                                </td>
                                <td>{LABEL_FUENTE[p.fuente] || p.fuente}</td>
                                <td>{p.empresaNombre || <span className={VACIO}>—</span>}</td>
                                <td className="max-w-[360px] truncate" title={p.descripcion || undefined}>{p.descripcion || <span className={VACIO}>—</span>}</td>
                                <td className="text-right">{p.columnas?.length || 0}</td>
                                <td className={CELDA_ACCIONES}>
                                  <AccionesFila acciones={[
                                    { accion: "ver", etiqueta: "Ejecutar", Icono: Play, onClick: () => setTabActiva(String(p.id)) },
                                    { accion: "editar", onClick: () => abrirEditar(p) },
                                    { accion: "eliminar", onClick: () => handleEliminarPlantilla(p.id) },
                                  ]} />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </motion.div>
            )}

            {tabActiva !== "mis-reportes" && plantillaActiva && (
              <motion.div
                key={tabActiva}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                className="space-y-4"
              >
                <ReporteCard
                  plantilla={plantillaActiva}
                  onEditar={() => abrirEditar(plantillaActiva)}
                  onEliminar={() => handleEliminarPlantilla(plantillaActiva.id)}
                  onEjecutar={handleEjecutar}
                  onExportarPDF={() => resultadosRef.current?.exportPDF()}
                  onExportarExcel={() => resultadosRef.current?.exportExcel()}
                  ejecutando={loading}
                  exportandoPDF={false}
                  exportandoExcel={false}
                />

                {(ejecucionActiva || loading || error) && (
                  <ReporteResultados
                    ref={resultadosRef}
                    plantilla={plantillaActiva}
                    filtros={ejecucionActiva?.filtros || null}
                    agrupacion={ejecucionActiva?.agrupacion || "ninguna"}
                    datos={datos}
                    loading={loading}
                    error={error}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        )}

      </div>

      <ReporteDialog
        open={dialogAbierto}
        onClose={() => {
          setDialogAbierto(false);
          setPlantillaEditar(null);
        }}
        plantillaEditar={plantillaEditar}
        onGuardar={handleGuardarPlantilla}
        guardando={guardando}
        empresas={dataUser?.empresas_detalle || []}
        empresaDefault={empresaDefault}
      />
    </div>
    {/* Accesos Rápidos - al final de la página, como en otros módulos del panel */}
    <div className="mt-6"><AccesosRapidos /></div>
    </>
  );
}
