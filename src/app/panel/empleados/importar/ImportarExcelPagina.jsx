"use client";

// Importar desde Excel (04/12/2026, maqueta aprobada por el dueño). Tres tipos (empleados nuevos, actualizar empleados,
// saldos de vacaciones) y cuatro pasos: descargar la plantilla → subir el archivo → revisar cada fila (nada se guarda
// todavía) → importar solo las filas correctas. Las filas con error se descargan en un Excel con su «Motivo».
// Reglas y textos de la tabla: src/lib/importarExcel.mjs. Servidor: /checador/empleados/importar/* (backend).
// Empleados nuevos sigue usando la MISMA importación de siempre (POST /importar), que vuelve a revisar cada fila.
import { useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Check, CheckCircle2, Download, FileSpreadsheet, Images, Loader2, Upload } from "lucide-react";
import axios from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import { SinPermiso } from "@/components/permisos/GuardaPermiso";
import { BOTON_TEXTO, VARIANTE_TEXTO } from "@/components/tabla/estandar/Acciones";
import { TARJETA_TABLA, DESPLAZA_TABLA, TH, etiqueta } from "@/components/tabla/estandar/estilos";
import { TIPOS, FILTROS, lineasDe, filtrar, conteo, textoImportar, textoResultado, erroresResultado } from "@/lib/importarExcel.mjs";

const API = process.env.NEXT_PUBLIC_RUTA_BACKEND;
const ETIQUETA_ESTADO = { ok: "Lista", aviso: "Aviso", error: "Error" };
const TONO_ESTADO = { ok: "exito", aviso: "aviso", error: "error" };
const boton = (variante) => `${BOTON_TEXTO} ${VARIANTE_TEXTO[variante]}`;

/** Mensaje de error del servidor (o uno general). Una descarga fallida llega como Blob: se lee su JSON. */
async function mensajeDe(err, general) {
  const datos = err?.response?.data;
  if (datos instanceof Blob) {
    try { return JSON.parse(await datos.text()).error || general; } catch { return general; }
  }
  return datos?.error || datos?.mensaje || general;
}

function guardarArchivo(blob, nombre) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

function Paso({ n, hecho, titulo, texto, children }) {
  return (
    <div data-paso={n} data-hecho={hecho ? "si" : "no"} className="flex min-w-0 flex-col gap-1.5 rounded-xl border border-slate-200 bg-white p-3.5">
      <p className="m-0 flex items-center gap-2 text-[14px] font-semibold text-slate-900">
        <span aria-hidden="true" className={`inline-grid size-6 shrink-0 place-items-center rounded-full text-[12px] font-bold text-white ${hecho ? "bg-[#16a34a]" : "bg-[#2563eb]"}`}>
          {hecho ? <Check className="size-3.5" strokeWidth={3} /> : n}
        </span>
        {titulo}
        {hecho ? <span className="sr-only">(hecho)</span> : null}
      </p>
      <p className="m-0 text-[13px] text-slate-600">{texto}</p>
      {children ? <div className="mt-1 flex min-w-0 flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

/** «Así se ve la plantilla»: un vistazo a la hoja de datos, sus hojas y tres consejos. */
function VistaPlantilla({ tipo, empresa }) {
  const t = TIPOS[tipo];
  const filas = [["", "A", "B", "C"], ["1", ...t.hoja.encabezados], ["2", ...t.hoja.ejemplo]];
  return (
    <aside aria-label="Así se ve la plantilla" data-vista-plantilla className="self-start overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <p className="m-0 bg-[#107c41] px-3 py-2 text-[13px] font-semibold text-white">{`${t.hoja.nombre}${empresa ? `-${empresa}` : ""}.xlsx`}</p>
      <div className="grid grid-cols-[28px_repeat(3,minmax(0,1fr))] text-[12px]" role="presentation">
        {filas.flatMap((fila, r) => fila.map((v, c) => (
          <div key={`${r}-${c}`} className={`truncate border-b border-r border-slate-200 px-1.5 py-1 ${r === 0 || c === 0 ? "bg-slate-100 text-center text-slate-500" : r === 1 ? "bg-[#eaf1ff] font-bold text-slate-900" : "italic text-slate-500"}`}>{v}</div>
        )))}
      </div>
      <div className="flex flex-wrap gap-0.5 bg-slate-100 p-1.5 text-[12px]">
        {t.hoja.hojas.map((h, i) => <span key={h} className={`rounded-md px-2 py-1 ${i === 1 ? "bg-white font-bold text-[#107c41]" : "text-slate-600"}`}>{h}</span>)}
      </div>
      <ul className="m-0 space-y-1 py-3 pl-7 pr-4 text-[13px] text-slate-600">
        {t.consejos.map((c) => <li key={c}>{c}</li>)}
      </ul>
    </aside>
  );
}

export default function ImportarExcelPagina() {
  const q = useSearchParams();
  const router = useRouter();
  const { dataUser } = useAuth();
  const empresas = dataUser?.empresas_detalle ?? [];
  const pedida = q.get("empresa");
  const idEmpresa = pedida && pedida !== "all" ? pedida : empresas.length === 1 ? String(empresas[0].id_empresa) : "";
  const nombreEmpresa = empresas.find((e) => String(e.id_empresa) === String(idEmpresa))?.nombre_empresa ?? "";

  const [tipo, setTipo] = useState(TIPOS[q.get("tipo")] ? q.get("tipo") : "nuevos");
  const [excel, setExcel] = useState(null);
  const [zip, setZip] = useState(null);
  const [revision, setRevision] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [filtro, setFiltro] = useState("todas");
  const [ocupado, setOcupado] = useState(""); // "plantilla" | "revisar" | "importar" | "errores"
  const [plantillaLista, setPlantillaLista] = useState(false);
  const [error, setError] = useState("");
  const entradaExcel = useRef(null);
  const entradaZip = useRef(null);

  const t = TIPOS[tipo];
  const lineas = useMemo(() => (revision ? lineasDe(tipo, revision) : []), [tipo, revision]);
  const visibles = useMemo(() => filtrar(lineas, filtro), [lineas, filtro]);
  const cuenta = useMemo(() => conteo(tipo, revision), [tipo, revision]);
  const cuentaLineas = useMemo(() => Object.fromEntries(FILTROS.map((f) => [f.id, new Set(filtrar(lineas, f.id).map((l) => l.fila)).size])), [lineas]);

  if (dataUser?.tipo_usuario === "Empleado" || dataUser?.esEmpleado) return <SinPermiso />;

  const reiniciar = () => {
    setExcel(null);
    setZip(null);
    setRevision(null);
    setResultado(null);
    setFiltro("todas");
    setError("");
    if (entradaExcel.current) entradaExcel.current.value = "";
    if (entradaZip.current) entradaZip.current.value = "";
  };
  const elegirTipo = (nuevo) => {
    if (nuevo === tipo || ocupado) return;
    reiniciar();
    setPlantillaLista(false);
    setTipo(nuevo);
  };

  const formulario = (archivo, fotos) => {
    const datos = new FormData();
    datos.append("id_empresa", idEmpresa);
    datos.append("file", archivo);
    if (fotos) datos.append("fotos", fotos);
    return datos;
  };

  const descargarPlantilla = async () => {
    setOcupado("plantilla");
    setError("");
    try {
      const r = await axios.get(`${API}${t.plantilla}`, { params: { id_empresa: idEmpresa }, responseType: "blob" });
      guardarArchivo(new Blob([r.data]), t.nombrePlantilla);
      setPlantillaLista(true);
    } catch (err) {
      setError(await mensajeDe(err, "No se pudo descargar la plantilla."));
    } finally {
      setOcupado("");
    }
  };

  const revisar = async (archivo, fotos) => {
    setOcupado("revisar");
    setError("");
    setRevision(null);
    setResultado(null);
    setFiltro("todas");
    try {
      const { data } = await axios.post(`${API}${t.validar}`, formulario(archivo, fotos), { headers: { "Content-Type": "multipart/form-data" } });
      setRevision(data);
    } catch (err) {
      setError(await mensajeDe(err, "No se pudo revisar el archivo."));
    } finally {
      setOcupado("");
    }
  };

  const elegirExcel = (archivo) => {
    if (!archivo) return;
    setExcel(archivo);
    revisar(archivo, zip);
  };
  const elegirZip = (archivo) => {
    setZip(archivo || null);
    if (excel) revisar(excel, archivo || null);
  };

  const importar = async () => {
    setOcupado("importar");
    setError("");
    try {
      const { data } = await axios.post(`${API}${t.importar}`, formulario(excel, t.fotos ? zip : null), { headers: { "Content-Type": "multipart/form-data" } });
      setResultado(data);
    } catch (err) {
      setError(await mensajeDe(err, "No se pudo guardar. Nada cambió; intenta de nuevo."));
    } finally {
      setOcupado("");
    }
  };

  const descargarErrores = async () => {
    setOcupado("errores");
    setError("");
    try {
      const r = await axios.post(`${API}${t.errores}`, formulario(excel), { headers: { "Content-Type": "multipart/form-data" }, responseType: "blob" });
      guardarArchivo(new Blob([r.data]), t.nombreErrores);
    } catch (err) {
      setError(await mensajeDe(err, "No se pudo descargar el archivo con errores."));
    } finally {
      setOcupado("");
    }
  };

  const revisado = Boolean(revision);
  const importado = Boolean(resultado);
  const errores = erroresResultado(tipo, resultado);
  const columnas = t.columnas;

  return (
    <div data-vista="importar-excel" className="space-y-5">
      <EncabezadoPagina
        ruta={[{ texto: "Personas" }, { texto: "Empleados", href: "/panel/empleados" }, { texto: "Importar desde Excel" }]}
        titulo="Importar desde Excel"
        descripcion={<span className="block max-w-[70ch] text-[14px]">Descarga la plantilla con los catálogos de tu empresa, llénala y súbela. Antes de guardar revisas cada fila: lo que está bien entra, lo que tiene errores te lo explicamos.</span>}
      />

      {!idEmpresa ? (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
          <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1">Elige una empresa específica para importar.</span>
          {empresas.length ? (
            <select aria-label="Empresa" defaultValue="" onChange={(e) => e.target.value && router.replace(`/panel/empleados/importar?empresa=${encodeURIComponent(e.target.value)}&tipo=${tipo}`)} className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-800">
              <option value="" disabled>Empresa…</option>
              {empresas.map((e) => <option key={e.id_empresa} value={e.id_empresa}>{e.nombre_empresa}</option>)}
            </select>
          ) : null}
        </div>
      ) : null}

      <div role="group" aria-label="Qué quieres importar" className="flex flex-wrap gap-2">
        {Object.entries(TIPOS).map(([id, x]) => (
          <button key={id} type="button" data-tipo={id} aria-pressed={tipo === id} onClick={() => elegirTipo(id)} disabled={Boolean(ocupado)}
            className={`min-h-9 rounded-xl border px-3.5 py-2 text-left text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${tipo === id ? "border-[#2563eb] bg-[#eaf1ff] text-[#2563eb]" : "border-slate-200 bg-white text-slate-900 hover:border-slate-300"}`}>
            {x.titulo}
            <small className="block text-[12.5px] font-medium text-slate-600">{x.ayuda}</small>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" data-pasos>
        <Paso n={1} hecho={plantillaLista || revisado} titulo="Descargar plantilla" texto={t.paso1}>
          <button type="button" className={boton("secundario")} onClick={descargarPlantilla} disabled={!idEmpresa || Boolean(ocupado)}>
            {ocupado === "plantilla" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
            Descargar plantilla
          </button>
        </Paso>
        <Paso n={2} hecho={Boolean(excel)} titulo="Subir archivo" texto={t.paso2}>
          <label className={`${boton(excel ? "secundario" : "primario")} cursor-pointer ${!idEmpresa || ocupado ? "pointer-events-none opacity-50" : ""}`}>
            <FileSpreadsheet aria-hidden="true" />
            {excel ? "Cambiar Excel" : "Elegir Excel"}
            <input ref={entradaExcel} type="file" accept=".xlsx" className="sr-only" data-entrada="excel" disabled={!idEmpresa || Boolean(ocupado)}
              onChange={(e) => { elegirExcel(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {t.fotos ? (
            <label className={`${boton("secundario")} cursor-pointer ${!idEmpresa || ocupado ? "pointer-events-none opacity-50" : ""}`} title="ZIP con fotos (opcional). Cada foto con el correo exacto: juan@empresa.com.jpg">
              <Images aria-hidden="true" />
              {zip ? "Cambiar ZIP" : "Fotos (ZIP)"}
              <input ref={entradaZip} type="file" accept=".zip" className="sr-only" data-entrada="zip" disabled={!idEmpresa || Boolean(ocupado)}
                onChange={(e) => { elegirZip(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          ) : null}
          {excel ? (
            <span data-archivo className="max-w-full rounded-lg [overflow-wrap:anywhere] bg-green-50 px-2.5 py-1.5 text-[13px] font-semibold text-green-700">
              {excel.name}{revisado ? ` · ${revision.totalFilas} ${revision.totalFilas === 1 ? "fila" : "filas"}` : ""}{zip ? ` · ${zip.name}` : ""}
            </span>
          ) : null}
        </Paso>
        <Paso n={3} hecho={revisado && importado} titulo="Revisar" texto="Cada fila en verde o rojo. Nada se ha guardado todavía.">
          {ocupado === "revisar" ? <span className={etiqueta("info")}><Loader2 className="mr-1 size-3.5 animate-spin" aria-hidden="true" />Revisando…</span>
            : revisado && !importado ? <span className={etiqueta("aviso")}>En revisión</span> : null}
        </Paso>
        <Paso n={4} hecho={importado} titulo="Importar" texto="Entran solo las filas correctas. Las demás las descargas y corriges.">
          {importado ? <span className={etiqueta("exito")}>Hecho</span> : null}
        </Paso>
      </div>

      {error ? (
        <p role="alert" className="m-0 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{error}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-labelledby="titulo-revision" data-revision className={`${TARJETA_TABLA} min-w-0`}>
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 px-4 py-3">
            <h2 id="titulo-revision" className="m-0 text-[15px] font-bold text-slate-900">
              {revisado ? `Revisión: ${revision.totalFilas} ${revision.totalFilas === 1 ? "fila" : "filas"}` : "Revisión"}
            </h2>
            {revisado ? (
              <div role="group" aria-label="Filtrar filas" className="flex flex-wrap gap-1.5">
                {FILTROS.map((f) => (
                  <button key={f.id} type="button" data-filtro={f.id} aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}
                    className={`min-h-9 whitespace-nowrap rounded-full border px-3 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${filtro === f.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
                    {f.texto} <span className="tabular-nums">{cuentaLineas[f.id]}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {!revisado ? (
            <p className="m-0 px-4 py-10 text-center text-[13px] text-slate-600">
              {ocupado === "revisar" ? "Revisando el archivo…" : "Sube el archivo para ver aquí cada fila antes de guardar."}
            </p>
          ) : (
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse text-[13px] tabular-nums text-slate-700">
                <thead className="max-sm:hidden">
                  <tr className="bg-slate-50">
                    {columnas.map((c) => <th key={c.key} className={TH}>{c.titulo}</th>)}
                    <th className={TH}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.length ? visibles.map((l) => (
                    <tr key={l.clave} data-estado={l.estado} className="border-t border-slate-100 align-top max-sm:grid max-sm:gap-0.5 max-sm:px-3 max-sm:py-2.5">
                      {columnas.map((c) => (
                        <td key={c.key} data-l={c.titulo} data-mal={l.mal.has(c.key) ? "si" : undefined}
                          className={`px-3 py-2.5 max-sm:flex max-sm:justify-between max-sm:gap-3 max-sm:px-0 max-sm:py-0.5 max-sm:text-right max-sm:before:text-[12px] max-sm:before:text-slate-500 max-sm:before:content-[attr(data-l)] ${c.key === "fila" ? "whitespace-nowrap text-slate-500" : ""} ${c.key === "nombre" || c.key === "empleado" ? "font-semibold text-slate-800 sm:min-w-[150px]" : ""} ${l.mal.has(c.key) ? "bg-red-50 text-red-800 max-sm:bg-transparent" : ""}`}>
                          <span className="min-w-0 break-words">{l.celdas[c.key]}</span>
                        </td>
                      ))}
                      <td data-l="Estado" className="px-3 py-2.5 sm:min-w-[190px] max-sm:flex max-sm:justify-between max-sm:gap-3 max-sm:px-0 max-sm:py-0.5 max-sm:before:text-[12px] max-sm:before:text-slate-500 max-sm:before:content-[attr(data-l)]">
                        <span className="flex min-w-0 flex-col items-start gap-0.5 sm:max-w-[260px] max-sm:items-end max-sm:text-right">
                          <span className={etiqueta(TONO_ESTADO[l.estado])}>{ETIQUETA_ESTADO[l.estado]}</span>
                          {l.mensajes.map((m, i) => (
                            <span key={i} data-mensaje={m.tipo} className={`break-words text-[12.5px] ${m.tipo === "error" ? "text-red-600" : "text-amber-700"}`}>{m.texto}</span>
                          ))}
                        </span>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={columnas.length + 1} className="px-3 py-8 text-center text-slate-600">No hay filas con este filtro.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {importado ? (
            <div role="status" data-resultado className="border-t border-slate-100 bg-green-50 px-4 py-3.5 text-[13px] text-green-800">
              <p className="m-0 flex items-start gap-2 font-semibold"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{textoResultado(tipo, resultado)}</p>
              {errores.length ? (
                <ul className="m-0 mt-2 max-h-40 space-y-0.5 overflow-y-auto pl-6 text-red-700">
                  {errores.map((e, i) => <li key={`${e.fila}-${i}`}>Fila {e.fila}: {e.texto}</li>)}
                </ul>
              ) : null}
              {resultado.fotosNoAsociadas?.length ? (
                <ul className="m-0 mt-2 max-h-32 space-y-0.5 overflow-y-auto pl-6 text-slate-700">
                  {resultado.fotosNoAsociadas.map((f, i) => <li key={`${f.archivo}-${i}`}>Foto {f.archivo}: {f.motivo}</li>)}
                </ul>
              ) : null}
            </div>
          ) : null}

          {revisado ? (
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 px-4 py-3">
              <p data-totales className="m-0 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-700">
                <span><b className="text-[15px] text-green-700">{cuenta.ok}</b> listas</span>
                <span><b className="text-[15px] text-amber-700">{cuenta.aviso}</b> con aviso</span>
                <span><b className="text-[15px] text-red-600">{cuenta.error}</b> con error</span>
                {cuenta.sinCambios ? <span><b className="text-[15px] text-slate-700">{cuenta.sinCambios}</b> sin cambios</span> : null}
              </p>
              <div className="flex flex-wrap gap-2">
                {importado ? (
                  <button type="button" className={boton("secundario")} onClick={reiniciar}><Upload aria-hidden="true" />Subir otro archivo</button>
                ) : null}
                <button type="button" data-accion="errores" className={boton("secundario")} onClick={descargarErrores} disabled={!cuenta.error || Boolean(ocupado)}>
                  {ocupado === "errores" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
                  Descargar filas con error (.xlsx)
                </button>
                <button type="button" data-accion="importar" className={boton("primario")} onClick={importar} disabled={!cuenta.importables || importado || Boolean(ocupado)}>
                  {ocupado === "importar" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
                  {textoImportar(tipo, cuenta.importables)}
                </button>
              </div>
            </div>
          ) : null}
        </section>

        <VistaPlantilla tipo={tipo} empresa={nombreEmpresa.replace(/\s+/g, "")} />
      </div>
    </div>
  );
}
