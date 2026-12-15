"use client";
// Redactar comunicado (maqueta «Redactar», aprobada 27/11/2026): tipo, texto, fotos (hasta 10), un PDF, video de YouTube,
// me gusta y comentarios, nivel (normal o confirmación de leído con recordatorio automático), para quién (conteo en vivo),
// canales y cuándo (ahora, programar o borrador; y hasta cuándo se ve). Editar = mismo formulario (solo borrador o
// programado). Backend: POST /checador/comunicados (multipart: `datos` JSON + `fotos` + `pdf`), PUT /:id, GET /:id.
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { FileText, ImagePlus, Trash2, Youtube } from "lucide-react";
import axios from "@/lib/axios";
import { SelectorEmpresa } from "@/components/nomina/comun";
import {
  API, LIMITES, RUTA_PANEL, TIPOS_REDACTAR, datosParaEnviar, errorDe, formularioDe, formularioVacio, principal, rutaSeguimiento,
  tamanoLegible, textoPublicar, urlMiniatura, validarArchivos, validarFormulario, youtubeId,
} from "@/lib/comunicados/comunicados.mjs";
import { ACEPTA_FOTOS } from "@/lib/imagenes/aWeb.mjs";
import { TEXTO_PREPARANDO, usePrepararFoto } from "@/lib/imagenes/usePrepararFoto";
import SelectorAudiencia, { usePreviaAudiencia } from "./SelectorAudiencia";
import { BarraAccionesFormulario, CampoFormulario, CLASE_TEXTO_LARGO, EncabezadoFormulario, Nota, PaginaFormulario, SeccionFormulario } from "@/components/formulario";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { BOTON_TEXTO, VARIANTE_TEXTO } from "@/components/tabla/estandar/Acciones";
import { MULTIPART, get, opcionesSwr, useEmpresa, usePuedeEditar } from "./comun";
import { Canal, Interruptor, Radio } from "./piezasFormulario";

// (01/12/2026) Estándar de editar ADAMIA (docs/estandar-editar.md): PaginaFormulario + EncabezadoFormulario («← Comunicados /
// Nuevo»), secciones planas (SeccionFormulario, título 15 px), campos de 36 px y 13 px (CampoFormulario) y la barra de
// guardar pegada abajo (BarraAccionesFormulario: «Guardar borrador» secundario y «Publicar…» primario). Las mismas
// funciones, validaciones y llamadas de antes.
const BOTON_SECUNDARIO = `${BOTON_TEXTO} ${VARIANTE_TEXTO.secundario}`;
// (01/12/2026, homologación, parte 3) Una sola columna de secciones (antes dos columnas de página) y en cada sección la
// grilla de 3 (1 en celular) sin renglones a medias: Título (2) | Tipo ; Mensaje a lo ancho ; Fecha del evento | me gusta |
// comentarios. Video a lo ancho (2 + la miniatura cuando hay). Nivel: Normal | Confirmación (2). Canales en 2 × 2.
// Cuándo: Publicar | Fecha y hora | Quitar del muro (o Publicar | Quitar del muro en 2). Sin recuadros.
const GRILLA = "md:grid-cols-3";
const DOS = "md:col-span-2";
const ANCHO = "md:col-span-3";

export default function Redactar({ id = null }) {
  const router = useRouter();
  const empresa = useEmpresa();
  const editando = id != null;
  const existente = useSWR(editando ? `${API}/${encodeURIComponent(id)}${empresa.idEmpresa ? `?empresa=${empresa.idEmpresa}` : ""}` : null, get, opcionesSwr);
  const guardado = principal(existente.data);
  const [f, setF] = useState(formularioVacio);
  const [fotos, setFotos] = useState([]); // [{ clave, archivo, url }]
  const [pdf, setPdf] = useState(null);
  const [quitar, setQuitar] = useState([]); // ids de adjuntos guardados que se quitan
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(null);
  const [sucio, setSucio] = useState(false);
  const cargado = useRef(false);
  const entradaFotos = useRef(null);
  const entradaPdf = useRef(null);
  // (27/11/2026) Cada foto se convierte a WebP (2000 px, < 900 KB) al elegirla (lib/imagenes/aWeb.mjs).
  const { preparando, prepararVarias } = usePrepararFoto("publicacion");
  const [errorConversion, setErrorConversion] = useState(null);

  useEffect(() => {
    if (guardado && !cargado.current) { cargado.current = true; setF(formularioDe(guardado)); }
  }, [guardado]);
  // Las vistas previas de las fotos se liberan al quitarlas o al salir.
  const urls = useRef([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  useEffect(() => {
    if (!sucio) return undefined;
    const aviso = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [sucio]);

  const cambiar = (campo, valor) => { setF((x) => ({ ...x, [campo]: valor })); setErrores((e) => ({ ...e, [campo]: undefined })); setSucio(true); };
  const cambiarCanal = (canal, valor) => cambiar("canales", { ...f.canales, [canal]: valor });
  const { previa, cargando } = usePreviaAudiencia(f.audiencia, empresa.idEmpresa);
  const yt = youtubeId(f.youtube_url);
  const previasGuardadas = (guardado?.adjuntos ?? []).filter((a) => !quitar.includes(a.id));
  const fotosGuardadas = previasGuardadas.filter((a) => a.tipo === "foto" || a.tipo === "imagen");
  const pdfGuardado = previasGuardadas.find((a) => a.tipo === "pdf");
  const errArchivos = useMemo(() => validarArchivos({ fotos: fotos.map((x) => x.archivo), pdf, previas: fotosGuardadas.length }), [fotos, pdf, fotosGuardadas.length]);
  const puedeEditar = usePuedeEditar();
  const editable = puedeEditar && (!editando || ["borrador", "programado"].includes(guardado?.estado));

  const agregarFotos = async (lista) => {
    const elegidas = [...lista];
    if (entradaFotos.current) entradaFotos.current.value = "";
    if (!elegidas.length) return;
    setErrorConversion(null);
    const { listas, errores: fallas } = await prepararVarias(elegidas);
    const nuevas = listas.map(({ archivo }) => { const url = URL.createObjectURL(archivo); urls.current.push(url); return { clave: `${archivo.name}-${archivo.size}-${Math.random()}`, archivo, url }; });
    setFotos((x) => [...x, ...nuevas]);
    if (nuevas.length) setSucio(true);
    if (fallas.length) setErrorConversion(fallas.join(" "));
  };
  const quitarFoto = (clave) => {
    setErrorConversion(null);
    setFotos((x) => x.filter((y) => { if (y.clave === clave) URL.revokeObjectURL(y.url); return y.clave !== clave; }));
  };

  const enviar = async (accion) => {
    setMensaje(null);
    const e = validarFormulario(f, { accion });
    if (preparando) return;
    if (Object.keys(e).length || Object.keys(errArchivos).length) {
      setErrores(e);
      setMensaje({ tipo: "error", texto: Object.values(e)[0] ?? Object.values(errArchivos)[0] });
      return;
    }
    const datos = datosParaEnviar(f, { accion, empresa: empresa.idEmpresa });
    if (editando) { datos.quitar_adjuntos = quitar; if (guardado?.version) datos.version = guardado.version; }
    const cuerpo = new FormData();
    cuerpo.append("datos", JSON.stringify(datos));
    for (const x of fotos) cuerpo.append("fotos", x.archivo, x.archivo.name);
    if (pdf) cuerpo.append("pdf", pdf, pdf.name);
    setEnviando(accion);
    try {
      const r = editando ? await axios.put(`${API}/${encodeURIComponent(id)}`, cuerpo, MULTIPART) : await axios.post(API, cuerpo, MULTIPART);
      const c = principal(r.data);
      setSucio(false);
      router.push(c?.id != null && accion !== "borrador" ? rutaSeguimiento(c.id) : RUTA_PANEL);
    } catch (err) {
      const campos = err?.response?.data?.campos;
      if (campos && typeof campos === "object") setErrores(campos);
      setMensaje({ tipo: "error", texto: errorDe(err, "No se pudo guardar el comunicado.") });
    } finally { setEnviando(null); }
  };

  const titulo = editando ? "Editar comunicado" : "Comunicado nuevo";
  const bloqueado = Boolean(enviando) || preparando || !editable;
  const avisoBarra = sucio ? <span className="font-medium text-amber-700">Tienes cambios sin guardar</span> : null;

  return (
    <PaginaFormulario data-pantalla="redactar"
      encabezado={(
        <EncabezadoFormulario
          volver={{ href: RUTA_PANEL, texto: "Comunicados" }}
          migas={editando ? (f.titulo || "Comunicado") : "Nuevo"}
          titulo={titulo}
          subtitulo={editando ? (f.titulo || "Solo se pueden editar borradores y programados.") : "Escribe el mensaje, elige para quién es y cuándo se publica."}
          acciones={empresa.empresas.length > 1 ? <SelectorEmpresa {...empresa} /> : null}
        />
      )}
      barra={(
        <BarraAccionesFormulario
          etiqueta="Guardar o publicar"
          aviso={avisoBarra}
          cancelar={{ clave: "borrador", texto: enviando === "borrador" ? "Guardando…" : "Guardar borrador", onClick: () => enviar("borrador"), deshabilitado: bloqueado }}
          principal={{ clave: "publicar", texto: enviando === "publicar" ? "Publicando…" : textoPublicar(f, previa?.total), onClick: () => enviar("publicar"), cargando: enviando === "publicar", deshabilitado: bloqueado }}
        />
      )}>
      {existente.error ? <AvisoFicha tono="error">{errorDe(existente.error, "No se pudo cargar el comunicado.")}</AvisoFicha> : null}
      {editando && guardado && !editable ? <AvisoFicha>Este comunicado ya se publicó: solo se pueden editar borradores y programados.</AvisoFicha> : null}
      {!puedeEditar ? <AvisoFicha>Tu acceso a Comunicados es de solo consulta: no puedes publicar.</AvisoFicha> : null}
      {mensaje ? <Nota tono={mensaje.tipo === "ok" ? "info" : "error"} role={mensaje.tipo === "ok" ? "status" : "alert"}>{mensaje.texto}</Nota> : null}

      <SeccionFormulario titulo="Contenido" columnas={1} className={GRILLA}>
        <CampoFormulario id="c-titulo" etiqueta="Título" error={errores.titulo} className={DOS}>
          {(p) => <input {...p} value={f.titulo} maxLength={LIMITES.titulo} onChange={(e) => cambiar("titulo", e.target.value)} />}
        </CampoFormulario>
        <CampoFormulario id="c-tipo" etiqueta="Tipo">
          {(p) => (
            <select {...p} value={f.tipo} onChange={(e) => cambiar("tipo", e.target.value)}>
              {TIPOS_REDACTAR.map((t) => <option key={t.clave} value={t.clave}>{t.texto}</option>)}
            </select>
          )}
        </CampoFormulario>
        <CampoFormulario id="c-cuerpo" etiqueta="Mensaje" error={errores.cuerpo} ayuda={`${f.cuerpo.length} de ${LIMITES.cuerpo} caracteres · se publica como texto`} className={ANCHO}>
          {(p) => <textarea {...p} className={`${p.className} ${CLASE_TEXTO_LARGO}`} rows={7} value={f.cuerpo} maxLength={LIMITES.cuerpo} onChange={(e) => cambiar("cuerpo", e.target.value)} />}
        </CampoFormulario>
        <CampoFormulario id="c-fecha-evento" etiqueta="Fecha del evento (opcional)" error={errores.fecha_evento}>
          {(p) => <input type="date" {...p} value={f.fecha_evento} onChange={(e) => cambiar("fecha_evento", e.target.value)} />}
        </CampoFormulario>
        <div className="md:self-end"><Interruptor id="c-reacciones" checked={f.permite_reacciones} onChange={(v) => cambiar("permite_reacciones", v)} etiqueta="Permitir me gusta" /></div>
        <div className="md:self-end"><Interruptor id="c-comentarios" checked={f.permite_comentarios} onChange={(v) => cambiar("permite_comentarios", v)} etiqueta="Permitir comentarios" /></div>
      </SeccionFormulario>

      <SeccionFormulario titulo="Fotos, documento y video" columnas={1} className={GRILLA}>
        <div className={`${ANCHO} flex flex-wrap gap-2`}>
          <input ref={entradaFotos} id="c-fotos" type="file" accept={ACEPTA_FOTOS} multiple className="sr-only" disabled={preparando} onChange={(e) => agregarFotos(e.target.files ?? [])} data-entrada-fotos />
          <label htmlFor="c-fotos" className={`${BOTON_SECUNDARIO} cursor-pointer ${preparando ? "pointer-events-none opacity-60" : ""}`}><ImagePlus aria-hidden="true" />{preparando ? TEXTO_PREPARANDO : `Fotos (hasta ${LIMITES.fotos})`}</label>
          <input ref={entradaPdf} id="c-pdf" type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => { setPdf(e.target.files?.[0] ?? null); setSucio(true); e.target.value = ""; }} data-entrada-pdf />
          <label htmlFor="c-pdf" className={`${BOTON_SECUNDARIO} cursor-pointer`}><FileText aria-hidden="true" />{pdf || pdfGuardado ? "Cambiar PDF" : "PDF"}</label>
        </div>
        {preparando ? <p role="status" className={`${ANCHO} m-0 text-[13px] text-slate-700`} data-preparando-foto>{TEXTO_PREPARANDO}</p> : null}
        {errArchivos.fotos || errorConversion ? <p role="alert" className={`${ANCHO} m-0 text-[13px] text-red-600`}>{errArchivos.fotos ?? errorConversion}</p> : null}
        {errArchivos.pdf ? <p role="alert" className={`${ANCHO} m-0 text-[13px] text-red-600`}>{errArchivos.pdf}</p> : null}
        {fotos.length || fotosGuardadas.length ? (
          <ul className={`${ANCHO} m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-6`} aria-label="Fotos">
            {fotosGuardadas.map((a, i) => (
              <li key={`g${a.id ?? i}`} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de S3 */}
                <img src={a.url} alt={a.nombre || `Foto ${i + 1}`} className="size-full object-cover" />
                <button type="button" aria-label={`Quitar ${a.nombre || `foto ${i + 1}`}`} onClick={() => { setQuitar((q) => [...q, a.id]); setSucio(true); }} data-tamano="icon" className="absolute right-1 top-1 grid size-8 place-items-center rounded-full bg-white/90 text-red-600 shadow"><Trash2 className="size-4" aria-hidden="true" /></button>
              </li>
            ))}
            {fotos.map((x, i) => (
              <li key={x.clave} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100" data-foto-nueva>
                {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:) */}
                <img src={x.url} alt={`Foto ${fotosGuardadas.length + i + 1}`} className="size-full object-cover" />
                <button type="button" aria-label={`Quitar foto ${fotosGuardadas.length + i + 1}`} onClick={() => quitarFoto(x.clave)} data-tamano="icon" className="absolute right-1 top-1 grid size-8 place-items-center rounded-full bg-white/90 text-red-600 shadow"><Trash2 className="size-4" aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        ) : null}
        {pdf || pdfGuardado ? (
          <div className={`${ANCHO} flex items-center gap-3`} data-pdf-elegido>
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-red-50 text-[12px] font-bold text-red-700" data-chico>PDF</span>
            <span className="min-w-0"><span className="block truncate text-[13px] font-semibold text-slate-900">{pdf ? pdf.name : pdfGuardado.nombre}</span>{pdf ? <span className="block text-[12.5px] text-slate-700" data-chico>{tamanoLegible(pdf.size)}</span> : null}</span>
            <button type="button" aria-label="Quitar PDF" data-tamano="icon" onClick={() => { if (pdf) setPdf(null); else setQuitar((q) => [...q, pdfGuardado.id]); setSucio(true); }} className="grid size-8 shrink-0 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /></button>
          </div>
        ) : null}
        <CampoFormulario id="c-youtube" etiqueta="Video de YouTube (opcional)" error={errores.youtube_url} ayuda="Pega el enlace; se ve dentro de la app sin descargar nada." className={yt ? DOS : ANCHO}>
          {(p) => <input {...p} type="url" inputMode="url" placeholder="https://www.youtube.com/watch?v=…" value={f.youtube_url} onChange={(e) => cambiar("youtube_url", e.target.value)} />}
        </CampoFormulario>
        {yt ? (
          <div className="flex items-center gap-3" data-youtube-previa={yt}>
            {/* eslint-disable-next-line @next/next/no-img-element -- miniatura pública de YouTube */}
            <img src={urlMiniatura(yt)} alt="" className="h-16 w-28 shrink-0 rounded-lg object-cover" />
            <span className="flex min-w-0 items-center gap-2 text-[13px] text-slate-900"><Youtube className="size-5 shrink-0 text-red-600" aria-hidden="true" />Video listo para verse en el muro</span>
          </div>
        ) : null}
      </SeccionFormulario>

      <SeccionFormulario titulo="Nivel de importancia" columnas={1} className={GRILLA}>
        <div className={`${ANCHO} grid gap-x-5 gap-y-1 md:grid-cols-3`} role="radiogroup" aria-label="Nivel de importancia">
          <Radio name="nivel" value="normal" actual={f.nivel} alCambiar={(v) => cambiar("nivel", v)} titulo="Normal" descripcion="Se muestra y se cuenta quién lo vio." />
          <div className={DOS}><Radio name="nivel" value="confirmacion" actual={f.nivel} alCambiar={(v) => cambiar("nivel", v)} titulo="Requiere confirmación de leído" descripcion="Cada persona toca «Confirmar de leído». Ves quién falta y puedes recordarle." /></div>
        </div>
        {f.nivel === "confirmacion" ? (
          <>
            <label htmlFor="c-recordar" className={`${f.recordatorio_auto ? DOS : ANCHO} flex min-h-9 cursor-pointer items-start gap-3 md:self-end`}>
              <input id="c-recordar" type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[#2563eb]" checked={f.recordatorio_auto} onChange={(e) => cambiar("recordatorio_auto", e.target.checked)} />
              <span className="text-[13px] font-semibold text-slate-900">Recordar automáticamente cada 24 h a quien no ha confirmado</span>
            </label>
            {f.recordatorio_auto ? (
              <CampoFormulario id="c-recordatorios" etiqueta="Máximo de recordatorios">
                {(p) => (
                  <select {...p} value={f.recordatorios_max} onChange={(e) => cambiar("recordatorios_max", Number(e.target.value))}>
                    {Array.from({ length: LIMITES.recordatorios }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n === 1 ? "1 vez" : `${n} veces`}</option>)}
                  </select>
                )}
              </CampoFormulario>
            ) : null}
          </>
        ) : null}
      </SeccionFormulario>

      <SeccionFormulario titulo="Para quién" columnas={1}>
        <SelectorAudiencia audiencia={f.audiencia} alCambiar={(a) => cambiar("audiencia", a)} empresa={empresa.idEmpresa} previa={previa} cargando={cargando} error={errores.audiencia} />
      </SeccionFormulario>

      <SeccionFormulario titulo="Por dónde llega" columnas={1} className="md:grid-cols-2">
        <Canal id="c-canal-app" etiqueta="App del empleado · Muro" detalle="Siempre" checked fijo />
        <Canal id="c-canal-push" etiqueta="Notificación push" checked={f.canales.push} onChange={(v) => cambiarCanal("push", v)} disabled={previa?.push_habilitado === false}
          detalle={previa?.push_habilitado === false ? "No configurado" : previa ? `${Number(previa.con_app) || 0} personas` : null} />
        <Canal id="c-canal-correo" etiqueta="Correo electrónico" checked={f.canales.correo} onChange={(v) => cambiarCanal("correo", v)} detalle={previa ? `${Number(previa.con_correo) || 0} personas` : null} />
        <Canal id="c-canal-popup" etiqueta="Aviso emergente" checked={f.canales.popup} onChange={(v) => cambiarCanal("popup", v)} detalle="Al entrar a Mi espacio o al panel" />
        {Number(previa?.sin_canal) > 0 ? <p className="col-span-full m-0 text-[13px] text-slate-700">{Number(previa.sin_canal) === 1 ? "1 persona sin app ni correo aparece" : `Las ${previa.sin_canal} personas sin app ni correo aparecen`} como «sin canal» para avisarles en persona.</p> : null}
      </SeccionFormulario>

      <SeccionFormulario titulo="Cuándo se publica" columnas={1} className={GRILLA}>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-slate-900" aria-hidden="true">Publicar</span>
          <div className="flex min-h-9 flex-wrap items-center gap-x-6" role="radiogroup" aria-label="Cuándo se publica">
            <Radio name="publicar" value="ahora" actual={f.publicar} alCambiar={(v) => cambiar("publicar", v)} titulo="Ahora" />
            <Radio name="publicar" value="programar" actual={f.publicar} alCambiar={(v) => cambiar("publicar", v)} titulo="Programar" />
          </div>
        </div>
        {f.publicar === "programar" ? (
          <CampoFormulario id="c-publicar-en" etiqueta="Fecha y hora" error={errores.publicar_en}>
            {(p) => <input type="datetime-local" {...p} value={f.publicar_en} onChange={(e) => cambiar("publicar_en", e.target.value)} />}
          </CampoFormulario>
        ) : null}
        <div className={`${f.publicar === "programar" ? "" : DOS} flex min-w-0 flex-col gap-1`}>
          <CampoFormulario id="c-expira" etiqueta="Quitar del muro después del (opcional)" error={errores.expira_en} ayuda="Deja de verse en el muro; el historial y las confirmaciones se conservan.">
            {(p) => <input type="date" {...p} value={f.expira_en} onChange={(e) => cambiar("expira_en", e.target.value)} />}
          </CampoFormulario>
          {f.expira_en ? <div><button type="button" className="inline-flex h-9 items-center rounded-lg px-2 text-[13px] font-semibold text-[#2563eb] hover:underline" onClick={() => cambiar("expira_en", "")}>No quitarlo</button></div> : null}
        </div>
      </SeccionFormulario>
    </PaginaFormulario>
  );
}
