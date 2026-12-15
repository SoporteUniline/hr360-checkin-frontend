"use client";

// Reporte de horas trabajadas (29/11/2026, rediseño ADAMIA aprobado por el dueño, mockup «ReporteHoras»).
//   Encabezado con el rango y el alcance en texto, Excel y «PDF para firmar» a la derecha · filtros con línea abajo que
//   actualizan el reporte solos (sin «Generar reporte») · seis tarjetas de totales · «Resumen por persona» con buscador,
//   filtros rápidos, TOTAL y la hoja día por día dentro del renglón · «Cómo se calculan» (LFT) cerrado por defecto.
// Backend (sin cambios): /checador/reportes/horas-ley (una llamada para todos, cálculo de la LFT), /checador/empleados
// y /checador/empleados/puestos. Relacionado con: redlab_back/modules/attendance/controllers/reporteLeyController.js
// Piezas: useReporteHoras.js (datos), FiltrosReporte, TarjetasTotales, TablaResumen + HojaDiaPorDia, SelectorPersonas,
// ResumenLey (reglas de la ley y Chip), exportarExcel.js y exportarPdf.js (movidos tal cual), reglas puras en
// src/lib/reporte-horas/reporte.mjs. Prueba en navegador: scripts/verify-reporte-horas.mjs.
// (30/11/2026) Tocar un día de la hoja «día por día» abre el reloj de ese día de esa persona (EditarDiaAsistencia, la
// misma ventana de Asistencias, el Monitor y Nómina); al guardar, el reporte se vuelve a pedir de inmediato
// (recargar()) sin cerrar la hoja abierta. Quién puede corregir y el candado de nómina autorizada los decide el servidor
// al abrir y al guardar (permitirEdicion + bloqueoNomina), igual que en Asistencias; la ventana muestra su mensaje.
import { useCallback, useEffect, useMemo, useState } from "react";
import { FileDown, FileSpreadsheet, Loader2 } from "lucide-react";
import { useSnackbar } from "notistack";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { EncabezadoPagina } from "@/components/formulario";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import RangoFechasModal from "@/components/filtros/RangoFechasModal";
import AccesosRapidos from "@/components/AccesosRapidos";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import { useAuth } from "@/context/AuthContext";
import EditarDiaAsistencia from "@/app/panel/registro-asistencia/EditarDiaAsistencia";
import { diaParaCorregir } from "@/lib/reporte-horas/corregirDia.mjs";
import { fmtDate, rangoCorto, textoAlcance, textoSeleccionPersonas, totalesReporte } from "@/lib/reporte-horas/reporte.mjs";
import { usePersonasReporte, useReporteHoras } from "./useReporteHoras";
import FiltrosReporte from "./FiltrosReporte";
import TarjetasTotales from "./TarjetasTotales";
import TablaResumen from "./TablaResumen";
import SelectorPersonas from "./SelectorPersonas";
import ReglasLey from "./ResumenLey";
import { exportarExcel } from "./exportarExcel";
import { exportarPdf } from "./exportarPdf";

export default function ReporteHorasPage() {
  const today = useMemo(() => fmtDate(new Date()), []);
  const monthStart = useMemo(() => {
    const d = new Date();
    d.setUTCDate(1);
    return fmtDate(d);
  }, []);

  const { dataUser } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const [unidadActiva, setUnidadActiva] = useState("all");
  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();
  const empresaActiva = unidadActiva === "all" ? "all" : String(unidadById[unidadActiva]?.id_empresa || "all");
  const unidadEtiqueta = unidadActiva === "all" ? "" : String(unidadById[unidadActiva]?.label || "");
  const unidadNombreActiva = unidadEtiqueta.toLowerCase();

  const [cargo, setCargo] = useState("");
  const [periodo, setPeriodo] = useState("");
  const [empleadoIds, setEmpleadoIds] = useState([]);
  // Al entrar: «Este mes» (inicio de mes → hoy), como antes.
  const [fechaInicio, setFechaInicio] = useState(monthStart);
  const [fechaFin, setFechaFin] = useState(today);
  const [rangoOpen, setRangoOpen] = useState(false);
  const [openSelector, setOpenSelector] = useState(false);
  const [exporting, setExporting] = useState(null); // 'excel' | 'pdf' | null
  const [rapido, setRapido] = useState("todas");
  // Las fechas de «Este mes» salen del reloj del navegador: los textos con fechas se pintan ya montada la página para
  // que no choquen con los del servidor (otra hora u otro día) al hidratar.
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  const { empleados, cargos, cargando: cargandoPersonas } = usePersonasReporte(empresaActiva, dataUser, enqueueSnackbar);

  const empleadosFiltrados = useMemo(() => {
    let result = unidadNombreActiva
      ? empleados.filter((e) => String(e.unidad_negocio || "").toLowerCase() === unidadNombreActiva)
      : empleados;
    if (cargo) result = result.filter((e) => (e.puesto || "").toLowerCase() === cargo.toLowerCase());
    if (periodo) result = result.filter((e) => (e.periodo_pago || "").toLowerCase() === periodo.toLowerCase());
    return result;
  }, [empleados, cargo, periodo, unidadNombreActiva]);

  // Al cambiar puesto, periodo o unidad, se descartan las personas elegidas que ya no están en el filtro.
  useEffect(() => {
    const idsVisibles = new Set(empleadosFiltrados.map((e) => String(e.id_empleado)));
    setEmpleadoIds((prev) => {
      const siguientes = prev.filter((id) => idsVisibles.has(String(id)));
      return siguientes.length === prev.length && siguientes.every((id, index) => id === prev[index]) ? prev : siguientes;
    });
  }, [empleadosFiltrados]);

  // Reporte en tiempo real: las personas elegidas o, si no hay, todas las del filtro.
  const idsParaReporte = (empleadoIds.length ? empleadoIds : empleadosFiltrados.map((e) => String(e.id_empleado))).join(",");
  const { reportes, cargando, recargar } = useReporteHoras({ ids: idsParaReporte, fechaInicio, fechaFin, enqueueSnackbar });
  // Ya cargaron las personas y ninguna cumple el filtro: no se muestra un reporte viejo.
  const sinPersonas = !cargandoPersonas && empleados.length > 0 && !idsParaReporte;
  const lista = useMemo(() => (sinPersonas ? [] : reportes ?? []), [sinPersonas, reportes]);
  const hayDatos = lista.length > 0;
  const totales = useMemo(() => totalesReporte(lista), [lista]);

  // El día que se está corrigiendo en el reloj: { idEmpresa, idEmpleado, nombre, fecha } o null.
  const [diaACorregir, setDiaACorregir] = useState(null);
  const idEmpresaSesion = dataUser?.id_empresa;
  const abrirDia = useCallback((reporte, fecha) => {
    const dia = diaParaCorregir(reporte, fecha, idEmpresaSesion);
    if (dia) setDiaACorregir(dia);
    else enqueueSnackbar("No se pudo abrir ese día: falta saber de qué persona o empresa es.", { variant: "error" });
  }, [idEmpresaSesion, enqueueSnackbar]);

  const exportar = (fn, datos) => fn({ reportes: datos, fechaInicio, fechaFin, enqueueSnackbar, setExporting });
  // Asistencias › Registros con el periodo del reporte: ahí se autorizan las horas extra (reloj de cada fila).
  const rutaAutorizar = `/panel/registro-asistencia?${new URLSearchParams({ desde: fechaInicio, hasta: fechaFin, aviso: "horas-extra" })}`;

  const estado = cargando ? (
    <span className="inline-flex items-center gap-1.5 text-texto-apagado" data-cargando>
      <Loader2 aria-hidden="true" className="size-4 animate-spin" /> Actualizando…
    </span>
  ) : null;

  return (
    <>
      {/* (01/12/2026) Homologado en parte (docs/homologacion.md): ancho y fondo de la página como las demás listas, texto de
          13 px, cifras en una franja compacta, resumen con la tabla estándar y Excel/PDF como BotonTexto. Propuesta
          (01/12/2026): filtros como fila estándar de cajas de 36 px (FiltrosReporte), hoja día por día con TH/FILA y
          etiquetas de 12 px (HojaDiaPorDia, Chip) y reglas de la LFT en una sección plana de 13 px (ResumenLey). */}
      <div className="flex flex-col gap-5 text-[13px] text-slate-700"
        data-vista="reporte-horas" data-estilo="adamia" aria-busy={cargando || undefined}>
        <EncabezadoPagina
          titulo="Reporte de horas trabajadas"
          descripcion={(
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span data-alcance>{montado ? textoAlcance({ fechaInicio, fechaFin, personas: reportes || sinPersonas ? lista.length : null, unidad: unidadEtiqueta }) : "\u00a0"}</span>
              <span role="status" aria-live="polite">{estado}</span>
            </span>
          )}
          acciones={(
            <>
              <BotonTexto Icono={FileSpreadsheet} onClick={() => exportar(exportarExcel, lista)} disabled={!hayDatos || exporting !== null} data-accion="excel">
                Excel
              </BotonTexto>
              <BotonTexto Icono={FileDown} onClick={() => exportar(exportarPdf, lista)} disabled={!hayDatos || exporting !== null} data-accion="pdf">
                PDF para firmar
              </BotonTexto>
            </>
          )}
        />

        <FiltrosReporte
          unidad={unidadActiva === "all" ? "" : unidadActiva}
          unidades={unidadOptions}
          alCambiarUnidad={(value) => {
            setUnidadActiva(value || "all");
            setCargo("");
            setPeriodo("");
            setEmpleadoIds([]);
          }}
          puesto={cargo}
          puestos={cargos}
          alCambiarPuesto={setCargo}
          periodo={periodo}
          alCambiarPeriodo={(value) => {
            setPeriodo(value);
            setEmpleadoIds([]);
          }}
          textoPersonas={textoSeleccionPersonas(empleadoIds, empleados, empleadosFiltrados.length)}
          personasElegidas={empleadoIds.length > 0}
          alAbrirPersonas={() => setOpenSelector(true)}
          personasDeshabilitado={!empleadosFiltrados.length}
          textoFechas={montado ? rangoCorto(fechaInicio, fechaFin) : "Este mes"}
          alAbrirFechas={() => setRangoOpen(true)}
        />

        {hayDatos ? (
          <>
            <TarjetasTotales totales={totales} rutaAutorizar={rutaAutorizar} alVerConAlertas={() => setRapido("alertas")} />
            {totales.conSinHistorial > 0 ? (
              <div data-aviso-sin-historial>
                <AvisoFicha>
                  {totales.conSinHistorial === 1 ? "1 persona tiene" : `${totales.conSinHistorial} personas tienen`} días medidos con el horario actual (sin
                  historial de horarios para esas fechas). Se indica en su hoja día por día.
                </AvisoFicha>
              </div>
            ) : null}
            <TablaResumen reportes={lista} rapido={rapido} alCambiarRapido={setRapido} exportando={exporting !== null}
              alPdfPersona={(r) => exportar(exportarPdf, [r])} alCorregirDia={abrirDia} />
          </>
        ) : (
          <div className="flex flex-col items-center gap-1 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm" data-reporte-vacio>
            <p className="m-0 text-[15px] font-bold text-slate-900">
              {reportes === null && !sinPersonas ? "Calculando el reporte…" : "No hay horas para mostrar"}
            </p>
            <p className="m-0 text-slate-500">
              {reportes === null && !sinPersonas
                ? "En un momento verás las horas de este mes."
                : sinPersonas ? "Ninguna persona cumple estos filtros. Prueba con otra unidad, puesto o periodo de pago." : "Prueba con otras fechas o personas."}
            </p>
          </div>
        )}

        <ReglasLey reportes={lista} />
      </div>

      <SelectorPersonas abierta={openSelector} alCambiar={setOpenSelector} empleados={empleadosFiltrados} seleccion={empleadoIds} alAplicar={setEmpleadoIds} />
      <RangoFechasModal
        open={rangoOpen}
        onOpenChange={setRangoOpen}
        fechaInicio={fechaInicio}
        fechaFin={fechaFin}
        onAplicar={({ inicio, fin }) => {
          setFechaInicio(inicio);
          setFechaFin(fin);
        }}
      />

      {diaACorregir ? (
        <EditarDiaAsistencia
          {...diaACorregir}
          onCerrar={(huboCambios) => {
            setDiaACorregir(null);
            if (huboCambios) recargar();
          }}
        />
      ) : null}

      {exporting ? (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-black/40" role="alertdialog" aria-live="assertive" aria-label="Generando archivo">
          <div className="flex w-[340px] flex-col items-center gap-3 rounded-[20px] bg-white p-6 text-center">
            <Loader2 aria-hidden="true" className="size-8 animate-spin text-brand" />
            <p className="m-0 font-semibold text-texto">{exporting === "pdf" ? "Generando PDF…" : "Generando Excel…"}</p>
            <p className="m-0 text-[15px] text-texto-apagado" data-chico>Esto puede tardar unos segundos. No cierres esta ventana.</p>
          </div>
        </div>
      ) : null}

      {/* Accesos Rápidos - Componente reutilizable (al final de la página; todavía con su estilo de siempre). */}
      <div className="mt-5"><AccesosRapidos /></div>
    </>
  );
}
