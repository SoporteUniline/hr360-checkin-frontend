"use client";
// Moderar el muro, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md y docs/homologacion.md). Antes (maqueta
// «Moderacion», 27/11/2026): botones-filtro redondos, comentarios en bloques apilados y, a la derecha, la portada y las
// reglas del muro en tarjetas. Ahora, a todo el ancho y de arriba a abajo:
//   - EncabezadoPagina (título, descripción y selector de empresa) y las pestañas de Comunicados;
//   - fila de filtros: Reportados · Retenidos por palabra · Ocultos (Pestanas, con sus cuentas como antes);
//   - TARJETA_TABLA con BarraTabla arriba (paginación en el navegador: el servidor manda la lista completa) y UNA línea
//     por comentario: Autor, Comentario, Publicación, Situación (reportes / palabra / quién lo ocultó), Motivos y En
//     respuesta a; acciones de fila con AccionesFila (las mismas de antes y con los mismos nombres);
//   - secciones planas «Reglas del muro» y «Portada del muro» (SeccionFicha; antes tarjetas en la columna derecha).
// Reportados (se ocultan solos al juntar N reportes), retenidos por palabra bloqueada y ocultos. Ocultar NUNCA borra:
// queda en la bitácora con quién y cuándo. Sin anónimos. Portada: una imagen por empresa + título y enlace (https) opcionales.
// Backend (sin cambios): GET /moderacion, POST /moderacion/comentarios/:id, POST /moderacion/suspender, GET|PUT /config,
// PUT|DELETE /portada.
import { useEffect, useState } from "react";
import useSWR from "swr";
import { Eye, EyeOff, MessageSquareOff } from "lucide-react";
import axios from "@/lib/axios";
import { EncabezadoPagina } from "@/components/formulario";
import { SelectorEmpresa } from "@/components/nomina/comun";
import { Ventana } from "@/components/avisos/Ventana";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { Pestanas } from "@/components/tabla/estandar/Segmentado";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import { SeccionFicha } from "@/components/ficha/estandar/Ficha";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, FILA_FILTROS, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH,
  TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import {
  API, FILTROS_MODERACION, QUIEN_PUBLICA, errorDe, fechaHora, normalizarConfig, palabrasDe, quienPublica,
} from "@/lib/comunicados/comunicados.mjs";
import EditorPortada from "./EditorPortada";
import PestanasComunicados from "./PestanasComunicados";
import { AvisoError, Campo, Interruptor, Mensaje, ariaCampo, botonPrimario, botonSecundario, conEmpresa, entrada, get, opcionesSwr, useEmpresa, usePuedeEditar, useZona } from "./comun";

const autorDe = (c) => c?.autor?.nombre ?? c?.autor_nombre ?? c?.nombre ?? "Empleado";
const tituloDe = (c) => c?.comunicado?.titulo ?? c?.titulo_comunicado ?? c?.titulo ?? "";
const idEmpleadoDe = (c) => c?.autor?.id_empleado ?? c?.id_empleado ?? c?.autor?.id ?? null;
const Vacio = () => <span className="text-slate-300">—</span>;

// Situación del comentario según la pestaña (el mismo texto de antes).
function situacion(c, filtro, tz) {
  const oculto = [...(c.historial ?? [])].reverse().find((h) => h.accion === "ocultar" || h.accion === "ocultar_auto");
  const ocultoPor = c.oculto_por ?? oculto?.por;
  const ocultoEn = c.oculto_en ?? oculto?.en;
  return filtro === "reportados"
    ? `reportado por ${Number(c.reportes) || 0} ${Number(c.reportes) === 1 ? "persona" : "personas"}${c.oculto_automatico || c.estado === "oculto" ? " · oculto hasta que decidas" : ""}`
    : filtro === "retenidos" ? "retenido por palabra bloqueada"
      : `oculto${ocultoPor ? ` por ${ocultoPor}` : ""}${ocultoEn ? ` · ${fechaHora(ocultoEn, { tz })}` : ""}`;
}

// Las acciones de siempre, por pestaña: Reportados (Ocultar comentario, Dejarlo visible, Quitarle comentarios 7 días),
// Retenidos (Publicarlo, Descartar) y Ocultos (Volver a mostrar). Sin permiso de editar no hay acciones.
function accionesDe(c, filtro, alAccion, alSuspender) {
  if (filtro === "reportados") {
    return [
      { accion: "ocultar", etiqueta: "Ocultar comentario", Icono: EyeOff, onClick: () => alAccion(c, "ocultar") },
      { accion: "mostrar", etiqueta: "Dejarlo visible", Icono: Eye, onClick: () => alAccion(c, "mostrar") },
      idEmpleadoDe(c) && !c.autor?.suspendido_hasta ? { accion: "suspender", etiqueta: "Quitarle comentarios 7 días", Icono: MessageSquareOff, onClick: () => alSuspender(c) } : null,
    ].filter(Boolean);
  }
  if (filtro === "retenidos") {
    return [
      { accion: "aprobar", etiqueta: "Publicarlo", onClick: () => alAccion(c, "publicar") },
      { accion: "rechazar", etiqueta: "Descartar", onClick: () => alAccion(c, "descartar") },
    ];
  }
  return [{ accion: "mostrar", etiqueta: "Volver a mostrar", Icono: Eye, onClick: () => alAccion(c, "mostrar") }];
}

function Suspender({ comentario, alCerrar, alSuspender }) {
  const [dias, setDias] = useState(7);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const ok = async () => { setEnviando(true); setError(null); try { await alSuspender(dias); alCerrar(); } catch (e) { setError(errorDe(e)); } finally { setEnviando(false); } };
  return (
    <Ventana abierta={Boolean(comentario)} onOpenChange={(o) => !o && alCerrar()} titulo={`Quitarle comentarios a ${autorDe(comentario)}`} descripcion="No podrá comentar ni responder durante esos días. Queda en la bitácora." className="sm:max-w-md">
      <div className="grid gap-3 px-4 pb-5 pt-3 sm:px-6">
        <label htmlFor="susp-dias" className="text-sm font-semibold text-slate-800">Días</label>
        <select id="susp-dias" className={entrada} value={dias} onChange={(e) => setDias(Number(e.target.value))}>{[1, 3, 7, 15, 30].map((d) => <option key={d} value={d}>{d} {d === 1 ? "día" : "días"}</option>)}</select>
        {error ? <p role="alert" className="text-[13px] text-red-700">{error}</p> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={botonSecundario} onClick={alCerrar}>Cancelar</button>
          <button type="button" className={`${botonPrimario} bg-red-600 hover:bg-red-700`} disabled={enviando} onClick={ok}>{enviando ? "Un momento…" : "Quitar comentarios"}</button>
        </div>
      </div>
    </Ventana>
  );
}

function ReglasMuro({ config, empresa, alGuardar, editar }) {
  const [c, setC] = useState(() => normalizarConfig(config));
  const [palabras, setPalabras] = useState(() => normalizarConfig(config).palabras_bloqueadas.join("\n"));
  const [mensaje, setMensaje] = useState(null);
  const [guardando, setGuardando] = useState(false);
  useEffect(() => { const n = normalizarConfig(config); setC(n); setPalabras(n.palabras_bloqueadas.join("\n")); }, [config]);
  const quien = quienPublica(c);
  const guardar = async () => {
    setGuardando(true); setMensaje(null);
    try {
      await axios.put(`${API}/config`, { ...(empresa ? { empresa } : {}), publican_jefes: c.publican_jefes, publican_empleados: c.publican_empleados, permitir_reacciones: c.permitir_reacciones, permitir_comentarios: c.permitir_comentarios, palabras_bloqueadas: palabrasDe(palabras), umbral_reportes: c.umbral_reportes });
      setMensaje({ tipo: "ok", texto: "Reglas del muro guardadas." });
      await alGuardar();
    } catch (e) { setMensaje({ tipo: "error", texto: errorDe(e) }); }
    finally { setGuardando(false); }
  };
  return (
    <SeccionFicha titulo="Reglas del muro" subtitulo="Fotos hasta 10 por publicación. Videos solo de YouTube, para no llenar tu almacenamiento." data-reglas-muro
      acciones={editar ? <BotonTexto accion="guardar" variante="primario" disabled={guardando} onClick={guardar}>{guardando ? "Guardando…" : "Guardar reglas"}</BotonTexto> : null}>
      <fieldset disabled={!editar} className="grid gap-x-10 gap-y-3 text-[13px] lg:grid-cols-2">
        <div className="grid content-start gap-3">
          <Interruptor id="r-reacciones" checked={c.permitir_reacciones} onChange={(v) => setC({ ...c, permitir_reacciones: v })} etiqueta="Permitir me gusta" />
          <Interruptor id="r-comentarios" checked={c.permitir_comentarios} onChange={(v) => setC({ ...c, permitir_comentarios: v })} etiqueta="Permitir comentarios" />
          <label htmlFor="r-umbral" className="flex flex-wrap items-center gap-2 text-[13px] text-slate-800">Ocultar solo al juntar
            <input id="r-umbral" type="number" min={1} max={50} inputMode="numeric" className="h-9 w-20 rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" value={c.umbral_reportes} onChange={(e) => setC({ ...c, umbral_reportes: Number(e.target.value) })} />
            reportes, hasta que RH decida
          </label>
          <fieldset className="grid gap-1">
            <legend className="mb-1 text-[13px] font-semibold text-slate-900">Quién puede publicar en el muro</legend>
            {QUIEN_PUBLICA.map((q) => (
              <label key={q.clave} className="flex min-h-9 cursor-pointer items-center gap-3 text-[13px] text-slate-800">
                <input type="radio" name="quien-publica" className="size-4 accent-[#2563EB]" checked={quien === q.clave} onChange={() => setC({ ...c, publican_jefes: q.publican_jefes, publican_empleados: q.publican_empleados })} />{q.texto}
              </label>
            ))}
          </fieldset>
        </div>
        <Campo id="r-palabras" etiqueta="Palabras bloqueadas" ayuda="Una por línea. Un comentario con alguna queda retenido hasta que lo revises.">
          <textarea {...ariaCampo("r-palabras", null, true)} rows={5} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" value={palabras} onChange={(e) => setPalabras(e.target.value)} />
        </Campo>
      </fieldset>
      <Mensaje mensaje={mensaje} className="mt-3" />
    </SeccionFicha>
  );
}

export default function Moderacion() {
  const empresa = useEmpresa();
  const tz = useZona();
  const editar = usePuedeEditar();
  const [filtro, setFiltro] = useState("reportados");
  const [mensaje, setMensaje] = useState(null);
  const [suspender, setSuspender] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const url = empresa.listo ? conEmpresa(`${API}/moderacion?filtro=${filtro}`, empresa.idEmpresa) : null;
  const lista = useSWR(url, get, { ...opcionesSwr, keepPreviousData: true });
  const config = useSWR(empresa.listo ? conEmpresa(`${API}/config`, empresa.idEmpresa) : null, get, opcionesSwr);
  const portada = useSWR(empresa.listo ? conEmpresa(`${API}/portada`, empresa.idEmpresa) : null, get, opcionesSwr);
  const items = lista.data?.items ?? lista.data?.comentarios ?? [];
  const conteos = lista.data?.conteos ?? {};
  const pagina = Math.min(page, Math.max(1, Math.ceil(items.length / limit))); // si al moderar se vacía la última página
  const visibles = items.slice((pagina - 1) * limit, pagina * limit);
  const cuerpo = (x) => (empresa.idEmpresa ? { ...x, empresa: empresa.idEmpresa } : x);
  const TEXTO_OK = { ocultar: "Comentario oculto (queda en la bitácora).", mostrar: "El comentario está visible.", publicar: "Comentario publicado.", descartar: "Comentario descartado (queda en la bitácora)." };
  const accion = async (c, a) => {
    setMensaje(null);
    try { await axios.post(`${API}/moderacion/comentarios/${encodeURIComponent(c.id)}`, cuerpo({ accion: a })); setMensaje({ tipo: "ok", texto: TEXTO_OK[a] }); await lista.mutate(); }
    catch (e) { setMensaje({ tipo: "error", texto: errorDe(e) }); }
  };
  const suspenderA = async (dias) => {
    await axios.post(`${API}/moderacion/suspender`, cuerpo({ id_empleado: Number(idEmpleadoDe(suspender)), dias }));
    setMensaje({ tipo: "ok", texto: `${autorDe(suspender)} no podrá comentar durante ${dias} ${dias === 1 ? "día" : "días"}.` });
    await lista.mutate();
  };
  const elegir = (f) => { setFiltro(f); setPage(1); };
  const datosConfig = config.data?.config ?? config.data ?? {};
  const pestanas = FILTROS_MODERACION.map((f) => ({ id: f.clave, texto: `${f.texto}${conteos[f.clave] != null && f.clave !== "ocultos" ? ` (${conteos[f.clave]})` : ""}` }));

  return (
    <div className="space-y-5" data-pantalla="moderacion" data-estilo="adamia">
      <EncabezadoPagina titulo="Moderar el muro" descripcion="Tú pones las reglas. Todo comentario queda con nombre: no hay anónimos en el muro."
        acciones={<SelectorEmpresa {...empresa} />} />
      <PestanasComunicados />

      <div className={FILA_FILTROS} data-filtros-moderacion>
        {/* Con desplazamiento lateral en celular, para que las pestañas no ensanchen la página. */}
        <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
          <Pestanas opciones={pestanas} valor={filtro} onElegir={elegir} etiqueta="Comentarios por revisar" />
        </div>
      </div>

      <Mensaje mensaje={mensaje} />
      <AvisoError error={lista.error} porDefecto="No se pudo cargar la moderación." reintentar={lista.mutate} />

      <section aria-label="Comentarios" className={TARJETA_TABLA} data-lista-moderacion>
        <BarraTabla page={pagina} limit={limit} total={items.length} onPageChange={setPage} onLimitChange={setLimit} />
        {lista.isLoading && !lista.data ? <p role="status" className={SIN_DATOS}>Cargando…</p> : null}
        {lista.data && !items.length ? <p className={SIN_DATOS}>Nada por revisar aquí.</p> : null}
        {visibles.length ? (
          <div className={DESPLAZA_TABLA}>
            <table className="w-full border-collapse" data-tabla-moderacion>
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>Autor</th>
                  <th scope="col" className={TH}>Comentario</th>
                  <th scope="col" className={TH}>Publicación</th>
                  <th scope="col" className={TH}>Situación</th>
                  <th scope="col" className={TH}>Motivos</th>
                  <th scope="col" className={TH}>En respuesta a</th>
                  {editar ? <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th> : null}
                </tr>
              </thead>
              <tbody>
                {visibles.map((c) => {
                  const motivos = Array.isArray(c.motivos) ? c.motivos.filter(Boolean).join(" · ") : "";
                  const respuesta = c.respuesta_a ? `${c.respuesta_a.autor}: «${String(c.respuesta_a.texto ?? "").slice(0, 120)}»` : "";
                  return (
                    <tr key={c.id} data-comentario-moderar={c.id} className={FILA}>
                      <td className={CELDA_NOMBRE} data-col="autor">
                        <span className="inline-flex items-center gap-2">
                          {autorDe(c)}:
                          {c.autor?.suspendido_hasta ? <span className={etiqueta("aviso")}>Sin comentarios hasta {fechaHora(c.autor.suspendido_hasta, { tz })}</span> : null}
                        </span>
                      </td>
                      {/* Texto de una persona: siempre como texto (sin HTML), en una línea; completo en el title. */}
                      <td data-col="comentario"><span className="block max-w-[320px] truncate" title={String(c.texto ?? "")}>{String(c.texto ?? "")}</span></td>
                      <td data-col="publicacion"><span className="block max-w-[240px] truncate" title={tituloDe(c)}>En «{tituloDe(c)}»</span></td>
                      <td data-col="situacion">{situacion(c, filtro, tz)}</td>
                      <td data-col="motivos">{motivos ? <span className="block max-w-[200px] truncate" title={motivos}>{motivos}</span> : <Vacio />}</td>
                      <td data-col="respuesta">{respuesta ? <span className={`block max-w-[240px] truncate ${SECUNDARIO}`} title={respuesta}>{respuesta}</span> : <Vacio />}</td>
                      {editar ? <td className={CELDA_ACCIONES}><AccionesFila acciones={accionesDe(c, filtro, accion, setSuspender)} max={4} /></td> : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
      <p className="text-[13px] text-slate-500">Ocultar no borra: queda en el historial con quién lo ocultó y cuándo, por si hace falta en un caso laboral.</p>

      <div className="space-y-5 pt-2">
        {config.data
          ? <ReglasMuro config={datosConfig} empresa={empresa.idEmpresa} alGuardar={config.mutate} editar={editar} />
          : <AvisoError error={config.error} porDefecto="No se pudieron cargar las reglas del muro." />}
        {editar ? (
          <SeccionFicha titulo="Portada del muro">
            <EditorPortada portada={portada.data?.portada ?? null} empresa={empresa.idEmpresa} alGuardar={portada.mutate} marco={false} />
          </SeccionFicha>
        ) : null}
      </div>
      <Suspender comentario={suspender} alCerrar={() => setSuspender(null)} alSuspender={suspenderA} />
    </div>
  );
}
