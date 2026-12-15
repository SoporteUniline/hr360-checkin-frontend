"use client";

// «Resumen por persona» (29/11/2026, rediseño ADAMIA del Reporte de horas, mockup «ReporteHoras»): recuadro con borde y
// radio 20, buscador por nombre (línea abajo), filtros rápidos en chips (Todas · Con alertas · Por autorizar) y la tabla
// de 15 px con el renglón TOTAL. «Ver día por día» abre la hoja de esa persona dentro de su renglón (acordeón: una
// abierta a la vez). En celular (< 1024 px) cada persona es una tarjeta y la hoja se abre dentro de ella.
// Las filas, los filtros y los totales salen de src/lib/reporte-horas/reporte.mjs (solo presentan lo del servidor).
import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NombreEmpleado } from "@/components/empleado/FichaEmpleado";
import { cn } from "@/lib/utils";
import { formatearMinutos } from "@/lib/asistencia/jornada.mjs";
import { conteoFiltros, filaPersona, filtrarFilas, FILTROS_RAPIDOS, horasCelda, totalesReporte } from "@/lib/reporte-horas/reporte.mjs";
import HojaDiaPorDia from "./HojaDiaPorDia";
import { Chip } from "./ResumenLey";
import {
  BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA,
  TH, TH_ACCIONES, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";

const CONSULTA_ESCRITORIO = "(min-width: 1024px)";
function useEscritorio() {
  const [escritorio, setEscritorio] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(CONSULTA_ESCRITORIO);
    const cambiar = () => setEscritorio(mql.matches);
    cambiar();
    mql.addEventListener("change", cambiar);
    return () => mql.removeEventListener("change", cambiar);
  }, []);
  return escritorio;
}

const signo = (m) => (m > 0 ? `+${formatearMinutos(m)}` : m < 0 ? formatearMinutos(m) : "0");
// (01/12/2026) Homologado (docs/homologacion.md): la tabla de escritorio usa las clases del estándar de listas
// (TARJETA_TABLA, TH, FILA de 13 px, CELDA_NOMBRE fija, etiqueta()); puesto y área van en su propia columna (una línea por
// persona). En celular se quedan las tarjetas.
const NUM = "text-right tabular-nums whitespace-nowrap";

function Alertas({ fila, compacto = false }) {
  if (!fila.conLey) return <span className={compacto ? VACIO : "text-texto-secundario"}>—</span>;
  if (compacto) {
    return (
      <span className="inline-flex gap-1.5" data-alertas>
        {fila.alertas.length ? fila.alertas.map((a) => <span key={a} className={etiqueta("error")}>{a}</span>) : <span className={etiqueta("exito")}>Sin alertas</span>}
      </span>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5" data-alertas>
      {fila.alertas.length ? fila.alertas.map((a) => <Chip key={a} tono="error">{a}</Chip>) : <Chip tono="exito">Sin alertas</Chip>}
    </div>
  );
}

function BotonDias({ abierta, onClick, idHoja, className = "" }) {
  return (
    <Button variant="outline" size="sm" onClick={onClick} aria-expanded={abierta} aria-controls={abierta ? idHoja : undefined}
      data-accion="dia-por-dia" className={className}>
      {abierta ? "Cerrar día por día" : "Ver día por día"}
      <ChevronDown aria-hidden="true" className={cn("transition-transform", abierta && "rotate-180")} />
    </Button>
  );
}

// Valor de un número en la tarjeta de celular.
function DatoTarjeta({ etiqueta, children, className = "" }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span data-chico className="text-[15px] text-texto-apagado">{etiqueta}</span>
      <span className={cn("font-semibold tabular-nums", className)}>{children}</span>
    </div>
  );
}

/**
 * Props:
 *   reportes   los de /horas-ley (en el orden del servidor).
 *   rapido / alCambiarRapido   filtro rápido («todas» | «alertas» | «autorizar»), controlado por la página (la tarjeta
 *                              «Ver solo ellas» lo cambia).
 *   alPdfPersona (reporte) => void   PDF de la hoja de una persona.
 *   exportando                deshabilita los botones de PDF.
 *   alCorregirDia (reporte, fecha) => void   (30/11/2026) abre el reloj de ese día; sin él, los días no se tocan.
 */
export default function TablaResumen({ reportes, rapido, alCambiarRapido, alPdfPersona, alCorregirDia = null, exportando = false }) {
  const escritorio = useEscritorio();
  const [texto, setTexto] = useState("");
  const [abierta, setAbierta] = useState(null);
  const filas = useMemo(() => reportes.map(filaPersona), [reportes]);
  const visibles = useMemo(() => filtrarFilas(filas, { rapido, texto }), [filas, rapido, texto]);
  const conteos = useMemo(() => conteoFiltros(filas), [filas]);
  const porId = useMemo(() => new Map(reportes.map((r, i) => [filas[i].id, r])), [reportes, filas]);
  // El TOTAL suma las personas que se ven (con el filtro rápido y el buscador); las tarjetas de arriba, a todas.
  const total = useMemo(() => totalesReporte(visibles.map((f) => porId.get(f.id))), [visibles, porId]);
  const alternar = (id) => setAbierta((a) => (a === id ? null : id));
  const idHoja = (id) => `hoja-persona-${id}`;
  const hoja = (f) => (
    <HojaDiaPorDia id={idHoja(f.id)} reporte={porId.get(f.id)} exportando={exportando} alPdf={() => alPdfPersona?.(porId.get(f.id))}
      alCorregirDia={alCorregirDia ? (fecha) => alCorregirDia(porId.get(f.id), fecha) : null} />
  );

  const vacio = !visibles.length ? (
    <p className={cn("m-0 px-5 py-8 text-center", escritorio ? "text-[13px] text-slate-400" : "text-texto-apagado")} data-sin-personas>
      Nadie coincide con {texto.trim() ? `«${texto.trim()}»` : "este filtro"}.
    </p>
  ) : null;

  return (
    <section id="resumen-personas" aria-labelledby="resumen-personas-titulo" data-resumen-personas className={cn("scroll-mt-4", TARJETA_TABLA)}>
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3 lg:flex-row lg:items-center lg:justify-between lg:px-5">
        <h2 id="resumen-personas-titulo" className="m-0 text-[15px] font-bold text-slate-900">Resumen por persona</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3">
          <label className={cn(BUSCADOR, "block w-full sm:w-[280px]")}>
            <span className="sr-only">Buscar persona</span>
            <Search aria-hidden="true" className={BUSCADOR_ICONO} />
            <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar persona" data-buscar-persona
              className={cn("flex h-9 w-full border border-input bg-background px-3 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40", BUSCADOR_CAMPO)} />
          </label>
          <div role="group" aria-label="Filtro rápido" className="inline-flex overflow-hidden rounded-xl border border-gray-200" data-filtros-rapidos>
            {FILTROS_RAPIDOS.map((f) => {
              const activo = rapido === f.clave;
              return (
                <button key={f.clave} type="button" aria-pressed={activo} data-filtro-rapido={f.clave} onClick={() => alCambiarRapido(f.clave)}
                  className={cn("flex h-12 items-center whitespace-nowrap px-3 text-[13px] font-semibold transition-colors lg:h-9",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                    activo ? "bg-[#2563EB] text-white" : "bg-white text-gray-600 hover:bg-gray-50")}>
                  {f.texto}{f.clave === "todas" ? "" : ` (${conteos[f.clave]})`}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <p className="sr-only" role="status" data-cuantas>{visibles.length === 1 ? "1 persona" : `${visibles.length} personas`}</p>

      {escritorio ? (
        <div className={DESPLAZA_TABLA}>
          <table data-tabla-adamia data-tabla-resumen className="w-full border-collapse text-[13px]">
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th className={TH_NOMBRE}>Persona</th>
                <th className={`${TH} text-right`}>Trabajadas</th>
                <th className={`${TH} text-right`}>Programadas</th>
                <th className={`${TH} text-right`}>Diferencia</th>
                <th className={`${TH} text-right`}>Extra doble</th>
                <th className={`${TH} text-right`}>Extra triple</th>
                <th className={`${TH} text-right`}>Por autorizar</th>
                <th className={`${TH} text-right`}>Comida de más</th>
                <th className={TH}>Alertas de ley</th>
                <th className={TH}>Puesto · Área</th>
                <th className={TH_ACCIONES}><span className="sr-only">Día por día</span></th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((f) => {
                const abiertaFila = abierta === f.id;
                return (
                  <Fragment key={f.id}>
                    <tr data-persona={f.id} className={FILA}>
                      <td className={CELDA_NOMBRE}><NombreEmpleado id={f.idEmpleado}>{f.nombre}</NombreEmpleado></td>
                      <td className={`${NUM} font-semibold text-slate-800`}>{f.conLey ? horasCelda(f.trabajado) : "—"}</td>
                      <td className={NUM}>{f.conLey ? horasCelda(f.programado) : "—"}</td>
                      <td className={cn(NUM, "font-semibold", f.diferencia > 0 ? "text-estado-aviso-texto" : "text-slate-500")} data-diferencia>
                        {f.conLey ? signo(f.diferencia) : "—"}
                      </td>
                      <td className={NUM}>{f.conLey ? horasCelda(f.dobles) : "—"}</td>
                      <td className={cn(NUM, f.triples > 0 && "font-semibold text-peligro-texto")}>{f.conLey ? horasCelda(f.triples) : "—"}</td>
                      <td className={cn(NUM, f.porAutorizar > 0 && "font-semibold text-estado-aviso-texto")}>{f.conLey ? horasCelda(f.porAutorizar) : "—"}</td>
                      <td className={NUM}>{horasCelda(f.comidaDeMas)}</td>
                      <td><Alertas fila={f} compacto /></td>
                      <td>{f.detalle || <span className={VACIO}>—</span>}</td>
                      <td className={CELDA_ACCIONES}>
                        <BotonDias abierta={abiertaFila} onClick={() => alternar(f.id)} idHoja={idHoja(f.id)}
                          className="h-8 rounded-lg px-2.5 text-[13px] font-semibold text-[#2563eb] [&_svg]:size-4" />
                      </td>
                    </tr>
                    {abiertaFila ? (
                      <tr data-hoja-fila={f.id}>
                        <td colSpan={11} className="bg-slate-50/60 px-5 pb-5 pt-1.5">{hoja(f)}</td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50 font-bold text-slate-800 [&>td]:whitespace-nowrap [&>td]:px-3 [&>td]:py-2.5" data-total>
                <td>Total</td>
                <td className={NUM}>{horasCelda(total.trabajado)}</td>
                <td className={NUM}>{horasCelda(total.programado)}</td>
                <td className={NUM}>{signo(total.diferencia)}</td>
                <td className={NUM}>{horasCelda(total.dobles)}</td>
                <td className={NUM}>{horasCelda(total.triples)}</td>
                <td className={NUM}>{horasCelda(total.porAutorizar)}</td>
                <td className={NUM}>{horasCelda(total.comidaDeMas)}</td>
                <td colSpan={3} />
              </tr>
            </tfoot>
          </table>
          {vacio}
        </div>
      ) : (
        <div className="flex flex-col" data-tarjetas-personas>
          {visibles.map((f) => {
            const abiertaTarjeta = abierta === f.id;
            return (
              <article key={f.id} data-persona={f.id} className={cn("flex flex-col gap-3 border-b border-borde px-4 py-4", abiertaTarjeta && "bg-[#FAFBFE]")}>
                <div>
                  <div className="font-bold"><NombreEmpleado id={f.idEmpleado}>{f.nombre}</NombreEmpleado></div>
                  {f.detalle ? <div data-chico className="text-[15px] text-texto-apagado">{f.detalle}</div> : null}
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
                  <DatoTarjeta etiqueta="Trabajadas" className="font-bold">{f.conLey ? horasCelda(f.trabajado) : "—"}</DatoTarjeta>
                  <DatoTarjeta etiqueta="Programadas">{f.conLey ? horasCelda(f.programado) : "—"}</DatoTarjeta>
                  <DatoTarjeta etiqueta="Diferencia" className={f.diferencia > 0 ? "text-estado-aviso-texto" : undefined}>{f.conLey ? signo(f.diferencia) : "—"}</DatoTarjeta>
                  <DatoTarjeta etiqueta="Extra doble">{f.conLey ? horasCelda(f.dobles) : "—"}</DatoTarjeta>
                  <DatoTarjeta etiqueta="Extra triple" className={f.triples > 0 ? "text-peligro-texto" : undefined}>{f.conLey ? horasCelda(f.triples) : "—"}</DatoTarjeta>
                  <DatoTarjeta etiqueta="Por autorizar" className={f.porAutorizar > 0 ? "text-estado-aviso-texto" : undefined}>{f.conLey ? horasCelda(f.porAutorizar) : "—"}</DatoTarjeta>
                  <DatoTarjeta etiqueta="Comida de más">{horasCelda(f.comidaDeMas)}</DatoTarjeta>
                </div>
                <Alertas fila={f} />
                <BotonDias abierta={abiertaTarjeta} onClick={() => alternar(f.id)} idHoja={idHoja(f.id)} className="h-12 w-full" />
                {abiertaTarjeta ? hoja(f) : null}
              </article>
            );
          })}
          {vacio}
          <div className="flex flex-col gap-2 bg-suave px-4 py-4" data-total>
            <span className="font-bold">Total</span>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
              <DatoTarjeta etiqueta="Trabajadas" className="font-bold">{horasCelda(total.trabajado)}</DatoTarjeta>
              <DatoTarjeta etiqueta="Programadas">{horasCelda(total.programado)}</DatoTarjeta>
              <DatoTarjeta etiqueta="Diferencia">{signo(total.diferencia)}</DatoTarjeta>
              <DatoTarjeta etiqueta="Extra doble">{horasCelda(total.dobles)}</DatoTarjeta>
              <DatoTarjeta etiqueta="Extra triple">{horasCelda(total.triples)}</DatoTarjeta>
              <DatoTarjeta etiqueta="Por autorizar">{horasCelda(total.porAutorizar)}</DatoTarjeta>
              <DatoTarjeta etiqueta="Comida de más">{horasCelda(total.comidaDeMas)}</DatoTarjeta>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
