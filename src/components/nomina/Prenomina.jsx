"use client";

// Prenómina (29/11/2026, pedido del dueño: «ver la prenómina»; docs/nomina/dashboard.md §3). Vista principal del detalle
// de una nómina (/panel/nomina/[id]) en estilo ADAMIA: totales arriba, buscador y filtro por departamento, una fila por
// persona con percepciones, deducciones, ISR, IMSS, neto, diferencia contra la nómina anterior y avisos. Picar a una
// persona abre su recibo (el EditorRecibo de siempre). Excel con lo que se ve (utils/exportExcelJS, el de las listas).
// Datos: GET /checador/nomina/periodos/:id/prenomina. ?filtro=cambios|nuevas|avisos llega desde «Antes de autorizar».
import { useMemo, useState } from "react";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { Download, Search, X } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import EtiquetaEstado from "@/components/formulario/EtiquetaEstado";
import { exportToExcel } from "@/utils/exportExcelJS";
import { COLUMNAS_EXCEL, FILTROS_PRENOMINA, dineroExacto, filasExcel, filtrarPrenomina, personas, textoDiferencia, totalesDe } from "@/lib/nomina/resumen.mjs";
import { mensajeError } from "./comun";

const get = (url) => axios.get(url).then((r) => r.data);
const TOTALES = [["personas", "Personas"], ["percepciones", "Percepciones"], ["deducciones", "Deducciones"], ["isr", "ISR"], ["imss", "IMSS"], ["neto", "Neto a pagar"]];

function Diferencia({ fila }) {
  const d = textoDiferencia(fila);
  if (d.tono === "info") return <EtiquetaEstado tono="info">{d.texto}</EtiquetaEstado>;
  return (
    <span className={d.tono === "aviso" ? "font-semibold text-estado-aviso-texto" : d.texto === "—" ? "text-texto-apagado" : ""}>
      {d.texto}{d.cambio != null && d.tono === "aviso" ? <span className="block text-[15px]" data-chico>{d.cambio > 0 ? "+" : ""}{d.cambio} %</span> : null}
    </span>
  );
}

function Avisos({ avisos = [] }) {
  if (!avisos.length) return <span className="text-texto-apagado">—</span>;
  return (
    <span className="block max-w-[280px] truncate text-[15px] text-estado-aviso-texto" title={avisos.join("\n")} data-chico>
      {avisos[0]}{avisos.length > 1 ? ` (+${avisos.length - 1})` : ""}
    </span>
  );
}

export default function Prenomina({ idPeriodo, alAbrir, filtroInicial = "", fechaInicio = "" }) {
  const { enqueueSnackbar } = useSnackbar();
  const { data, error, isLoading } = useSWR(idPeriodo ? `/checador/nomina/periodos/${idPeriodo}/prenomina` : null, get);
  const [buscar, setBuscar] = useState("");
  const [depto, setDepto] = useState("");
  const [filtro, setFiltro] = useState(FILTROS_PRENOMINA[filtroInicial] ? filtroInicial : "");
  // Respuesta vieja o sin migración: sin filas (nunca se rompe la página del detalle).
  const todas = useMemo(() => (Array.isArray(data?.filas) ? data.filas : []), [data]);
  const departamentos = Array.isArray(data?.departamentos) ? data.departamentos : [];
  const filas = useMemo(() => filtrarPrenomina(todas, { buscar, depto, filtro }), [todas, buscar, depto, filtro]);
  const tot = totalesDe(filas);

  if (error) return <p role="alert" className="rounded-seccion bg-estado-error p-4 text-cuerpo text-estado-error-texto">{mensajeError(error, "No se pudo cargar la prenómina.")}</p>;
  if (isLoading || !data) return <p role="status" className="text-cuerpo text-texto-apagado">Cargando la prenómina…</p>;

  const exportar = () => exportToExcel(filasExcel(filas), COLUMNAS_EXCEL, `prenomina-${fechaInicio || idPeriodo}`, { sheetName: "Prenómina" })
    .catch(() => enqueueSnackbar("No se pudo exportar el Excel.", { variant: "error" }));
  const abrir = (f) => alAbrir?.(f.id_recibo);
  const teclas = (e, f) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(f); } };

  return (
    <section className="flex flex-col gap-4" aria-label="Prenómina" data-prenomina>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 xl:grid-cols-6" data-totales-prenomina>
        {TOTALES.map(([k, texto]) => (
          <div key={k} className="flex min-w-0 flex-col gap-1 rounded-[18px] bg-suave px-4 py-3" data-total={k}>
            <span className="text-etiqueta font-semibold text-texto-apagado">{texto}</span>
            <span className={`font-titulo text-[24px] font-bold leading-tight tabular-nums lg:text-[26px] ${k === "neto" ? "text-brand" : "text-navy"}`}>{k === "personas" ? tot.personas : dineroExacto(tot[k])}</span>
          </div>
        ))}
      </div>
      {data?.anterior ? <p className="m-0 text-[15px] text-texto-apagado" data-chico>La diferencia es contra la {data.anterior.texto.toLowerCase()}.</p> : <p className="m-0 text-[15px] text-texto-apagado" data-chico>No hay nómina anterior de esta periodicidad para comparar.</p>}

      <div className="flex flex-wrap items-center gap-2.5">
        <label className="relative w-full sm:w-[340px]">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-texto-apagado" />
          <input type="search" aria-label="Buscar persona" data-compacto data-buscar-prenomina value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar persona o departamento…"
            className="h-12 w-full rounded-boton border border-borde-campo bg-white pl-10 pr-3 text-campo text-texto outline-none focus:border-brand lg:h-10" />
        </label>
        <label className="flex items-center gap-2">
          <select aria-label="Departamento" data-compacto data-depto-prenomina value={depto} onChange={(e) => setDepto(e.target.value)}
            className="h-12 rounded-boton border border-borde-campo bg-white px-3 text-campo text-texto outline-none focus:border-brand lg:h-10">
            <option value="">Todos los departamentos</option>
            {departamentos.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        {filtro ? (
          <button type="button" onClick={() => setFiltro("")} className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-icono-seccion px-4 text-boton font-semibold text-estado-info-texto lg:min-h-10" data-filtro-activo={filtro}>
            {FILTROS_PRENOMINA[filtro].texto} <X aria-hidden="true" className="size-4" /><span className="sr-only">Quitar filtro</span>
          </button>
        ) : null}
        <div className="flex-1" />
        <Button variant="outline" onClick={exportar} disabled={!filas.length} data-exportar-prenomina><Download aria-hidden="true" className="size-4" /> Exportar Excel</Button>
      </div>

      {!filas.length ? (
        <p className="rounded-seccion border border-dashed border-borde-campo p-6 text-center text-cuerpo text-texto-apagado">{todas.length ? "Nadie coincide con la búsqueda." : "Nadie entra en esta nómina."}</p>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-tarjeta border border-[#E6E8F0] lg:block">
            <table className="w-full min-w-[1080px] border-collapse text-cuerpo tabular-nums" data-tabla-adamia data-tabla-prenomina>
              <thead>
                <tr className="bg-suave text-left text-texto-apagado">
                  <th className="px-5 py-3">Persona</th>
                  <th className="px-3 py-3 text-right">Percepciones</th><th className="px-3 py-3 text-right">Deducciones</th>
                  <th className="px-3 py-3 text-right">ISR</th><th className="px-3 py-3 text-right">IMSS</th><th className="px-3 py-3 text-right">Neto</th>
                  <th className="px-3 py-3 text-right">Vs. anterior</th><th className="px-5 py-3">Avisos</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.id_recibo} tabIndex={0} onClick={() => abrir(f)} onKeyDown={(e) => teclas(e, f)} aria-label={`Abrir el recibo de ${f.nombre}`}
                    className="cursor-pointer border-t border-[#F0F1F6] hover:bg-suave focus-visible:bg-suave focus-visible:outline-none" data-fila-prenomina={f.id_empleado}>
                    <td className="px-5 py-3"><div className="font-semibold text-navy">{f.nombre}</div><div className="text-[15px] text-texto-apagado" data-chico>{[f.puesto, f.departamento].filter(Boolean).join(" · ")}</div></td>
                    <td className="px-3 py-3 text-right">{dineroExacto(f.percepciones)}</td>
                    <td className="px-3 py-3 text-right">{dineroExacto(f.deducciones)}</td>
                    <td className="px-3 py-3 text-right">{dineroExacto(f.isr)}</td>
                    <td className="px-3 py-3 text-right">{dineroExacto(f.imss)}</td>
                    <td className={`px-3 py-3 text-right font-bold ${f.neto < 0 ? "text-peligro-texto" : "text-navy"}`}>{dineroExacto(f.neto)}</td>
                    <td className="px-3 py-3 text-right"><Diferencia fila={f} /></td>
                    <td className="px-5 py-3"><Avisos avisos={f.avisos} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Celular: una tarjeta por persona (sin tabla ancha). */}
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0 lg:hidden" data-lista-prenomina>
            {filas.map((f) => (
              <li key={f.id_recibo}>
                <button type="button" onClick={() => abrir(f)} className="flex w-full flex-col gap-2 rounded-[18px] bg-suave p-4 text-left text-cuerpo" data-fila-prenomina={f.id_empleado}>
                  <span className="flex w-full items-start justify-between gap-3">
                    <span className="min-w-0"><span className="block font-semibold text-navy">{f.nombre}</span><span className="block text-[15px] text-texto-apagado" data-chico>{[f.puesto, f.departamento].filter(Boolean).join(" · ")}</span></span>
                    <span className="shrink-0 text-right font-titulo text-[22px] font-bold tabular-nums text-navy">{dineroExacto(f.neto)}</span>
                  </span>
                  <span className="grid w-full grid-cols-2 gap-x-3 gap-y-1 text-[15px] tabular-nums text-texto" data-chico>
                    <span>Percepciones {dineroExacto(f.percepciones)}</span><span>Deducciones {dineroExacto(f.deducciones)}</span>
                    <span>ISR {dineroExacto(f.isr)}</span><span>IMSS {dineroExacto(f.imss)}</span>
                  </span>
                  <span className="flex w-full flex-wrap items-center justify-between gap-2"><Diferencia fila={f} /><Avisos avisos={f.avisos} /></span>
                </button>
              </li>
            ))}
          </ul>
          <p className="m-0 text-[15px] text-texto-apagado" data-chico>{personas(filas.length)} de {todas.length}. Pica una persona para abrir su recibo.</p>
        </>
      )}
    </section>
  );
}
