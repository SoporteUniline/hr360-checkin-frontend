"use client";

// Diálogo «Agregar / Editar pregunta» del Cuestionario (OT-004 · F2b, mockup aprobado): texto, tipo, opciones, dónde se
// pregunta (página, WhatsApp, entrevista), cómo la dice el asistente, uso (dato, filtro con regla, se califica con escala)
// y «Quitar» (se desactiva; lo respondido se conserva). La regla usa las mismas piezas del editor del agente.
import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CLASE_ENTRADA, Campo, DIALOGO_PANTALLA_COMPLETA } from "@/components/whatsapp/controles";
import { ChipsEfecto, RangoEfecto } from "@/components/whatsapp/EditorEntrevista";
import {
  CANALES, TIPOS, USOS, cambiarTipo, cambiarUso, errorPregunta, puedeFiltrar, reglaAFormulario, reglaDesdeFormulario, tieneOpciones,
} from "@/lib/reclutamiento/cuestionario.mjs";
import { EditorEscala } from "./Escala";

const TARJETA = "flex min-h-11 cursor-pointer items-start gap-2 rounded-lg border border-gray-300 bg-white p-2.5 text-[13px] text-gray-700 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50";

// pregunta: la que se edita (o una nueva). onGuardar(pregunta, { escalaNueva }) → Promise<string error | "">.
export default function EditorPregunta({ abierto, pregunta, onCerrar, onGuardar, onQuitar, escalas = [], puedeGuardarEscala = false }) {
  const [p, setP] = useState(pregunta);
  const [rangos, setRangos] = useState(null);
  const [guardarEscala, setGuardarEscala] = useState({ activo: false, nombre: "" });
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [quitar, setQuitar] = useState(false);

  useEffect(() => {
    if (!abierto || !pregunta) return;
    setP(pregunta);
    const f = reglaAFormulario(pregunta);
    setRangos({ descarta: f.descarta, alerta: f.alerta });
    setGuardarEscala({ activo: false, nombre: "" });
    setError("");
    setQuitar(false);
  }, [abierto, pregunta]);

  if (!p || !rangos) return null;
  const cambiar = (v) => { setP((x) => ({ ...x, ...v })); setError(""); };
  const formRegla = { ...reglaAFormulario(p), descarta: rangos.descarta, alerta: rangos.alerta };
  const reglaChips = (opciones) => cambiar({ regla: reglaDesdeFormulario({ ...formRegla, opciones }).regla });
  const errorRegla = p.uso === "filtro" ? reglaDesdeFormulario(formRegla).error : "";

  const guardar = async () => {
    const final = p.uso === "filtro" ? { ...p, regla: reglaDesdeFormulario(formRegla).regla } : p;
    const msg = errorPregunta(final) || errorRegla || (guardarEscala.activo && !guardarEscala.nombre.trim() ? "Ponle nombre a la escala para guardarla." : "");
    if (msg) { setError(msg); return; }
    setGuardando(true);
    const r = await onGuardar(final, guardarEscala.activo ? { nombre: guardarEscala.nombre.trim() } : null);
    setGuardando(false);
    if (r) setError(r);
  };
  const usada = p.id && p.version;

  return (
    <Dialog open={abierto} onOpenChange={(v) => !v && !guardando && onCerrar()}>
      <DialogContent className={`${DIALOGO_PANTALLA_COMPLETA} sm:max-w-2xl`} data-editor-pregunta="">
        <DialogHeader className="border-b border-gray-200 px-4 py-3 pr-14 text-left">
          <DialogTitle>{onQuitar ? "Editar pregunta" : "Agregar pregunta"}</DialogTitle>
          <DialogDescription>Una sola pregunta para la página, el asistente de WhatsApp y la entrevista.</DialogDescription>
        </DialogHeader>
        <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto px-4 py-4">
          {usada ? (
            <p className="m-0 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[13px] text-amber-900">
              Va en la <b>versión {p.version}</b>. Si cambias el texto, el tipo, las opciones, la regla o la escala se crea la
              <b> versión {p.version + 1}</b>; lo que ya respondieron se queda con la versión {p.version} tal como se preguntó.
            </p>
          ) : null}
          <Campo id="cq-texto" etiqueta="Pregunta">
            <input id="cq-texto" className={`${CLASE_ENTRADA} h-11 md:h-9`} value={p.texto} maxLength={255} onChange={(e) => cambiar({ texto: e.target.value })} />
          </Campo>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo id="cq-tipo" etiqueta="Tipo de respuesta">
              <select id="cq-tipo" className={`${CLASE_ENTRADA} h-11 md:h-9`} value={p.tipo} onChange={(e) => setP((x) => cambiarTipo(x, e.target.value))}>
                {TIPOS.map((t) => <option key={t.valor} value={t.valor}>{t.texto}</option>)}
              </select>
            </Campo>
            <label className="flex min-h-11 items-center gap-2 self-end text-sm text-gray-800">
              <input type="checkbox" className="size-4" checked={p.obligatoria} disabled={p.uso === "filtro"} onChange={(e) => cambiar({ obligatoria: e.target.checked })} />
              Obligatoria{p.uso === "filtro" ? " (los filtros siempre)" : ""}
            </label>
          </div>
          {tieneOpciones(p.tipo) ? (
            <fieldset className="grid gap-2">
              <legend className="mb-1 text-sm font-semibold text-gray-800">Opciones</legend>
              {(p.opciones ?? []).map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input className={`${CLASE_ENTRADA} h-11 md:h-9`} value={o} maxLength={120} aria-label={`Opción ${i + 1}`}
                    onChange={(e) => cambiar({ opciones: p.opciones.map((x, k) => (k === i ? e.target.value : x)) })} />
                  <button type="button" aria-label={`Quitar opción ${i + 1}`} disabled={p.opciones.length <= 2}
                    className="grid size-11 shrink-0 place-items-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-40 md:size-9"
                    onClick={() => cambiar({ opciones: p.opciones.filter((_, k) => k !== i), regla: null })}>
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
              <Button type="button" variant="outline" className="h-11 w-fit rounded-lg text-[13px] md:h-9" onClick={() => cambiar({ opciones: [...(p.opciones ?? []), ""] })}>
                <Plus className="size-4" aria-hidden="true" /> Agregar opción
              </Button>
            </fieldset>
          ) : null}
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-semibold text-gray-800">Se pregunta en</legend>
            <p className="m-0 -mt-1 text-[12.5px] text-gray-500">Marca uno o varios. Se pregunta donde llegue primero el candidato.</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {CANALES.map((c) => {
                const bloqueado = (c.valor === "en_pagina" && p.tipo === "archivo") || (c.valor === "en_whatsapp" && p.tipo === "varias");
                return (
                  <label key={c.valor} className={TARJETA}>
                    <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={Boolean(p[c.valor])} disabled={bloqueado}
                      onChange={(e) => cambiar({ [c.valor]: e.target.checked })} />
                    <span className="grid"><b className="font-semibold text-gray-900">{c.texto}</b>{c.detalle}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          {p.en_whatsapp ? (
            <Campo id="cq-wa" etiqueta="Cómo la dice el asistente de WhatsApp" ayuda="Opcional. Si lo dejas vacío usa el texto de arriba.">
              <input id="cq-wa" className={`${CLASE_ENTRADA} h-11 md:h-9`} value={p.texto_whatsapp ?? ""} maxLength={300}
                placeholder="Ej. ¿Cuentas con licencia vigente? Responde Sí o No" onChange={(e) => cambiar({ texto_whatsapp: e.target.value })} />
            </Campo>
          ) : null}
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-semibold text-gray-800">Uso</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {USOS.map((u) => (
                <label key={u.valor} className={TARJETA}>
                  <input type="radio" name="cq-uso" className="mt-0.5 size-4 shrink-0" checked={p.uso === u.valor}
                    disabled={u.valor === "filtro" && !puedeFiltrar(p.tipo)} onChange={() => setP((x) => cambiarUso(x, u.valor))} />
                  <span className="grid"><b className="font-semibold text-gray-900">{u.texto}</b>{u.detalle}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {p.uso === "filtro" ? (
            <div className="grid gap-3 rounded-xl border border-gray-200 p-3" data-regla-filtro="">
              {p.tipo === "numero" ? (
                <>
                  <RangoEfecto titulo="Descarta si queda fuera de" ayuda="Deja vacío lo que no aplique." rango={rangos.descarta}
                    onCambiar={(r) => setRangos((x) => ({ ...x, descarta: r }))} />
                  <RangoEfecto titulo="Alerta si queda fuera de" ayuda="Solo avisa a RH; no descarta." rango={rangos.alerta}
                    onCambiar={(r) => setRangos((x) => ({ ...x, alerta: r }))} />
                </>
              ) : (
                <>
                  <ChipsEfecto titulo="Respuestas que descartan" efecto="descarta" tono="rojo" pregunta={formRegla} onCambiar={reglaChips} />
                  <ChipsEfecto titulo="Respuestas que generan alerta" efecto="alerta" tono="ambar" pregunta={formRegla} onCambiar={reglaChips} />
                </>
              )}
              {errorRegla ? <p className="m-0 text-[12.5px] font-medium text-red-700">{errorRegla}</p> : null}
              {!p.en_whatsapp ? <p className="m-0 text-[12.5px] text-gray-500">Hoy la regla la aplica el asistente de WhatsApp.</p> : null}
            </div>
          ) : null}
          {p.uso === "criterio" ? (
            <>
              <Campo id="cq-buscar" etiqueta="Qué buscar" ayuda="Guía para quien califica; el candidato no la ve.">
                <textarea id="cq-buscar" rows={3} className={`${CLASE_ENTRADA} py-2`} style={{ font: "inherit" }} maxLength={500} value={p.que_buscar ?? ""}
                  onChange={(e) => cambiar({ que_buscar: e.target.value })} />
              </Campo>
              <EditorEscala escala={p.escala} onCambiar={(escala) => cambiar({ escala })} guardadas={escalas}
                guardar={guardarEscala} onGuardar={puedeGuardarEscala ? setGuardarEscala : null} />
              {p.en_whatsapp ? (
                <label className="flex min-h-11 items-center gap-2 text-[13px] text-gray-800">
                  <input type="checkbox" className="size-4" checked={p.agente_sugiere} onChange={(e) => cambiar({ agente_sugiere: e.target.checked })} />
                  <span>El asistente sugiere una calificación; <b>RH decide</b>.</span>
                </label>
              ) : null}
            </>
          ) : null}
          {error ? <p role="alert" className="m-0 rounded-lg bg-red-50 p-2.5 text-[13px] font-medium text-red-700">{error}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {onQuitar ? (
            quitar ? (
              <span className="flex flex-wrap items-center gap-2 text-[13px] text-gray-700">
                ¿Quitarla? Se deja de preguntar; lo respondido se conserva.
                <Button type="button" variant="destructive" className="h-11 rounded-lg md:h-9" disabled={guardando}
                  onClick={async () => { setGuardando(true); const r = await onQuitar(); setGuardando(false); if (r) setError(r); }}>Sí, quitar</Button>
                <Button type="button" variant="ghost" className="h-11 rounded-lg md:h-9" onClick={() => setQuitar(false)}>No</Button>
              </span>
            ) : (
              <Button type="button" variant="ghost" className="h-11 rounded-lg text-red-700 md:h-9" onClick={() => setQuitar(true)}>
                <Trash2 className="size-4" aria-hidden="true" /> Quitar pregunta
              </Button>
            )
          ) : null}
          <span className="flex-1" />
          <Button type="button" variant="outline" className="h-11 rounded-lg md:h-9" disabled={guardando} onClick={onCerrar}>Cancelar</Button>
          <Button type="button" className="h-11 rounded-lg md:h-9" disabled={guardando} onClick={guardar} data-guardar-pregunta="">
            {guardando ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {onQuitar ? "Guardar" : "Agregar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
