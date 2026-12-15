"use client";

// Hoja de una persona, día por día (29/11/2026, rediseño ADAMIA del Reporte de horas, mockup «ReporteHoras»). Se abre
// DENTRO de su renglón del resumen (acordeón, una a la vez). Ya no se muestran en pantalla todas las hojas con firmas
// una tras otra: las firmas quedan solo en el PDF («PDF de su hoja para firmar» usa la misma exportación de siempre con
// solo esta persona). Los días se agrupan por semana con su subtotal (texto de antes) y el aviso de días medidos con
// el horario actual se conserva en ámbar arriba de la tabla.
// (30/11/2026, pedido del dueño) Cada día se puede tocar (todo el renglón, cursor de mano y el gris estándar al pasar) y
// abre el reloj de ese día de esa persona para corregirlo. Para teclado y lector de pantalla, el día es un botón
// «Corregir Lun 18 ene de <persona>». Sin `alCorregirDia` los días se ven como antes (no se tocan).
import { Fragment } from "react";
import { cn } from "@/lib/utils";
import { FileDown, Pencil } from "lucide-react";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TH as TH_ESTANDAR, VACIO } from "@/components/tabla/estandar/estilos";
import { formatearMinutos } from "@/lib/asistencia/jornada.mjs";
import { lineasHorasExtra, totalDelDia } from "@/lib/asistencia/horasExtraReporte.mjs";
import { textoComida } from "@/lib/reporte/comida.mjs";
import { comidaDelDia, consolidarDia, diaCorto, estadoDia, humanDate, sinEmojis } from "@/lib/reporte-horas/reporte.mjs";
import { etiquetaCorregir } from "@/lib/reporte-horas/corregirDia.mjs";
import { Chip } from "./ResumenLey";

const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }) : "—");
// (01/12/2026, propuesta de homologación; docs/estandar-listas.md) Tabla estándar: encabezados TH (12.5 px, fijos
// arriba), renglones FILA (13 px, cifras tabulares), etiquetas de 12 px (Chip = etiqueta(tono)) y el subtotal de la
// semana en un renglón gris claro en seminegrita. Antes 15–17 px con colores propios. Mismos datos y mismos textos.
const TH = TH_ESTANDAR;
const NUM = "text-right tabular-nums";
// Lo que puede ser largo (motivo, nota, la línea de la semana) sí se parte en renglones.
const PARTE = "!whitespace-normal";
// (30/11/2026) Renglón que se toca: mano; el fondo al pasar es el gris estándar de FILA (homologación 01/12/2026).
// El aro de foco lo pone el botón del día.
const TOCABLE = "cursor-pointer";

function Dia({ d, conLey, columnas, nombre, alCorregir }) {
  const { primeraEntrada, ultimaSalida, totalHorasTrabajadas } = consolidarDia(d);
  const comida = comidaDelDia(d.comida);
  const estado = estadoDia(d.estado);
  const motivo = sinEmojis(d.motivo);
  const checadas = Array.isArray(d.movimientos) && d.movimientos.length > 1 ? d.movimientos.filter((m) => m.entrada && m.salida) : [];
  const extra = lineasHorasExtra(d);
  const tocable = alCorregir ? { onClick: () => alCorregir(d.fecha), className: TOCABLE } : {};
  return (
    <>
      <tr data-dia={d.fecha} data-corregible={alCorregir ? "true" : undefined} onClick={tocable.onClick}
        className={cn(FILA, (checadas.length || extra.length) && "border-b-0", tocable.className)}>
        <td className="font-semibold text-slate-800" title={humanDate(d.fecha)}>
          {alCorregir ? (
            // El clic del botón no sube al renglón (abriría dos veces).
            <button type="button" data-corregir-dia={d.fecha} aria-label={etiquetaCorregir(d.fecha, nombre)}
              onClick={(e) => { e.stopPropagation(); alCorregir(d.fecha); }}
              className="-mx-1.5 -my-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1.5 py-1 font-semibold text-brand underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40">
              {diaCorto(d.fecha)}
              <Pencil aria-hidden="true" className="size-4" />
            </button>
          ) : diaCorto(d.fecha)}
        </td>
        <td>{hora(primeraEntrada)}</td>
        <td>{hora(ultimaSalida)}</td>
        <td className={`${NUM} font-semibold text-slate-800`}>{totalDelDia(d, totalHorasTrabajadas) || "0:00"}</td>
        <td data-comida title={textoComida(d.comida) || undefined}>
          {comida ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span className="tabular-nums">{comida.rango}</span>
              {comida.texto ? <Chip tono="aviso" data-comida-de-mas>{comida.texto}</Chip> : null}
            </span>
          ) : <span className={VACIO}>—</span>}
        </td>
        <td className={PARTE}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Chip tono={estado.tono}>{estado.texto}</Chip>
            {motivo ? <span className="text-slate-500">{motivo}</span> : null}
            {d.notas ? <span className="text-slate-500">Nota: {d.notas}</span> : null}
          </div>
        </td>
        {conLey ? (
          <td className={PARTE}>
            <div className="flex flex-wrap gap-1.5">
              {d.ley?.extraMin > 0 ? (
                <Chip tono={d.ley.estadoExtra === "autorizada" ? "info" : "aviso"}>
                  +{formatearMinutos(d.ley.extraMin)}{d.ley.estadoExtra === "autorizada" ? "" : " por autorizar"}
                </Chip>
              ) : null}
              {(d.ley?.alertas ?? []).map((a) => <Chip key={a} tono={/Domingo/.test(a) ? "info" : "error"}>{a}</Chip>)}
              {!d.ley?.extraMin && !(d.ley?.alertas ?? []).length ? <span className={VACIO}>—</span> : null}
            </div>
          </td>
        ) : null}
      </tr>
      {checadas.length || extra.length ? (
        <tr data-detalle-dia onClick={tocable.onClick} className={cn("border-b border-gray-100", tocable.className)}>
          <td colSpan={columnas} className="px-3 pb-2.5 pt-0 text-[12.5px] text-slate-500" data-chico>
            {checadas.map((m, i) => (
              <p key={`mov-${i}`} className="m-0">Entrada {hora(m.entrada)} · Salida {hora(m.salida)} · {m.horasHM || "0:00"} h</p>
            ))}
            {extra.map((linea) => <p key={linea} className="m-0" data-horas-extra-row>{linea}</p>)}
          </td>
        </tr>
      ) : null}
    </>
  );
}

function Semana({ sem, columnas }) {
  return (
    <tr className="border-b border-slate-200 bg-slate-50 text-[13px] text-slate-600 [&>td]:px-3 [&>td]:py-2.5" data-semana={sem.inicio}>
      <td colSpan={3} className="whitespace-nowrap font-semibold text-slate-800">Semana {humanDate(sem.inicio)} – {humanDate(sem.fin)}</td>
      <td className={`${NUM} whitespace-nowrap font-bold text-slate-800`}>{formatearMinutos(sem.trabajado)}</td>
      <td colSpan={columnas - 4}>
        de {formatearMinutos(sem.programado)} programadas
        {sem.limite != null ? <> · límite ordinario <b className="font-semibold text-slate-800">{formatearMinutos(sem.limite)}</b></> : null}
        {" "}· extra autorizadas <b className="font-semibold text-slate-800">{formatearMinutos(sem.autorizadas)}</b> ({formatearMinutos(sem.dobles)} dobles
        {sem.triples ? `, ${formatearMinutos(sem.triples)} triples` : ""})
        {sem.porAutorizar ? <span className="font-semibold text-amber-800"> · {formatearMinutos(sem.porAutorizar)} por autorizar</span> : null}
        {sem.alertas?.length ? (
          <span className="mt-1.5 flex flex-wrap gap-1.5">{sem.alertas.map((a) => <Chip key={a} tono="error">{a}</Chip>)}</span>
        ) : null}
      </td>
    </tr>
  );
}

/**
 * Props: reporte (uno de /horas-ley), alPdf () => void (PDF de esta persona), exportando (deshabilita el botón),
 *        alCorregirDia (fecha) => void (30/11/2026: abre el reloj de ese día; null = los días no se tocan).
 */
export default function HojaDiaPorDia({ reporte, alPdf, alCorregirDia = null, exportando = false, id }) {
  const conLey = Boolean(reporte.ley);
  const columnas = conLey ? 7 : 6;
  const semanas = conLey ? reporte.ley.semanas ?? [] : [];
  const dias = reporte.dias ?? [];
  const deSemana = (sem) => dias.filter((d) => d.fecha >= sem.inicio && d.fecha <= sem.fin);
  const sueltos = dias.filter((d) => !semanas.some((s) => d.fecha >= s.inicio && d.fecha <= s.fin));
  const sinHistorial = Number(reporte.ley?.dias_sin_historial) || 0;
  const nombre = reporte.empleado?.nombre_empleado ?? "";
  return (
    // Recuadro blanco con borde fino (sin sombra): va dentro del renglón del resumen, sobre su fondo gris claro.
    <div id={id} data-hoja-persona={reporte.empleado?.id_empleado} className="overflow-hidden rounded-xl border border-slate-200 bg-white text-[13px] text-slate-700">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="m-0 text-[15px] font-bold text-slate-900">Día por día · {nombre}</h3>
        <BotonTexto Icono={FileDown} variante="secundario" onClick={alPdf} disabled={exportando} data-accion="pdf-persona" className="max-sm:w-full">
          PDF de su hoja para firmar
        </BotonTexto>
      </div>
      {sinHistorial > 0 ? (
        // Días anteriores al historial de horarios: se midieron con el horario actual.
        <div className="px-4 pt-3" data-sin-historial="true">
          <AvisoFicha>
            {sinHistorial === 1 ? "1 día se midió" : `${sinHistorial} días se midieron`} con el horario actual (sin historial de horarios para esas fechas).
          </AvisoFicha>
        </div>
      ) : null}
      <div className={DESPLAZA_TABLA}>
        <table data-tabla-adamia data-tabla-dias className="w-full min-w-[760px] border-collapse text-[13px]">
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th className={TH}>Día</th>
              <th className={TH}>Entrada</th>
              <th className={TH}>Salida</th>
              <th className={`${TH} text-right`}>Horas</th>
              <th className={TH}>Comida</th>
              <th className={TH}>Estado</th>
              {conLey ? <th className={TH}>Extra / ley</th> : null}
            </tr>
          </thead>
          <tbody>
            {semanas.map((sem) => (
              <Fragment key={sem.inicio}>
                {deSemana(sem).map((d) => <Dia key={d.fecha} d={d} conLey={conLey} columnas={columnas} nombre={nombre} alCorregir={alCorregirDia} />)}
                <Semana sem={sem} columnas={columnas} />
              </Fragment>
            ))}
            {sueltos.map((d) => <Dia key={d.fecha} d={d} conLey={conLey} columnas={columnas} nombre={nombre} alCorregir={alCorregirDia} />)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
