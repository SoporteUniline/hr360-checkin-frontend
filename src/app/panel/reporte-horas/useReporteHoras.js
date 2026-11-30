"use client";

// Datos del Reporte de horas (29/11/2026, rediseño ADAMIA). Movido de page.jsx sin cambiar las llamadas:
//   - Personas: GET /checador/empleados?empresa=&page=&limit=500&estado=Activo (todas las páginas).
//   - Puestos:  GET /checador/empleados/puestos?empresa=
//   - Reporte:  GET /checador/reportes/horas-ley?fechaInicio=&fechaFin=&empleados=1,2 (UNA llamada para todos).
// Lo nuevo: se quitó «Generar reporte». El reporte se vuelve a pedir solo al cambiar un filtro, 300 ms después del
// último cambio (si cambias varios seguidos sale una sola petición), cancela la petición anterior y, por si una
// respuesta vieja llega tarde, solo se aplica la de la última petición (número de secuencia).
// (30/11/2026) `recargar()`: tras corregir un día en el reloj, se vuelve a pedir el reporte DE INMEDIATO (sin los 300 ms)
// y sin borrar el que se ve (la persona abierta y la posición se conservan; solo cambian los números).
import { useCallback, useEffect, useRef, useState } from "react";
import axios from "@/lib/axios";
import Cookies from "js-cookie";

export const ESPERA_FILTRO_MS = 300;

const auth = () => ({ headers: { Authorization: `Bearer ${Cookies.get("token") || ""}` } });

/** Personas activas y puestos de la empresa (o de todas: "all"). */
export function usePersonasReporte(empresaActiva, dataUser, enqueueSnackbar) {
  const [empleados, setEmpleados] = useState([]);
  const [cargos, setCargos] = useState([]);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    if (!dataUser) return;
    (async () => {
      try {
        setCargando(true);
        const EMPLEADOS_PAGE_SIZE = 500;
        const cargarTodosEmpleados = async () => {
          const primeraPagina = await axios.get("/checador/empleados", {
            params: { empresa: empresaActiva, page: 1, limit: EMPLEADOS_PAGE_SIZE, estado: "Activo" },
            ...auth(),
          });
          const primeraData = Array.isArray(primeraPagina.data?.data) ? primeraPagina.data.data : [];
          const total = Number(primeraPagina.data?.total) || primeraData.length;
          const totalPaginas = Math.ceil(total / EMPLEADOS_PAGE_SIZE);
          if (totalPaginas <= 1) return primeraData;
          const paginasRestantes = await Promise.all(
            Array.from({ length: totalPaginas - 1 }, (_, index) =>
              axios.get("/checador/empleados", {
                params: { empresa: empresaActiva, page: index + 2, limit: EMPLEADOS_PAGE_SIZE, estado: "Activo" },
                ...auth(),
              }),
            ),
          );
          return [...primeraData, ...paginasRestantes.flatMap((response) => (Array.isArray(response.data?.data) ? response.data.data : []))];
        };

        const [emps, pRes] = await Promise.all([
          cargarTodosEmpleados(),
          axios.get(`/checador/empleados/puestos?empresa=${empresaActiva}`, auth()),
        ]);
        setEmpleados(emps.map((e) => ({
          id_empleado: e.id_empleado,
          nombre_empleado: [e.nombre, e.apellido_paterno, e.apellido_materno].filter(Boolean).join(" "),
          nombre_empresa: e.nombre_empresa || "N/A",
          unidad_negocio: e.unidad_negocio || e.sucursal || "",
          puesto: e.puesto || null,
          periodo_pago: e.periodo_pago || "",
        })));
        const puestos = Array.isArray(pRes.data) ? pRes.data : [];
        setCargos([...new Set(puestos.map((p) => p.nombre_puesto).filter(Boolean))]);
      } catch (err) {
        console.error("Error cargando datos:", err);
        enqueueSnackbar("No se pudieron cargar empleados o puestos", { variant: "error" });
      } finally {
        setCargando(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresaActiva, dataUser]);

  return { empleados, cargos, cargando };
}

/**
 * Reporte en tiempo real: `ids` es «200,201» (las personas elegidas o todas las del filtro). Regresa
 * { reportes (null hasta la primera respuesta), cargando, recargar }.
 */
export function useReporteHoras({ ids, fechaInicio, fechaFin, enqueueSnackbar }) {
  const [reportes, setReportes] = useState(null);
  const [cargando, setCargando] = useState(false);
  const secuencia = useRef(0);
  const [vuelta, setVuelta] = useState(0); // sube con recargar(): mismo filtro, petición nueva
  const inmediata = useRef(false);
  const recargar = useCallback(() => {
    inmediata.current = true;
    setVuelta((v) => v + 1);
  }, []);

  useEffect(() => {
    const espera = inmediata.current ? 0 : ESPERA_FILTRO_MS;
    inmediata.current = false;
    if (!ids || !fechaInicio || !fechaFin) {
      secuencia.current += 1; // lo que estuviera en camino ya no aplica
      setCargando(false);
      return undefined;
    }
    const numero = ++secuencia.current;
    const vigente = () => numero === secuencia.current;
    const control = new AbortController();
    setCargando(true);
    const temporizador = setTimeout(async () => {
      try {
        // Una sola llamada para todos los empleados, con el cálculo de la LFT por semana.
        const { data: respuesta } = await axios.get(`/checador/reportes/horas-ley`, {
          params: { fechaInicio, fechaFin, empleados: ids },
          signal: control.signal,
          ...auth(),
        });
        if (!vigente()) return; // una respuesta vieja no pisa a la nueva
        const okReports = respuesta?.ok ? respuesta.data.reportes : [];
        const fallidos = respuesta?.ok ? [] : [respuesta];
        setReportes(okReports);
        if (okReports.length === 0) {
          if (fallidos.length > 0) {
            enqueueSnackbar(`No se pudo generar el reporte para ${fallidos.length} empleado(s).`, { variant: "error" });
          } else {
            enqueueSnackbar("Sin datos en el periodo", { variant: "info" });
          }
        } else if (fallidos.length > 0) {
          enqueueSnackbar(`Reporte generado parcialmente: ${okReports.length} correcto(s) y ${fallidos.length} con error.`, { variant: "warning" });
        }
      } catch (err) {
        if (err?.code === "ERR_CANCELED" || !vigente()) return;
        enqueueSnackbar("No se pudo generar el reporte", { variant: "error" });
      } finally {
        if (vigente()) setCargando(false);
      }
    }, espera);
    return () => {
      clearTimeout(temporizador);
      control.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, fechaInicio, fechaFin, vuelta]);

  return { reportes, cargando, recargar };
}
