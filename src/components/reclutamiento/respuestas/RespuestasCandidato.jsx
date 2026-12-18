"use client";

// «Respuestas» del candidato (OT-004 · F2c, 18/12/2026): una sola lista en el orden del cuestionario con lo que contestó en
// la página, por WhatsApp (asistente o formulario por enlace) o lo que anotó RH; origen, fecha y versión de la pregunta;
// pendientes con dónde se preguntan; «Corregir respuesta» (con motivo e historial), «Anotar respuesta» y calificar con la
// escala de la pregunta. RH tiene la última palabra. Sin la migración (o si falla) muestra `respaldo` (la vista de antes).
import { useState } from "react";
import useSWR, { mutate as revalidar } from "swr";
import { History, Loader2, PencilLine, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CLASE_ENTRADA, Campo, DIALOGO_PANTALLA_COMPLETA } from "@/components/whatsapp/controles";
import { SeccionFicha } from "@/components/ficha/estandar/Ficha";
import * as api from "@/lib/reclutamiento/api";
import { mensajeError } from "@/lib/reclutamiento/adaptador.mjs";
import { formatDateTime } from "@/lib/reclutamiento/model";
import {
  agrupar, aValor, entradaInicial, errorEntrada, pendienteEn, pideMotivo, textoCorreccion, textoOrigen, textoValor,
} from "@/lib/reclutamiento/respuestasCuestionario.mjs";
import { EscalaVista } from "../cuestionario/Escala";

const SEVERIDAD = { descarta: ["Descarta", "bg-red-50 text-red-800 ring-red-200"], alerta: ["Alerta", "bg-amber-50 text-amber-900 ring-amber-200"] };
const SI_NO = ["Sí", "No"];

function Entrada({ pregunta: p, valor, onCambiar }) {
  const opciones = p.tipo === "si_no" ? SI_NO : p.opciones ?? [];
  if (p.tipo === "varias") {
    return (
      <fieldset className="grid gap-1">
        <legend className="mb-1 text-sm font-semibold text-gray-800">Respuesta</legend>
        {opciones.map((o) => (
          <label key={o} className="flex min-h-11 items-center gap-2 text-sm text-gray-800 md:min-h-8">
            <input type="checkbox" className="size-4" checked={valor.includes(o)}
              onChange={(e) => onCambiar(e.target.checked ? [...valor, o] : valor.filter((x) => x !== o))} />
            {o}
          </label>
        ))}
      </fieldset>
    );
  }
  const comun = { id: "rc-valor", className: `${CLASE_ENTRADA} h-11 md:h-9`, value: valor, onChange: (e) => onCambiar(e.target.value) };
  return (
    <Campo id="rc-valor" etiqueta="Respuesta">
      {p.tipo === "si_no" || p.tipo === "opciones" ? (
        <select {...comun}>
          <option value="">Elige una opción</option>
          {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : p.tipo === "texto_largo" ? (
        <textarea {...comun} rows={4} maxLength={500} className={`${CLASE_ENTRADA} py-2`} style={{ font: "inherit" }} />
      ) : (
        <input {...comun} type={p.tipo === "numero" ? "text" : p.tipo === "fecha" ? "date" : "text"} inputMode={p.tipo === "numero" ? "decimal" : undefined} maxLength={500} />
      )}
    </Campo>
  );
}

// editar: { pregunta, respuesta (o null = anotar) }.
function DialogoRespuesta({ editar, onCerrar, onGuardar }) {
  const [valor, setValor] = useState(() => entradaInicial(editar.pregunta, editar.respuesta));
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const { pregunta: p, respuesta: r } = editar;
  const conMotivo = pideMotivo(r);
  const guardar = async () => {
    const e = errorEntrada(p, valor) || (conMotivo && motivo.trim().length < 3 ? "Escribe el motivo de la corrección." : "");
    if (e) { setError(e); return; }
    setGuardando(true);
    const fallo = await onGuardar({ ...(r ? { id_respuesta: r.id } : {}), valor: aValor(p, valor), ...(conMotivo ? { motivo: motivo.trim() } : {}) });
    setGuardando(false);
    if (fallo) setError(fallo);
    else onCerrar();
  };
  return (
    <Dialog open onOpenChange={(v) => !v && !guardando && onCerrar()}>
      <DialogContent className={`${DIALOGO_PANTALLA_COMPLETA} sm:max-w-lg`} data-dialogo-respuesta="">
        <DialogHeader className="border-b border-gray-200 px-4 py-3 pr-14 text-left">
          <DialogTitle>{r && r.valor != null ? "Corregir respuesta" : "Anotar respuesta"}</DialogTitle>
          <DialogDescription>{p.texto}</DialogDescription>
        </DialogHeader>
        <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-4 py-4">
          {r && r.valor != null ? (
            <p className="m-0 rounded-lg bg-gray-50 p-2.5 text-[13px] text-gray-700">
              Ahora dice <b>«{textoValor(r.valor, p.tipo)}»</b> ({textoOrigen(r.origen).toLowerCase()}). Lo anterior se guarda en el historial.
            </p>
          ) : null}
          <Entrada pregunta={p} valor={valor} onCambiar={(v) => { setValor(v); setError(""); }} />
          {conMotivo ? (
            <Campo id="rc-motivo" etiqueta="Motivo de la corrección" ayuda="Ej. Lo confirmó por llamada.">
              <textarea id="rc-motivo" rows={2} maxLength={300} className={`${CLASE_ENTRADA} py-2`} style={{ font: "inherit" }} value={motivo}
                onChange={(e) => { setMotivo(e.target.value); setError(""); }} />
            </Campo>
          ) : null}
          {error ? <p role="alert" className="m-0 rounded-lg bg-red-50 p-2.5 text-[13px] font-medium text-red-700">{error}</p> : null}
        </div>
        <div className="flex justify-end gap-2 border-t border-gray-200 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button type="button" variant="outline" className="h-11 rounded-lg md:h-9" disabled={guardando} onClick={onCerrar}>Cancelar</Button>
          <Button type="button" className="h-11 rounded-lg md:h-9" disabled={guardando} onClick={guardar} data-guardar-respuesta="">
            {guardando ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null} Guardar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Historial({ historial, tipo }) {
  if (!historial.length) return null;
  const texto = (h) => (h.campo === "calificacion"
    ? `Calificación: ${h.anterior ?? "sin calificar"} → ${h.nuevo ?? "sin calificar"}`
    : `${h.anterior == null ? "Anotó" : `«${textoValor(h.anterior, tipo)}» →`} «${textoValor(h.nuevo, tipo)}»`);
  return (
    <details className="text-[12.5px] text-gray-600">
      <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1 font-medium text-gray-700 md:min-h-8">
        <History className="size-3.5" aria-hidden="true" /> Historial ({historial.length})
      </summary>
      <ul className="m-0 grid gap-1 pl-5">
        {historial.map((h, i) => (
          <li key={i}>{texto(h)} · {h.autor || "RH"}{h.en ? ` · ${formatDateTime(h.en)}` : ""}{h.motivo ? ` · «${h.motivo}»` : ""}</li>
        ))}
      </ul>
    </details>
  );
}

function Respuesta({ pregunta: p, r, onCorregir }) {
  const sev = SEVERIDAD[r.severidad];
  const otraVersion = r.texto_pregunta && r.texto_pregunta !== p.texto;
  return (
    <div className="grid gap-1.5 rounded-lg border border-gray-200 bg-white p-2.5" data-respuesta={r.id}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid min-w-0 flex-1 basis-48 gap-0.5">
          <span className="whitespace-pre-wrap break-words text-[14px] font-semibold text-gray-900">
            {r.archivo_nombre ? `Documento: ${r.archivo_nombre}` : textoValor(r.valor, p.tipo)}
          </span>
          <span className="text-[12px] text-gray-500">
            {textoOrigen(r.origen)}{r.respondida_en ? ` · ${formatDateTime(r.respondida_en)}` : ""} · versión {r.version}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {sev ? <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ring-1 ring-inset ${sev[1]}`}>{sev[0]}</span> : null}
          {p.tipo !== "archivo" && !r.archivo_nombre ? (
            <Button type="button" variant="ghost" className="h-11 rounded-lg text-[13px] text-blue-700 md:h-8" onClick={onCorregir}
              aria-label={`${r.valor == null ? "Anotar" : "Corregir"} respuesta a «${p.texto}»`}>
              <PencilLine className="size-4" aria-hidden="true" /> {r.valor == null ? "Anotar" : "Corregir"}
            </Button>
          ) : null}
        </div>
      </div>
      {otraVersion ? <span className="text-[12px] text-gray-500">Se preguntó: «{r.texto_pregunta}»</span> : null}
      {r.corregida ? <span className="text-[12.5px] font-medium text-amber-800" data-corregida="">{textoCorreccion(r)}</span> : null}
      <Historial historial={r.historial} tipo={p.tipo} />
    </div>
  );
}

function Calificar({ pregunta: p, r, onCalificar }) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const elegir = async (n) => {
    setOcupado(true);
    setError((await onCalificar({ ...(r ? { id_respuesta: r.id } : {}), calificacion: n })) || "");
    setOcupado(false);
  };
  return (
    <div className="grid gap-1.5 rounded-lg bg-violet-50/60 p-2.5" data-calificar="">
      <span className="text-[12.5px] font-semibold text-violet-900">Calificación de RH</span>
      {p.que_buscar ? <span className="text-[12.5px] text-gray-600">Qué buscar: {p.que_buscar}</span> : null}
      <EscalaVista escala={p.escala} valor={r?.calificacion ?? 0} onElegir={ocupado ? undefined : (n) => elegir(n === r?.calificacion ? null : n)}
        etiqueta={`Calificar «${p.texto}»`} />
      {r?.calificacion_sugerida ? (
        <span className="text-[12.5px] text-gray-600">El asistente sugiere: {p.escala.etiquetas[r.calificacion_sugerida - 1]}. RH decide.</span>
      ) : null}
      {r?.calificada ? <span className="text-[12px] text-gray-500">Calificó {r.calificada.por || "RH"}{r.calificada.en ? ` · ${formatDateTime(r.calificada.en)}` : ""}</span> : null}
      {error ? <p role="alert" className="m-0 text-[12.5px] font-medium text-red-700">{error}</p> : null}
    </div>
  );
}

export default function RespuestasCandidato({ idPostulacion, respaldo = null }) {
  const ruta = api.rutaRespuestas(idPostulacion);
  const { data, error, isLoading, mutate } = useSWR(ruta, api.obtener, { revalidateOnFocus: false });
  const [editar, setEditar] = useState(null);

  if (error) return respaldo;
  if (isLoading || !data) {
    return <p className="m-0 flex items-center gap-2 text-[13px] text-slate-500" role="status"><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Cargando respuestas…</p>;
  }
  const guardar = async (idPregunta, cuerpo) => {
    try {
      await mutate(await api.guardarRespuesta(idPostulacion, idPregunta, cuerpo), { revalidate: false });
      // La corrección de un filtro del asistente puede cambiar su calificación en el expediente.
      revalidar(api.rutaPostulacion(idPostulacion));
      return "";
    } catch (e) {
      return mensajeError(e, "No se guardó. Intenta de nuevo.");
    }
  };
  const grupos = agrupar(data.preguntas, data.respuestas);
  return (
    <SeccionFicha primera titulo="Respuestas" subtitulo="En el orden del cuestionario. Cada respuesta dice de dónde vino y con qué versión de la pregunta se contestó.">
      {grupos.length ? (
        <ol className="m-0 grid list-none gap-3 p-0" data-respuestas-cuestionario="">
          {grupos.map(({ pregunta: p, respuestas }, i) => {
            const ultima = respuestas.at(-1) ?? null;
            return (
              <li key={p.id} className="grid gap-2 rounded-xl border border-gray-200 bg-gray-50/60 p-3" data-respuesta-pregunta={p.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <b className="min-w-0 flex-1 basis-56 text-[14px] font-semibold text-gray-900">{i + 1}. {p.texto}</b>
                  <span className="text-[12px] text-gray-500">{p.uso === "filtro" ? "Filtro" : p.uso === "criterio" ? "Se califica" : "Dato"}</span>
                </div>
                {respuestas.map((r) => <Respuesta key={r.id} pregunta={p} r={r} onCorregir={() => setEditar({ pregunta: p, respuesta: r })} />)}
                {!respuestas.length ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12.5px] text-gray-500" data-pendiente="">{pendienteEn(p)}</span>
                    {p.tipo !== "archivo" ? (
                      <Button type="button" variant="outline" className="h-11 rounded-lg bg-white text-[13px] md:h-8" onClick={() => setEditar({ pregunta: p, respuesta: null })}
                        aria-label={`Anotar respuesta a «${p.texto}»`}>
                        <Plus className="size-4" aria-hidden="true" /> Anotar respuesta
                      </Button>
                    ) : null}
                  </div>
                ) : null}
                {p.uso === "criterio" && p.escala ? <Calificar pregunta={p} r={ultima} onCalificar={(c) => guardar(p.id, c)} /> : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="m-0 text-[13px] text-gray-500">Esta vacante no tiene preguntas propias en su cuestionario.</p>
      )}
      {editar ? (
        <DialogoRespuesta key={`${editar.pregunta.id}-${editar.respuesta?.id ?? "n"}`} editar={editar} onCerrar={() => setEditar(null)}
          onGuardar={(c) => guardar(editar.pregunta.id, c)} />
      ) : null}
    </SeccionFicha>
  );
}
