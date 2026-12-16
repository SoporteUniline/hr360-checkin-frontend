"use client";

// Prenómina (29/11/2026, pedido del dueño: «ver la prenómina»; docs/nomina/dashboard.md §3). Vista principal del detalle
// de una nómina (/panel/nomina/[id]) en estilo ADAMIA: totales arriba, buscador y filtro por departamento, una fila por
// persona con percepciones, deducciones, ISR, IMSS, neto, diferencia contra la nómina anterior y avisos. Picar a una
// persona abre su recibo (el EditorRecibo de siempre). Excel con lo que se ve (utils/exportExcelJS, el de las listas).
// Datos: GET /checador/nomina/periodos/:id/prenomina. ?filtro=cambios|nuevas|avisos llega desde «Antes de autorizar».
// (01/12/2026, homologación: docs/estandar-listas.md) Totales en una fila compacta de cifras, filtros en una fila sin
// tarjeta y la tabla del estándar (TARJETA_TABLA con la BarraTabla arriba: Exportar Excel a la izquierda, registros por
// página a la derecha), una línea por persona (puesto y departamento en columnas propias), 13 px.
import { useMemo, useState } from "react";
import useSWR from "swr";
import { Download, Search, X } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import {
  BOTON_BARRA, BUSCADOR, BUSCADOR_ICONO, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, FILA_FILTROS, SECUNDARIO, TARJETA_TABLA, TH, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { cargarCodigo } from "@/lib/cargaSegura.mjs";
import { useAccionDescarga } from "@/components/carga/useAccionDescarga";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { COLUMNAS_EXCEL, FILTROS_PRENOMINA, dineroExacto, filasExcel, filtrarPrenomina, personas, textoDiferencia, totalesDe } from "@/lib/nomina/resumen.mjs";
import { FranjaCifras, mensajeError } from "./comun";
import { usePaginacion } from "./ModuloNomina";

const get = (url) => axios.get(url).then((r) => r.data);
const TOTALES = [["personas", "Personas"], ["percepciones", "Percepciones"], ["deducciones", "Deducciones"], ["isr", "ISR"], ["imss", "IMSS"], ["neto", "Neto a pagar"]];

function Diferencia({ fila }) {
  const d = textoDiferencia(fila);
  if (d.tono === "info") return <span className={etiqueta("info")}>{d.texto}</span>;
  return (
    <span className={d.tono === "aviso" ? "font-semibold text-amber-700" : d.texto === "—" ? SECUNDARIO : ""}>
      {d.texto}{d.cambio != null && d.tono === "aviso" ? <span className="ml-1" data-chico>({d.cambio > 0 ? "+" : ""}{d.cambio} %)</span> : null}
    </span>
  );
}

function Avisos({ avisos = [] }) {
  if (!avisos.length) return <span className={SECUNDARIO}>—</span>;
  return (
    <span className="block max-w-[280px] truncate text-amber-800" title={avisos.join("\n")} data-chico>
      {avisos[0]}{avisos.length > 1 ? ` (+${avisos.length - 1})` : ""}
    </span>
  );
}

export default function Prenomina({ idPeriodo, alAbrir, filtroInicial = "", fechaInicio = "" }) {
  const { data, error, isLoading } = useSWR(idPeriodo ? `/checador/nomina/periodos/${idPeriodo}/prenomina` : null, get);
  const [buscar, setBuscar] = useState("");
  const [depto, setDepto] = useState("");
  const [filtro, setFiltro] = useState(FILTROS_PRENOMINA[filtroInicial] ? filtroInicial : "");
  // Respuesta vieja o sin migración: sin filas (nunca se rompe la página del detalle).
  const todas = useMemo(() => (Array.isArray(data?.filas) ? data.filas : []), [data]);
  const departamentos = Array.isArray(data?.departamentos) ? data.departamentos : [];
  const filas = useMemo(() => filtrarPrenomina(todas, { buscar, depto, filtro }), [todas, buscar, depto, filtro]);
  const tot = totalesDe(filas);
  const pag = usePaginacion(filas);
  // (16/12/2026, INC descargas cortadas) El código del Excel se descarga al pulsar; si no llega, aviso junto al botón.
  const descarga = useAccionDescarga();

  if (error) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">{mensajeError(error, "No se pudo cargar la prenómina.")}</p>;
  if (isLoading || !data) return <p role="status" className="text-[13px] text-slate-500">Cargando la prenómina…</p>;

  const exportar = () => descarga.ejecutar("excel", async () => {
    const { exportToExcel } = await cargarCodigo(() => import("@/utils/exportExcelJS"), { que: "el Excel" });
    await exportToExcel(filasExcel(filas), COLUMNAS_EXCEL, `prenomina-${fechaInicio || idPeriodo}`, { sheetName: "Prenómina" });
  }, "No se pudo exportar el Excel.");
  const abrir = (f) => alAbrir?.(f.id_recibo);
  const teclas = (e, f) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(f); } };

  return (
    <section className="flex flex-col gap-4 text-[13px] text-slate-700" aria-label="Prenómina" data-prenomina>
      <div>
        <FranjaCifras data-totales-prenomina items={TOTALES.map(([k, texto]) => ({
          clave: k, etiqueta: texto, valor: k === "personas" ? tot.personas : dineroExacto(tot[k]), tono: k === "neto" ? "dinero" : null, atributos: { "data-total": k },
        }))} />
        <p className="m-0 mt-2 text-[12px] text-slate-500" data-chico>{data?.anterior ? `La diferencia es contra la ${data.anterior.texto.toLowerCase()}.` : "No hay nómina anterior de esta periodicidad para comparar."}</p>
      </div>

      <div className={FILA_FILTROS} role="search" aria-label="Filtros de la prenómina">
        <label className={BUSCADOR}>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <input type="search" aria-label="Buscar persona" data-compacto data-buscar-prenomina value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar persona o departamento…"
            className="h-9 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-[13px] text-slate-800 outline-none focus:border-[#2563eb]" />
        </label>
        <select aria-label="Departamento" data-compacto data-depto-prenomina value={depto} onChange={(e) => setDepto(e.target.value)}
          className="h-9 rounded-xl border border-gray-200 bg-white px-3 text-[13px] font-semibold text-gray-700 outline-none focus:border-[#2563eb]">
          <option value="">Todos los departamentos</option>
          {departamentos.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        {filtro ? (
          <button type="button" onClick={() => setFiltro("")} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50 px-3 text-[13px] font-semibold text-[#1d4ed8]" data-filtro-activo={filtro}>
            {FILTROS_PRENOMINA[filtro].texto} <X aria-hidden="true" className="size-4" /><span className="sr-only">Quitar filtro</span>
          </button>
        ) : null}
      </div>

      <section className={TARJETA_TABLA} aria-label="Personas de la prenómina">
        <BarraTabla page={pag.page} limit={pag.limit} total={pag.total} onPageChange={pag.onPageChange} onLimitChange={pag.onLimitChange}
          izquierda={<Button variant="outline" onClick={exportar} disabled={!filas.length || Boolean(descarga.ocupada)} data-exportar-prenomina className={`h-9 px-3.5 text-[13px] lg:h-9 ${BOTON_BARRA}`}><Download aria-hidden="true" className="size-4" /> {descarga.ocupada ? "Preparando…" : "Exportar Excel"}</Button>} />
        {descarga.error ? <div role="alert" className="px-4 pb-3"><AvisoFicha tono="error">{descarga.error.mensaje}</AvisoFicha></div> : null}
        {!filas.length ? (
          <p className="py-12 text-center text-[13px] text-slate-400">{todas.length ? "Nadie coincide con la búsqueda." : "Nadie entra en esta nómina."}</p>
        ) : (
          <>
            <div className={`hidden lg:block ${DESPLAZA_TABLA}`}>
              <table className="w-full min-w-[1180px] border-collapse" data-tabla-adamia data-tabla-prenomina>
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Persona</th><th scope="col" className={TH}>Puesto</th><th scope="col" className={TH}>Departamento</th>
                    <th scope="col" className={`${TH} text-right`}>Percepciones</th><th scope="col" className={`${TH} text-right`}>Deducciones</th>
                    <th scope="col" className={`${TH} text-right`}>ISR</th><th scope="col" className={`${TH} text-right`}>IMSS</th><th scope="col" className={`${TH} text-right`}>Neto</th>
                    <th scope="col" className={`${TH} text-right`}>Vs. anterior</th><th scope="col" className={TH}>Avisos</th>
                  </tr>
                </thead>
                <tbody>
                  {pag.visibles.map((f) => (
                    <tr key={f.id_recibo} tabIndex={0} onClick={() => abrir(f)} onKeyDown={(e) => teclas(e, f)} aria-label={`Abrir el recibo de ${f.nombre}`}
                      className={`${FILA_CLIC} focus-visible:bg-gray-50 focus-visible:outline-none`} data-fila-prenomina={f.id_empleado}>
                      <td className={CELDA_NOMBRE}>{f.nombre}</td>
                      <td>{f.puesto || <span className={SECUNDARIO}>—</span>}</td>
                      <td>{f.departamento || <span className={SECUNDARIO}>—</span>}</td>
                      <td className="text-right">{dineroExacto(f.percepciones)}</td>
                      <td className="text-right">{dineroExacto(f.deducciones)}</td>
                      <td className="text-right">{dineroExacto(f.isr)}</td>
                      <td className="text-right">{dineroExacto(f.imss)}</td>
                      <td className={`text-right font-bold ${f.neto < 0 ? "text-red-700" : "text-slate-900"}`}>{dineroExacto(f.neto)}</td>
                      <td className="text-right"><Diferencia fila={f} /></td>
                      <td><Avisos avisos={f.avisos} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Celular: una tarjeta por persona (sin tabla ancha). */}
            <ul className="m-0 flex list-none flex-col p-0 lg:hidden" data-lista-prenomina>
              {pag.visibles.map((f) => (
                <li key={f.id_recibo} className="border-b border-gray-100 last:border-b-0">
                  <button type="button" onClick={() => abrir(f)} className="flex w-full flex-col gap-1.5 px-4 py-3 text-left text-[13px] hover:bg-gray-50" data-fila-prenomina={f.id_empleado}>
                    <span className="flex w-full items-start justify-between gap-3">
                      <span className="min-w-0"><span className="block font-semibold text-slate-800">{f.nombre}</span><span className="block text-[12px] text-slate-500" data-chico>{[f.puesto, f.departamento].filter(Boolean).join(" · ")}</span></span>
                      <span className="shrink-0 text-right text-[15px] font-bold tabular-nums text-slate-900">{dineroExacto(f.neto)}</span>
                    </span>
                    <span className="grid w-full grid-cols-2 gap-x-3 gap-y-0.5 text-[12px] tabular-nums text-slate-600" data-chico>
                      <span>Percepciones {dineroExacto(f.percepciones)}</span><span>Deducciones {dineroExacto(f.deducciones)}</span>
                      <span>ISR {dineroExacto(f.isr)}</span><span>IMSS {dineroExacto(f.imss)}</span>
                    </span>
                    <span className="flex w-full flex-wrap items-center justify-between gap-2"><Diferencia fila={f} /><Avisos avisos={f.avisos} /></span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      {filas.length ? <p className="m-0 text-[12px] text-slate-500" data-chico>{personas(filas.length)} de {todas.length}. Pica una persona para abrir su recibo.</p> : null}
    </section>
  );
}
