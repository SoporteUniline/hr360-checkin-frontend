import { TableCell, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Save, X } from "lucide-react";
import { AccionesFila, BotonAccion } from "@/components/tabla/estandar/Acciones";
import { CELDA_ACCIONES, CELDA_NOMBRE, FILA, FILA_CLIC, SECUNDARIO, etiqueta } from "@/components/tabla/estandar/estilos";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { useEmpresaTimezone } from "@/context/AuthContext";
import { hora12 } from "@/lib/hora12.mjs";
import CampoMotivo from "@/components/asistencia/CampoMotivo";

dayjs.extend(utc);
dayjs.extend(timezone);

export default function EntradasSalidasRow({
  registro,
  fecha,
  isEditing,
  editingRowData,
  isSaving,
  handleEditMovimientoClick,
  handleCancelMovimientoEdit,
  handleMovimientoFieldChange,
  handleSaveMovimientoClick,
  motivo = "",
  errorMotivo = "",
  onMotivo,
  empresaActiva,
  colVisible,
  onRowClick,
}) {
  const fallbackTimezone = useEmpresaTimezone(empresaActiva);
  const userTimezone = registro.zona_horaria || fallbackTimezone;

  const currentData = isEditing ? editingRowData : registro;

  const DB_TIMEZONE = "America/Mexico_City";

  const isColVisible = (key) => (colVisible ? colVisible(key) : true);

  const calcularHorasRegistro = (data) => {
    const entradaFinal = data.entrada_corregida || data.entrada;
    const salidaFinal = data.salida_corregida || data.salida;

    if (!entradaFinal || !salidaFinal) return null;

    const entrada = dayjs.tz(entradaFinal, DB_TIMEZONE).tz(userTimezone);
    const salida = dayjs.tz(salidaFinal, DB_TIMEZONE).tz(userTimezone);

    return Number((salida.diff(entrada, "minute") / 60).toFixed(2));
  };

  const horasRegistro = calcularHorasRegistro(currentData);

  const formatDate = (dateTimeString) => {
    if (!dateTimeString) return "-";
    return dayjs
      .tz(dateTimeString, DB_TIMEZONE)
      .tz(userTimezone)
      .format("DD/MM/YYYY");
  };

  // Mostrar en 12 h con a.m./p.m.; los campos de captura siguen en HH:mm.
  const formatTime = (dateTimeString) => {
    if (!dateTimeString) return "-";
    return hora12(dayjs.tz(dateTimeString, DB_TIMEZONE).tz(userTimezone));
  };

  const baseDateForCorrection = dayjs
    .tz(registro.entrada, DB_TIMEZONE)
    .tz(userTimezone)
    .format("YYYY-MM-DD");

  const handleRowClick = (e) => {
    if (isEditing || !onRowClick) return;
    // No disparar desde elementos interactivos dentro de la fila
    if (
      e?.target?.closest?.(
        "button,input,select,a,[role=combobox],[data-no-row-click]",
      )
    ) {
      return;
    }
    onRowClick(registro);
  };

  return (
    <>
    <TableRow
      key={registro.id}
      onClick={handleRowClick}
      // (01/12/2026) Estándar de listas: FILA de 13 px en una línea, nombre fijo a la izquierda y acciones a la derecha.
      className={!isEditing && onRowClick ? FILA_CLIC : FILA}
    >
      {!isEditing && (
        <>
          {isColVisible("empleado") && (
            <TableCell className={CELDA_NOMBRE}>
              {`${registro.nombre} ${registro.apellido_paterno}`}
              {registro.puesto ? <span className={`ml-1.5 font-normal ${SECUNDARIO}`}>· {registro.puesto}</span> : null}
            </TableCell>
          )}
          {empresaActiva === "all" && isColVisible("unidad") && (
            <TableCell>
              {registro.unidad_negocio ||
                registro.sucursal ||
                registro.nombre_empresa}
            </TableCell>
          )}
          {isColVisible("departamento") && (
            <TableCell>
              {registro.departamento}
              {registro.sucursal ? <span className={`ml-1.5 ${SECUNDARIO}`}>· {registro.sucursal}</span> : null}
            </TableCell>
          )}
          {/* Mostrar siempre fecha de entrada (aunque sea un solo día) */}
          {isColVisible("fecha_entrada") && (
            <TableCell className="text-center">
              {formatDate(registro.entrada)}
            </TableCell>
          )}
          {isColVisible("hora_entrada") && (
            <TableCell className="text-center text-green-600 font-semibold">
              {formatTime(registro.entrada)}
            </TableCell>
          )}
          {isColVisible("hora_salida") && (
            <TableCell className="text-center text-red-600 font-semibold">
              {formatTime(registro.salida)}
            </TableCell>
          )}
          {isColVisible("entrada_corregida") && (
            <TableCell className="text-center text-green-600 font-semibold">
              {registro.entrada_corregida
                ? formatTime(registro.entrada_corregida)
                : "-"}
            </TableCell>
          )}
          {isColVisible("salida_corregida") && (
            <TableCell className="text-center text-red-600 font-semibold">
              {registro.salida_corregida
                ? formatTime(registro.salida_corregida)
                : "-"}
            </TableCell>
          )}
          {isColVisible("hrs_registro") && (
            <TableCell className="text-center font-semibold">
              {horasRegistro !== null ? horasRegistro : "-"}
            </TableCell>
          )}
          {isColVisible("estado") && (
            <TableCell className="text-center">
              <span className={etiqueta(registro.estado === "Abierto" ? "exito" : "neutro")}>
                {registro.estado}
              </span>
            </TableCell>
          )}
          <TableCell className={CELDA_ACCIONES}>
            <AccionesFila acciones={[{ accion: "editar", onClick: () => handleEditMovimientoClick(registro) }]} />
          </TableCell>
        </>
      )}

      {isEditing && (
        <>
          {isColVisible("empleado") && (
            <TableCell className={CELDA_NOMBRE}>
              {`${registro.nombre} ${registro.apellido_paterno}`}
              {registro.puesto ? <span className={`ml-1.5 font-normal ${SECUNDARIO}`}>· {registro.puesto}</span> : null}
            </TableCell>
          )}
          {empresaActiva === "all" && isColVisible("unidad") && (
            <TableCell>
              {registro.unidad_negocio ||
                registro.sucursal ||
                registro.nombre_empresa}
            </TableCell>
          )}
          {isColVisible("departamento") && (
            <TableCell>
              {registro.departamento}
              {registro.sucursal ? <span className={`ml-1.5 ${SECUNDARIO}`}>· {registro.sucursal}</span> : null}
            </TableCell>
          )}

          {/* Mostrar siempre fecha de entrada (si hay corregida, reflejarla) */}
          {isColVisible("fecha_entrada") && (
            <TableCell className="text-center">
              {currentData.entrada_corregida
                ? formatDate(currentData.entrada_corregida)
                : formatDate(currentData.entrada)}
            </TableCell>
          )}

          {isColVisible("hora_entrada") && (
            <TableCell className="text-center text-green-600 font-semibold">
              {formatTime(registro.entrada)}
            </TableCell>
          )}
          {isColVisible("hora_salida") && (
            <TableCell className="text-center text-red-600 font-semibold">
              {formatTime(registro.salida)}
            </TableCell>
          )}

          {isColVisible("entrada_corregida") && (
            <TableCell className="text-center">
              <Input
                type="time"
                value={
                  currentData.entrada_corregida
                    ? dayjs
                        .tz(currentData.entrada_corregida, DB_TIMEZONE)
                        .tz(userTimezone)
                        .format("HH:mm")
                    : ""
                }
                max={
                  currentData.salida_corregida
                    ? dayjs
                        .tz(currentData.salida_corregida, DB_TIMEZONE)
                        .tz(userTimezone)
                        .format("HH:mm")
                    : undefined
                }
                onChange={(e) => {
                  const hora = e.target.value;
                  const nuevaEntradaCorregida = hora
                    ? dayjs
                        .tz(`${baseDateForCorrection} ${hora}`, userTimezone)
                        .tz(DB_TIMEZONE)
                        .format("YYYY-MM-DD HH:mm:ss")
                    : null;
                  handleMovimientoFieldChange(
                    "entrada_corregida",
                    nuevaEntradaCorregida,
                  );
                }}
              />
            </TableCell>
          )}
          {isColVisible("salida_corregida") && (
            <TableCell className="text-center">
              <Input
                type="time"
                value={
                  currentData.salida_corregida
                    ? dayjs
                        .tz(currentData.salida_corregida, DB_TIMEZONE)
                        .tz(userTimezone)
                        .format("HH:mm")
                    : ""
                }
                min={
                  currentData.entrada_corregida
                    ? dayjs
                        .tz(currentData.entrada_corregida, DB_TIMEZONE)
                        .tz(userTimezone)
                        .format("HH:mm")
                    : undefined
                }
                onChange={(e) => {
                  const hora = e.target.value;
                  const nuevaSalidaCorregida = hora
                    ? dayjs
                        .tz(`${baseDateForCorrection} ${hora}`, userTimezone)
                        .tz(DB_TIMEZONE)
                        .format("YYYY-MM-DD HH:mm:ss")
                    : null;

                  handleMovimientoFieldChange(
                    "salida_corregida",
                    nuevaSalidaCorregida,
                  );
                }}
              />
            </TableCell>
          )}

          {isColVisible("hrs_registro") && (
            <TableCell className="text-center font-semibold">
              {horasRegistro !== null ? horasRegistro : "-"}
            </TableCell>
          )}

          {isColVisible("estado") && (
            <TableCell className="text-center">
              <span className={etiqueta(currentData.estado === "Abierto" ? "exito" : "neutro")}>
                {currentData.estado}
              </span>
            </TableCell>
          )}
          <TableCell className={CELDA_ACCIONES}>
            <span className="inline-flex items-center gap-0.5">
              <BotonAccion accion="guardar" etiqueta="Guardar" Icono={Save} onClick={handleSaveMovimientoClick} disabled={isSaving} />
              <BotonAccion accion="cancelar" etiqueta="Cancelar" Icono={X} onClick={handleCancelMovimientoEdit} disabled={isSaving} />
            </span>
          </TableCell>
        </>
      )}
    </TableRow>
    {isEditing ? (
      // (27/11/2026) «Las checadas tienen que pedir motivo»: el motivo va en su propio renglón, debajo de la checada.
      <TableRow data-motivo-entradas className="border-b border-slate-100 bg-amber-50/40 hover:bg-amber-50/40">
        <TableCell colSpan={99} className="px-4 py-3">
          <CampoMotivo
            nombre={`${registro.nombre ?? ""} ${registro.apellido_paterno ?? ""}`.trim()}
            valor={motivo}
            onCambio={(t) => onMotivo?.(t)}
            error={errorMotivo}
            disabled={isSaving}
            className="sticky left-0 max-w-[min(720px,calc(100vw-4rem))]"
          />
        </TableCell>
      </TableRow>
    ) : null}
    </>
  );
}
