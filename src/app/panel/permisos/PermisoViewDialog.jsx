"use client";

import { HORAS_TXT, goceDe, textoResumen } from "@/lib/asistencia/tiposGoce.mjs";
import { NombreEmpleado } from "@/components/empleado/FichaEmpleado";
import { horarioPermiso } from "@/lib/asistencia/permisoHoras.mjs";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { formatDateDMY, formatDateDMYTime } from "@/lib/formatDate";
import { calcDiasTotalesYHabiles } from "@/lib/permisosDias";
import styles from "./permisos-theme.module.css";
import { CalendarDays, Download, Loader2, Printer } from "lucide-react";
import { construirPdfPermiso, imprimirPDF, useMarcaPermiso } from "./pdfPermiso";
dayjs.extend(utc);
dayjs.extend(timezone);

// (28/11/2026, estilo ADAMIA) La lista, el calendario y ?id= ya abren la vista de detalle (/panel/permisos/[id],
// DetallePermiso.jsx). Esta ventana queda SIN USO y se borra cuando el dueño lo confirme; el PDF vive en pdfPermiso.js.
/**
 * Dialogo de vista de detalles para una solicitud de permiso.
 * Muestra todos los campos relevantes, incluyendo notas internas y quién aprobó/rechazó.
 *
 * PDF/Impresión:
 * - Se agrega generación de PDF con `jsPDF` para poder imprimir el documento del permiso.
 * - Relación directa (patrón ya usado en el proyecto): `src/app/panel/mapa-de-rutas/page.jsx` -> función `exportarAPDF`.
 */
export default function PermisoViewDialog({
  open,
  setOpen,
  item,
  festivosSet = new Set(),
}) {
  const { dataUser } = useAuth();

  const { empresaData, logoDataUrl } = useMarcaPermiso(item, dataUser);
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);

  /**
   * IMPORTANTE (React hooks):
   * - NO se debe hacer `return null` antes de hooks, porque `item` puede cambiar de null → objeto
   *   y eso rompe el orden de hooks.
   */
  if (!item) return null;

  const di = item.fecha_inicio ? formatDateDMY(item.fecha_inicio) : "-";
  const df = item.fecha_fin ? formatDateDMY(item.fecha_fin) : "-";
  const created = item.marca_tiempo
    ? formatDateDMYTime(dayjs.tz(item.marca_tiempo, "America/Mexico_City"))
    : "-";
  const updated = item.fecha_actualizacion
    ? formatDateDMYTime(
        dayjs.tz(item.fecha_actualizacion, "America/Mexico_City"),
      )
    : "-";
  // Cálculo del total de días del permiso.
  // Relación: este valor se muestra en este mismo modal; las fechas provienen
  // de la API de `solicitudes_permiso` preparada en `solicitudPermisoModel.js`.
  const startDate = item.fecha_inicio ? dayjs(item.fecha_inicio) : null;
  // Si no hay fecha_fin, se considera un solo día (inicio == fin)
  const endDate = item.fecha_fin ? dayjs(item.fecha_fin) : startDate;
  const isVacaciones = String(item.tipo_permiso_nombre || "")
    .toLowerCase()
    .includes("vacacion");

  /**
   * Días del permiso:
   * - Totales: naturales (rango inclusivo).
   * - Hábiles: excluye domingos + festivos (consistencia del módulo).
   * Relación:
   * - Tabla: `src/app/panel/permisos/PermisosTable.jsx` (mismas reglas).
   * - Util: `src/lib/permisosDias.js` (fuente única de verdad).
   */
  const { diasTotales, diasHabiles } = calcDiasTotalesYHabiles({
    fechaInicio: item.fecha_inicio,
    fechaFin: item.fecha_fin,
    festivosSet,
    diasTrabajo: item.dias_trabajo,
  });

  // Valor histórico mostrado como "Total de días" en la UI actual:
  // - Para Vacaciones se muestra "hábiles", para el resto se muestra "totales" (naturales).
  const totalDias = isVacaciones ? diasHabiles : diasTotales;

  const buildPermisoPDF = () => construirPdfPermiso({ item, empresaData, logoDataUrl, dataUser, festivosSet });

  function EstadoBadge({ estado }) {
    const base =
      "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold";
    if (estado === "Pendiente")
      return (
        <span className={`${base} bg-amber-100 text-amber-900`}>Pendiente</span>
      );
    if (estado === "Aprobado")
      return (
        <span className={`${base} bg-emerald-100 text-emerald-900`}>
          Aprobado
        </span>
      );
    if (estado === "Rechazado")
      return (
        <span className={`${base} bg-red-100 text-red-900`}>Rechazado</span>
      );
    if (estado === "Cancelado")
      return (
        <span className={`${base} bg-zinc-200 text-zinc-700`}>Cancelado</span>
      );
    return (
      <span className={`${base} bg-zinc-200 text-zinc-700`}>
        {estado || "—"}
      </span>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* Ajuste responsivo:
         - max-w-[95vw]: ocupa el 95% del ancho en móviles.
         - sm:max-w-2xl: respeta el ancho grande en pantallas mayores.
         - max-h-[85vh] overflow-y-auto: evita desbordes verticales y permite scroll.
         Relación: abierto desde `src/app/panel/permisos/page.jsx`. */}
      <DialogContent className="p-0 overflow-hidden max-w-[95vw] sm:max-w-2xl">
        <DialogHeader className="p-5 bg-brand text-white">
          <DialogTitle className="flex items-center justify-between gap-3 text-base font-bold">
            <span className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-lg bg-white/15">
                <CalendarDays className="size-5 text-white" />
              </span>
              Detalles del permiso
            </span>
            <span className="text-sm text-white/80">
              Folio #{String(item.id).padStart(3, "0")}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div
          className={`${styles.permisosTheme} max-h-[70vh] overflow-y-auto p-5 space-y-4`}
        >
          <section className="rounded-lg border border-gray-100 bg-gray-50 p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-gray-600">Empleado</div>
                <div className="text-sm font-semibold text-gray-900">
                  <NombreEmpleado id={item.id_empleado}>{item.empleado_nombre || `ID ${item.id_empleado}`}</NombreEmpleado>
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Tipo de permiso</div>
                <div className="text-sm font-semibold text-gray-900">
                  {item.tipo_permiso_nombre}
                  {item.modalidad === "horas" && (
                    <span className="block text-xs font-normal text-slate-600">
                      {horarioPermiso(item)} · {item.horas_no_trabajadas ? HORAS_TXT[item.horas_no_trabajadas]?.toLowerCase() : item.tratamiento === "rebaja" ? "se rebaja" : "se repone"}
                    </span>
                  )}
                  {item.motivo_permiso || goceDe(item.goce ?? item.goce_sueldo) ? (
                    <span data-permiso-resumen className="block text-xs font-normal text-slate-600">
                      {textoResumen({ motivo: item.motivo_permiso, goce: item.goce ?? item.goce_sueldo })}
                    </span>
                  ) : null}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Fecha inicio</div>
                <div className="text-sm font-semibold text-gray-900">{di}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Fecha fin</div>
                <div className="text-sm font-semibold text-gray-900">{df}</div>
              </div>
              <div>
                {/* Nueva información pedida (separada en campos):
                    Relación: coincide con la tabla `src/app/panel/permisos/PermisosTable.jsx`
                    y con el documento PDF de este mismo componente. */}
                <div className="text-sm text-gray-600">Días totales</div>
                <div className="text-sm font-bold text-gray-900">
                  {diasTotales}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Días hábiles</div>
                <div className="text-sm font-bold text-gray-900">
                  {diasHabiles}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Estado</div>
                <div className="mt-0.5">
                  <EstadoBadge estado={item.estado} />
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Solicitado</div>
                <div className="text-sm font-semibold text-gray-900">
                  {created}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-gray-100 p-4 bg-white">
            <div className="text-sm text-gray-600 mb-1">
              Motivo / Observaciones
            </div>
            <div className="text-sm whitespace-pre-wrap text-gray-900">
              {item.motivo || "—"}
            </div>
          </section>

          <section className="rounded-lg border border-gray-100 p-4 bg-white">
            <div className="text-sm text-gray-600 mb-1">Nota interna</div>
            <div className="text-sm whitespace-pre-wrap text-gray-900">
              {item.notas || "—"}
            </div>
            <Separator className="my-3" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-gray-600">Actualizado por</div>
                <div className="text-sm font-semibold text-gray-900">
                  {item.actualizado_por_nombre ||
                    (item.actualizado_por ? `ID ${item.actualizado_por}` : "—")}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Fecha actualización</div>
                <div className="text-sm font-semibold text-gray-900">
                  {updated}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Acciones PDF */}
        <div className="bg-gray-50 border-t border-gray-100 p-4 flex flex-col sm:flex-row gap-2 sm:justify-end">
          {isPreparingPrint ? (
            <div className="text-sm text-blue-700 flex items-center gap-2 sm:mr-auto">
              <Loader2 className="h-4 w-4 animate-spin" />
              Preparando impresión...
            </div>
          ) : (
            <div className="sm:mr-auto" />
          )}
          <Button
            variant="outline"
            onClick={async () => {
              const { doc, nombreArchivo } = await buildPermisoPDF();
              doc.save(nombreArchivo);
            }}
            disabled={isPreparingPrint}
            className="border-gray-300 text-gray-700 hover:bg-gray-100 gap-2"
          >
            <Download className="h-4 w-4" />
            Descargar PDF
          </Button>
          <Button
            onClick={async () => {
              setIsPreparingPrint(true);
              try {
                // Permite que React pinte el mensaje antes de iniciar la generación pesada del PDF.
                await new Promise((resolve) => setTimeout(resolve, 0));
                const { doc, nombreArchivo } = await buildPermisoPDF();
                await imprimirPDF(doc, nombreArchivo);
              } finally {
                setIsPreparingPrint(false);
              }
            }}
            disabled={isPreparingPrint}
            className="bg-[#2563EB] hover:bg-[#1d4ed8] text-white gap-2"
          >
            {isPreparingPrint ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Printer className="h-4 w-4" />
            )}
            {isPreparingPrint ? "Preparando..." : "Imprimir permiso"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
