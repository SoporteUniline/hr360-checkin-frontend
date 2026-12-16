"use client";

// Cumplimiento de checklists: % promedio por persona en el periodo (lo que aprobó el
// revisor, según el peso de cada pregunta; no enviado = 0 %; no aplica y por revisar no cuentan), a tiempo y tarde, y si
// gana el bono. Abajo, productividad: las preguntas que más fallan. Todo lo calcula el servidor; se exporta a Excel.
// (16/12/2026, INC descargas cortadas) El código del Excel se descarga al pulsar Exportar: si no llega, el aviso queda
// junto al botón y la pantalla sigue (antes ExcelJS venía en la carga de Checklists y un archivo cortado la tumbaba).
import { useState } from "react";
import useSWR from "swr";
import axios from "@/lib/axios";
import { ganaBono } from "@/lib/tareas/reglas.mjs";
import { cargarCodigo } from "@/lib/cargaSegura.mjs";
import { useAccionDescarga } from "@/components/carga/useAccionDescarga";
import { useTareas } from "./store";
import { Barra, IndicadorPorRevisar, colorCalificacion, fechaCorta } from "./comun";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { cn } from "@/lib/utils";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import { FilaFiltros, FiltroCatalogo, FiltroLista, FinFiltros } from "@/components/tabla/estandar/Filtros";
import { AvisoFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import {
  CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SELECT_FILTRO_NATIVO, SIN_DATOS, TARJETA_TABLA, TH, TH_NOMBRE, VACIO,
  etiqueta,
} from "@/components/tabla/estandar/estilos";

const get = (url) => axios.get(url).then((r) => r.data);
const PERIODOS = [["7", "Últimos 7 días"], ["14", "Últimos 14 días"], ["30", "Últimos 30 días"], ["quincena", "Esta quincena"]];
const color = (p) => (p >= 90 ? "bg-green-600" : p >= 75 ? "bg-amber-500" : "bg-red-500");

export default function Cumplimiento({ porRevisar = 0 }) {
  const { idEmpresa, checklists, sucursales, hoy } = useTareas();
  const [periodo, setPeriodo] = useState("14");
  const [checklist, setChecklist] = useState("");
  const [sucursal, setSucursal] = useState("");
  const [minimo, setMinimo] = useState(90);
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [grupo, setGrupo] = useState(""); // segmento de la franja: «ganan» | «medio» | «bajo» | ""
  const desde = periodo === "quincena" ? `${hoy.slice(0, 8)}${Number(hoy.slice(8)) <= 15 ? "01" : "16"}` : new Date(Date.parse(`${hoy}T12:00:00Z`) - (Number(periodo) - 1) * 86400000).toISOString().slice(0, 10);
  const q = new URLSearchParams({ empresa: idEmpresa, desde, hasta: hoy, ...(checklist ? { checklist } : {}), ...(sucursal ? { sucursal } : {}) });
  const { data, isLoading, error } = useSWR(`/checador/tareas/cumplimiento?${q}`, get, { keepPreviousData: true });
  const filas = data?.personas ?? [];
  const fallas = data?.fallas ?? [];
  const ganan = filas.filter((r) => ganaBono(r.promedio, minimo)).length;

  const descarga = useAccionDescarga();
  const excel = () => cargarCodigo(() => import("@/utils/exportExcelJS"), { que: "el Excel" }).then((m) => m.exportToExcel);
  const exportar = () => descarga.ejecutar("personas", async () => (await excel())(
    filas.map((r) => ({ persona: r.nombre, puesto: r.puesto, sucursal: r.sucursal, asignados: r.asignados, enviados: r.enviados, aTiempo: r.a_tiempo, tarde: r.tarde, sinEnviar: r.no_enviados, porRevisar: r.por_revisar, promedio: r.promedio ?? "", bono: ganaBono(r.promedio, minimo) ? "Sí" : "No" })),
    [{ header: "Persona", key: "persona", width: 24 }, { header: "Puesto", key: "puesto", width: 22 }, { header: "Sucursal", key: "sucursal", width: 14 }, { header: "Asignados", key: "asignados", width: 11 }, { header: "Enviados", key: "enviados", width: 11 }, { header: "A tiempo", key: "aTiempo", width: 10 }, { header: "Tarde", key: "tarde", width: 8 }, { header: "Sin enviar", key: "sinEnviar", width: 11 }, { header: "Por revisar", key: "porRevisar", width: 11 }, { header: "% cumplimiento", key: "promedio", width: 15 }, { header: `Bono (>=${minimo}%)`, key: "bono", width: 12 }],
    `Cumplimiento checklists ${desde} a ${hoy}`, { sheetName: "Cumplimiento" },
  ));
  const exportarFallas = () => descarga.ejecutar("fallas", async () => (await excel())(
    fallas.map((f) => ({ pregunta: f.pregunta, checklist: f.checklist, promedio: f.promedio, veces: f.veces, mal: f.porcentaje_mal })),
    [{ header: "Pregunta", key: "pregunta", width: 40 }, { header: "Checklist", key: "checklist", width: 28 }, { header: "Promedio %", key: "promedio", width: 12 }, { header: "Veces", key: "veces", width: 8 }, { header: "% salió mal", key: "mal", width: 12 }],
    `Fallas por pregunta ${desde} a ${hoy}`, { sheetName: "Preguntas" }, // sin acentos: con «más» Chromium nombró el archivo «download»
  ));

  // (01/12/2026) Homologado (docs/homologacion.md): fila de filtros sin tarjeta, tabla estándar con BarraTabla arriba
  // (Exportar a la izquierda, 10/50/100 a la derecha), puesto y sucursal en columnas propias (una línea por persona) y
  // «Preguntas que más fallan» como sección plana con la misma tabla.
  // (16/12/2026, decisiones definitivas) La cifra del bono sale del párrafo y es la franja de indicadores del periodo
  // (como «Solicitudes del periodo» en Permisos; los segmentos filtran la tabla sobre lo ya cargado). Filtros con caja en
  // una fila con «N por revisar» al final; cada exportación dice de qué tabla es («Exportar personas» / «Exportar
  // preguntas»; los archivos y sus columnas no cambian).
  const grupoDe = (r) => (ganaBono(r.promedio, minimo) ? "ganan" : (r.promedio ?? 0) >= 75 ? "medio" : "bajo");
  const cuenta = (g) => filas.filter((r) => grupoDe(r) === g).length;
  const vistas = grupo ? filas.filter((r) => grupoDe(r) === grupo) : filas;
  const segmentos = [
    { id: "ganan", label: `Ganan (${minimo} % o más)`, n: cuenta("ganan"), color: "#22c55e" },
    { id: "medio", label: `Entre 75 y ${Math.max(75, minimo - 1)} %`, n: cuenta("medio"), color: "#eab308" },
    { id: "bajo", label: "Menos de 75 %", n: cuenta("bajo"), color: "#ef4444" },
  ].map((x) => ({ ...x, dato: x.id, activo: grupo === x.id, onClick: () => { setGrupo(grupo === x.id ? "" : x.id); setPagina(1); } }));
  const ultima = Math.max(1, Math.ceil(vistas.length / porPagina));
  const actual = Math.min(pagina, ultima);
  const filasPagina = vistas.slice((actual - 1) * porPagina, actual * porPagina);
  const fallasTop = fallas.slice(0, 10);
  return (
    <div className="space-y-5" data-cumplimiento>
      <ResumenFranja cifra={ganan} etiqueta={<>de {filas.length} ganan<br />el bono del periodo</>} segmentos={segmentos} cargando={isLoading && !data}>
        <button type="button" onClick={() => { setGrupo(""); setPagina(1); }} aria-pressed={!grupo} data-franja-todos
          className={`inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors max-md:min-h-11 ${!grupo ? "text-brand shadow-[0_1.5px_0_0_#2563eb]" : "text-gray-600 hover:text-gray-900"}`}>
          Todos <b className="font-bold tabular-nums text-gray-900">{filas.length}</b>
        </button>
      </ResumenFranja>
      <FilaFiltros etiqueta="Filtros de cumplimiento" data-filtros-cumplimiento>
        <FiltroLista etiqueta="Periodo" inicial="14" valor={periodo} alCambiar={(v) => { setPeriodo(v); setPagina(1); }} opciones={PERIODOS.map(([value, label]) => ({ value, label }))} />
        <FiltroCatalogo id="cumplimiento-filtro-checklist" etiqueta="Checklist" todos="Todos los checklists" buscar="Buscar checklist…" valor={checklist}
          alCambiar={(v) => { setChecklist(v); setPagina(1); }} opciones={checklists.map((c) => ({ value: String(c.id), label: c.nombre }))} />
        <FiltroCatalogo id="cumplimiento-filtro-sucursal" etiqueta="Sucursal" todos="Todas las sucursales" buscar="Buscar sucursal…" valor={sucursal}
          alCambiar={(v) => { setSucursal(v); setPagina(1); }} opciones={sucursales.map((x) => ({ value: x, label: x }))} />
        <label className="flex items-center gap-2 text-[13px] font-semibold text-gray-700">Bono desde
          <input aria-label="Porcentaje mínimo para el bono" type="number" min="50" max="100" className={cn(SELECT_FILTRO_NATIVO, "w-20 min-w-0 cursor-text")} data-filtro-caja value={minimo} onChange={(e) => setMinimo(Number(e.target.value) || 0)} />%
        </label>
        <FinFiltros><IndicadorPorRevisar n={porRevisar} /></FinFiltros>
      </FilaFiltros>
      <p className="m-0 text-[13px] text-slate-700" data-explicacion>Del {fechaCorta(desde)} al {fechaCorta(hoy)}. Cuenta lo que aprobó el revisor según el peso de cada pregunta; si no lo envió, cuenta 0 %. «No aplica» (no checó ese día) y los que están por revisar no cuentan. La cifra de arriba no cambia al paginar.</p>
      {error ? <div role="alert"><AvisoFicha tono="error">No se pudo cargar el cumplimiento.</AvisoFicha></div> : null}
      <div className={TARJETA_TABLA} data-tabla-cumplimiento>
        <BarraTabla page={actual} limit={porPagina} total={vistas.length} onPageChange={setPagina} onLimitChange={(n) => { setPorPagina(n); setPagina(1); }}
          izquierda={<BotonTexto accion="descargar" onClick={exportar} disabled={!filas.length || Boolean(descarga.ocupada)} data-accion="exportar-personas">{descarga.ocupada === "personas" ? "Preparando…" : "Exportar personas"}</BotonTexto>} />
        {descarga.error?.clave === "personas" ? <div role="alert" className="px-4 pb-3"><AvisoFicha tono="error">{descarga.error.mensaje}</AvisoFicha></div> : null}
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse">
            <thead><tr className={FILA_ENCABEZADO}>
              <th className={TH_NOMBRE}>Persona</th><th className={TH}>Puesto</th><th className={TH}>Sucursal</th><th className={TH}>Cumplimiento</th><th className={`${TH} text-right`}>Enviados</th><th className={`${TH} text-right`}>A tiempo</th><th className={`${TH} text-right`}>Tarde</th><th className={`${TH} text-right`}>Sin enviar</th><th className={`${TH} text-right`}>Por revisar</th><th className={`${TH} text-center`}>Bono</th>
            </tr></thead>
            <tbody>
              {filasPagina.map((r) => (
                <tr key={r.id_empleado} className={FILA}>
                  <td className={CELDA_NOMBRE}>{r.nombre}</td>
                  <td>{r.puesto || <span className={VACIO}>—</span>}</td>
                  <td>{r.sucursal || <span className={VACIO}>—</span>}</td>
                  <td><span className="flex items-center gap-2"><span className="w-14"><Barra porcentaje={r.promedio ?? 0} alto="h-1.5" color={color(r.promedio)} /></span><b className={`font-semibold ${colorCalificacion(r.promedio)}`}>{r.promedio ?? "—"} %</b></span></td>
                  <td className="text-right">{r.enviados} de {r.asignados}</td>
                  <td className="text-right">{r.a_tiempo}</td>
                  <td className={`text-right ${r.tarde ? "text-amber-700" : ""}`}>{r.tarde}</td>
                  <td className={`text-right ${r.no_enviados ? "font-semibold text-red-700" : ""}`}>{r.no_enviados}</td>
                  <td className="text-right">{r.por_revisar}</td>
                  <td className="text-center">{ganaBono(r.promedio, minimo) ? <span className={etiqueta("exito")}>Gana</span> : <span className={etiqueta("neutro")}>No</span>}</td>
                </tr>
              ))}
              {!vistas.length && !isLoading ? <tr><td colSpan={10} className={SIN_DATOS}>{filas.length ? "Nadie en este grupo." : "Aún no hay checklists en este periodo."}</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>

      <SeccionFicha aria-label="Preguntas que más fallan" titulo="Preguntas que más fallan"
        subtitulo="Promedio de cada pregunta en los checklists revisados del periodo (las 10 que más fallan).">
        {descarga.error?.clave === "fallas" ? <div role="alert" className="mb-3"><AvisoFicha tono="error">{descarga.error.mensaje}</AvisoFicha></div> : null}
        <div className={TARJETA_TABLA} data-tabla-fallas>
          <BarraTabla page={1} limit={10} total={fallasTop.length}
            izquierda={<BotonTexto accion="descargar" disabled={!fallas.length || Boolean(descarga.ocupada)} onClick={exportarFallas} data-accion="exportar-preguntas">{descarga.ocupada === "fallas" ? "Preparando…" : "Exportar preguntas"}</BotonTexto>} />
          <div className={DESPLAZA_TABLA}>
            <table className="w-full border-collapse">
              <thead><tr className={FILA_ENCABEZADO}>
                <th className={TH_NOMBRE}>Pregunta</th><th className={TH}>Checklist</th><th className={TH}>Promedio</th><th className={`${TH} text-right`}>Veces</th><th className={`${TH} text-right`}>Salió mal</th>
              </tr></thead>
              <tbody>
                {fallasTop.map((f) => (
                  <tr key={f.id_pregunta} className={FILA}>
                    <td className={CELDA_NOMBRE}>{f.pregunta}</td>
                    <td>{f.checklist}</td>
                    <td><span className="flex items-center gap-2"><span className="w-24"><Barra porcentaje={f.promedio} alto="h-1.5" color={color(f.promedio)} /></span><b className={`font-semibold ${colorCalificacion(f.promedio)}`}>{f.promedio} %</b></span></td>
                    <td className="text-right">{f.veces}</td>
                    <td className={`text-right font-semibold ${f.porcentaje_mal >= 20 ? "text-red-700" : "text-slate-700"}`}>{f.porcentaje_mal} % de las veces</td>
                  </tr>
                ))}
                {!fallas.length ? <tr><td colSpan={5} className={SIN_DATOS}>Aún no hay checklists revisados en este periodo.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </div>
      </SeccionFicha>
    </div>
  );
}
