"use client";

import MiniKpi from "./MiniKpi";
import CalendarioSolicitudes, { SelectorVista } from "./CalendarioSolicitudes";
import { formatearFechaCorta as formatearFecha } from "@/lib/formatDate";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState, useMemo } from "react";
import { Plane, CalendarDays, BarChart3 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/**
 * Días de vacaciones por antigüedad según la Ley Federal del Trabajo,
 * Art. 76 (reforma "Vacaciones Dignas", vigente desde 2023):
 *   1 año: 12, 2: 14, 3: 16, 4: 18, 5: 20 y +2 días por cada 5 años de
 *   servicio a partir del sexto (6-10: 22, 11-15: 24, 16-20: 26, ...).
 * Nota: dentro de un mismo bloque de cinco años el derecho NO aumenta,
 * por eso "días a recibir" el próximo período puede ser igual al actual.
 */
function diasVacacionesLFT(anios) {
  const a = Math.floor(Number(anios) || 0);
  if (a <= 0) return 0;
  if (a <= 5) return 10 + a * 2; // 1→12, 2→14, 3→16, 4→18, 5→20
  return 20 + 2 * Math.ceil((a - 5) / 5); // 6→22, 11→24, 16→26, ...
}

/**
 * Componente para mostrar las vacaciones del empleado
 * Relacionado con: src/app/panel/panel-empleado/page.jsx
 */
// El guard va en un envoltorio: los hooks de PanelEmpleadoVacacionesContenido no pueden ir tras un return condicional.
export default function PanelEmpleadoVacaciones(props) {
  if (!props.datosEmpleado) return null;
  return <PanelEmpleadoVacacionesContenido {...props} />;
}

function PanelEmpleadoVacacionesContenido({ datosEmpleado }) {
  const balance = datosEmpleado.vacaciones?.balance || {};
  const historial = datosEmpleado.vacaciones?.historial || [];

  const [filtroDesde, setFiltroDesde] = useState("");
  const [filtroHasta, setFiltroHasta] = useState("");
  const [agrupar, setAgrupar] = useState("");
  const [orden, setOrden] = useState("desc");
  const [vista, setVista] = useState("calendario"); // 'calendario' o 'tabla'

  const vacacionesFiltradas = useMemo(() => {
    let filtradas = historial.filter((v) => {
      if (filtroDesde && v.fecha_inicio < filtroDesde) return false;
      if (filtroHasta && v.fecha_inicio > filtroHasta) return false;
      return true;
    });

    // Ordenar
    filtradas.sort((a, b) => {
      const fechaA = a?.fecha_inicio || "";
      const fechaB = b?.fecha_inicio || "";

      if (orden === "desc") {
        return fechaB.localeCompare(fechaA);
      }

      return fechaA.localeCompare(fechaB);
    });

    return filtradas;
  }, [historial, filtroDesde, filtroHasta, orden]);

  const limpiarFiltros = () => {
    setFiltroDesde("");
    setFiltroHasta("");
    setAgrupar("");
    setOrden("desc");
  };

  return (
    <div>
      <h3 className="mb-3 flex items-center gap-1.5 text-[12.5px] font-bold text-slate-900">
        <Plane className="h-3.5 w-3.5 text-brand" />
        Balance de vacaciones
      </h3>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <MiniKpi label="Días totales" value={balance.dias_totales || 0} />
        <MiniKpi label="Días tomados" value={balance.dias_tomados || 0} />
        <MiniKpi
          label="Días disponibles"
          value={balance.dias_disponibles || 0}
        />
        <MiniKpi label="Días pendientes" value={balance.dias_pendientes || 0} />
      </div>

      {/* Barra de progreso */}
      <div className="mb-6 rounded-[10px] border border-slate-200 bg-white p-4">
        <div className="mb-2 flex justify-between text-sm font-semibold">
          <span>Vacaciones utilizadas</span>
          <span className="tabular-nums">
            {balance.dias_tomados || 0} / {balance.dias_totales || 0} días (
            {balance.porcentaje_usado || 0}%)
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-brand transition-all"
            style={{ width: `${balance.porcentaje_usado || 0}%` }}
          />
        </div>
      </div>

      {/* Selector de vista */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-6">
        <h4 className="flex items-center gap-1.5 text-[12.5px] font-bold text-slate-900">
          <CalendarDays className="h-3.5 w-3.5 text-brand" />
          Historial de vacaciones
        </h4>
        <SelectorVista valor={vista} onElegir={setVista} />
      </div>

      {/* Vista Calendario */}
      {vista === "calendario" && (
        <CalendarioSolicitudes solicitudes={historial} vacio="No hay vacaciones registradas para mostrar en el calendario." />
      )}

      {/* Vista Tabla */}
      {vista === "tabla" && (
        <>
          <div className="overflow-hidden rounded-[10px] border border-slate-200 bg-white">
            <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-[1fr_1.25fr_1fr_1fr_auto] lg:items-end">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-400">
                  Agrupar por
                </label>
                <Select
                  value={agrupar || "sin-agrupar"}
                  onValueChange={(v) =>
                    setAgrupar(v === "sin-agrupar" ? "" : v)
                  }
                >
                  <SelectTrigger className="rounded-xl border-slate-200 bg-white shadow-none">
                    <SelectValue placeholder="Sin agrupar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sin-agrupar">Sin agrupar</SelectItem>
                    <SelectItem value="mes-anio">Mes-Año</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-400">
                  Ordenar
                </label>
                <Select value={orden} onValueChange={setOrden}>
                  <SelectTrigger className="rounded-xl border-slate-200 bg-white shadow-none">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desc">Más reciente primero</SelectItem>
                    <SelectItem value="asc">Más antiguo primero</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-400">
                  Desde
                </label>
                <Input
                  type="date"
                  value={filtroDesde}
                  onChange={(e) => setFiltroDesde(e.target.value)}
                  className="rounded-xl border-slate-200 bg-white shadow-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-400">
                  Hasta
                </label>
                <Input
                  type="date"
                  value={filtroHasta}
                  onChange={(e) => setFiltroHasta(e.target.value)}
                  className="rounded-xl border-slate-200 bg-white shadow-none"
                />
              </div>

              <Button
                onClick={limpiarFiltros}
                variant="outline"
                className="rounded-xl border-slate-200 bg-white font-medium text-slate-600 shadow-none hover:bg-slate-50"
              >
                Limpiar
              </Button>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                      Fecha
                    </TableHead>
                    <TableHead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                      Día
                    </TableHead>
                    <TableHead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                      Estado
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vacacionesFiltradas.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="py-8 text-center text-slate-500"
                      >
                        No hay vacaciones en el período seleccionado
                      </TableCell>
                    </TableRow>
                  ) : (
                    vacacionesFiltradas.map((v) => {
                      const fecha = new Date(v.fecha_inicio + "T00:00:00");
                      const dias = [
                        "Domingo",
                        "Lunes",
                        "Martes",
                        "Miércoles",
                        "Jueves",
                        "Viernes",
                        "Sábado",
                      ];
                      const diaSemana = dias[fecha.getDay()];

                      return (
                        <TableRow key={v.id}>
                          <TableCell className="text-xs font-semibold sm:text-sm">
                            {formatearFecha(v.fecha_inicio)}
                          </TableCell>
                          <TableCell className="text-xs sm:text-sm">
                            {diaSemana}
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                              {v.estado}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </>
      )}

      {/* Información adicional */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[10px] border border-slate-200 bg-white p-4">
          <h5 className="mb-3 flex items-center gap-1.5 text-[12.5px] font-bold text-slate-900">
            <BarChart3 className="h-3.5 w-3.5 text-brand" />
            Desglose de vacaciones
          </h5>
          <div className="space-y-2 text-sm">
            <InfoRow label="Período actual" value={balance.periodo || "N/A"} />
            <InfoRow
              label="Días correspondientes"
              value={`${balance.dias_totales || 0} días`}
            />
            <InfoRow
              label="Días tomados"
              value={`${balance.dias_tomados || 0} días`}
            />
            <InfoRow
              label="Días restantes"
              value={`${balance.dias_disponibles || 0} días`}
            />
            <InfoRow
              label="Prima vacacional"
              value={`${balance.prima_vacacional || 0}%`}
            />
          </div>
        </div>
        <div className="rounded-[10px] border border-slate-200 bg-white p-4">
          <h5 className="mb-3 flex items-center gap-1.5 text-[12.5px] font-bold text-slate-900">
            <CalendarDays className="h-3.5 w-3.5 text-brand" />
            Próximo período
          </h5>
          <div className="space-y-2 text-sm">
            <InfoRow
              label="Inicio del período"
              value={formatearFecha(balance.proximo_periodo?.fecha_inicio)}
            />
            <InfoRow
              label="Días a recibir"
              value={`${balance.proximo_periodo?.dias || 0} días`}
            />
            <InfoRow
              label="Antigüedad"
              value={`${balance.proximo_periodo?.anio || 0} años`}
            />
            <InfoRow
              label="Prima vacacional"
              value={`${balance.proximo_periodo?.prima_vacacional || 0}%`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between border-b border-slate-100 py-1 last:border-0">
      <span className="text-slate-600">{label}:</span>
      <span className="font-semibold text-slate-900">{value || "N/A"}</span>
    </div>
  );
}
