"use client";

// Hoja de una persona, día por día (29/11/2026, rediseño ADAMIA del Reporte de horas, mockup «ReporteHoras»). Se abre
// DENTRO de su renglón del resumen (acordeón, una a la vez). Ya no se muestran en pantalla todas las hojas con firmas
// una tras otra: las firmas quedan solo en el PDF («PDF de su hoja para firmar» usa la misma exportación de siempre con
// solo esta persona). Los días se agrupan por semana con su subtotal (texto de antes) y el aviso de días medidos con
// el horario actual se conserva en ámbar arriba de la tabla.
// (30/11/2026, pedido del dueño) Cada día se puede tocar (todo el renglón, cursor de mano y fondo azul claro al pasar) y
// abre el reloj de ese día de esa persona para corregirlo. Para teclado y lector de pantalla, el día es un botón
// «Corregir Lun 18 ene de <persona>». Sin `alCorregirDia` los días se ven como antes (no se tocan).
import { Fragment } from "react";
import { FileDown, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Nota } from "@/components/formulario";
import { formatearMinutos } from "@/lib/asistencia/jornada.mjs";
import { lineasHorasExtra, totalDelDia } from "@/lib/asistencia/horasExtraReporte.mjs";
import { textoComida } from "@/lib/reporte/comida.mjs";
import { comidaDelDia, consolidarDia, diaCorto, estadoDia, humanDate, sinEmojis } from "@/lib/reporte-horas/reporte.mjs";
import { etiquetaCorregir } from "@/lib/reporte-horas/corregirDia.mjs";
import { Chip } from "./ResumenLey";

const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }) : "—");
const TH = "px-3.5 py-3 text-left font-semibold whitespace-nowrap text-texto-apagado";
const TD = "border-t border-[#EEF0F5] px-3.5 py-3 align-middle";
// Renglón que se toca: mano y fondo azul claro (#F5F8FF) al pasar; el aro de foco lo pone el botón del día.
const TOCABLE = "cursor-pointer transition-colors hover:bg-[#F5F8FF]";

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
      <tr data-dia={d.fecha} data-corregible={alCorregir ? "true" : undefined} {...tocable}>
        <td className={`${TD} whitespace-nowrap pl-[18px]`} title={humanDate(d.fecha)}>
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
        <td className={`${TD} whitespace-nowrap tabular-nums`}>{hora(primeraEntrada)}</td>
        <td className={`${TD} whitespace-nowrap tabular-nums`}>{hora(ultimaSalida)}</td>
        <td className={`${TD} text-right font-bold tabular-nums`}>{totalDelDia(d, totalHorasTrabajadas) || "0:00"}</td>
        <td className={`${TD} whitespace-nowrap`} data-comida title={textoComida(d.comida) || undefined}>
          {comida ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span className="tabular-nums">{comida.rango}</span>
              {comida.texto ? <Chip tono="aviso" data-comida-de-mas>{comida.texto}</Chip> : null}
            </span>
          ) : <span className="text-texto-secundario">—</span>}
        </td>
        <td className={TD}>
          <div className="flex flex-col items-start gap-1">
            <Chip tono={estado.tono}>{estado.texto}</Chip>
            {motivo ? <span data-chico className="text-[15px] text-texto-secundario">{motivo}</span> : null}
            {d.notas ? <span data-chico className="text-[15px] text-texto-secundario">Nota: {d.notas}</span> : null}
          </div>
        </td>
        {conLey ? (
          <td className={`${TD} pr-[18px]`}>
            <div className="flex flex-wrap gap-1.5">
              {d.ley?.extraMin > 0 ? (
                <Chip tono={d.ley.estadoExtra === "autorizada" ? "info" : "aviso"}>
                  +{formatearMinutos(d.ley.extraMin)}{d.ley.estadoExtra === "autorizada" ? "" : " por autorizar"}
                </Chip>
              ) : null}
              {(d.ley?.alertas ?? []).map((a) => <Chip key={a} tono={/Domingo/.test(a) ? "info" : "error"}>{a}</Chip>)}
              {!d.ley?.extraMin && !(d.ley?.alertas ?? []).length ? <span className="text-texto-secundario">—</span> : null}
            </div>
          </td>
        ) : null}
      </tr>
      {checadas.length || extra.length ? (
        <tr data-detalle-dia {...tocable}>
          <td colSpan={columnas} className="px-[18px] pb-3 pt-0 text-[15px] text-texto-secundario" data-chico>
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
    <tr className="bg-suave" data-semana={sem.inicio}>
      <td colSpan={3} className="px-3.5 py-3 pl-[18px] font-bold">Semana {humanDate(sem.inicio)} – {humanDate(sem.fin)}</td>
      <td className="px-3.5 py-3 text-right font-bold tabular-nums">{formatearMinutos(sem.trabajado)}</td>
      <td colSpan={columnas - 4} className="px-3.5 py-3 pr-[18px] text-texto-apagado">
        de {formatearMinutos(sem.programado)} programadas
        {sem.limite != null ? <> · límite ordinario <b className="text-texto">{formatearMinutos(sem.limite)}</b></> : null}
        {" "}· extra autorizadas <b className="text-texto">{formatearMinutos(sem.autorizadas)}</b> ({formatearMinutos(sem.dobles)} dobles
        {sem.triples ? `, ${formatearMinutos(sem.triples)} triples` : ""})
        {sem.porAutorizar ? <span className="font-semibold text-estado-aviso-texto"> · {formatearMinutos(sem.porAutorizar)} por autorizar</span> : null}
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
    <div id={id} data-hoja-persona={reporte.empleado?.id_empleado} className="overflow-hidden rounded-2xl border border-borde bg-white">
      <div className="flex flex-col gap-3 border-b border-[#EEF0F5] px-4 py-3 sm:flex-row sm:items-center sm:justify-between lg:px-[18px]">
        <h3 className="m-0 text-[17px] font-bold text-texto lg:text-base">Día por día · {nombre}</h3>
        <Button variant="outline" size="sm" onClick={alPdf} disabled={exportando} data-accion="pdf-persona" className="h-12 max-sm:w-full">
          <FileDown aria-hidden="true" /> PDF de su hoja para firmar
        </Button>
      </div>
      {sinHistorial > 0 ? (
        // Días anteriores al historial de horarios: se midieron con el horario actual.
        <Nota tono="aviso" data-sin-historial="true" data-chico className="mx-4 mt-3 text-[15px] lg:mx-[18px]">
          {sinHistorial === 1 ? "1 día se midió" : `${sinHistorial} días se midieron`} con el horario actual (sin historial de horarios para esas fechas).
        </Nota>
      ) : null}
      <div className="overflow-x-auto">
        <table data-tabla-adamia data-tabla-dias data-chico className="w-full min-w-[760px] border-collapse text-[17px] text-texto lg:text-[15px]">
          <thead>
            <tr>
              <th className={`${TH} pl-[18px]`}>Día</th>
              <th className={TH}>Entrada</th>
              <th className={TH}>Salida</th>
              <th className={`${TH} text-right`}>Horas</th>
              <th className={TH}>Comida</th>
              <th className={TH}>Estado</th>
              {conLey ? <th className={`${TH} pr-[18px]`}>Extra / ley</th> : null}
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
