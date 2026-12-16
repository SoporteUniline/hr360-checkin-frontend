"use client";

// Checklists: cada punto es una PREGUNTA con tipo, valor por respuesta y peso; a la derecha, vista previa del
// celular para contestar de prueba. Reglas y validación: lib/tareas/preguntas.mjs.
import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Copy, Plus, Smartphone, Trash2 } from "lucide-react";
import { OPCIONES_RAPIDAS, TIPOS, calificarRespuestas, esCalificable, problemasChecklist, valorDePregunta } from "@/lib/tareas/preguntas.mjs";
import { useTareas } from "./store";
import { textoAsignacion, textoFrecuenciaCorta } from "@/lib/tareas/api.mjs";
import { paginar } from "@/lib/tareas/revisarLista.mjs";
import { normalizar } from "@/lib/formulario/listaConBuscador.mjs";
import { CampoRespuesta, IconoTipo } from "./Preguntas";
import { IndicadorPorRevisar, colorCalificacion } from "./comun";
import { AltaEncabezado, BarraAccionesFormulario, CampoFormulario, EstiloCampos, Nota, SeccionFormulario, claseControl } from "@/components/formulario";
import { TOKENS_ESTANDAR } from "@/components/formulario/estandar";
import { cn } from "@/lib/utils";
import { AccionesFila, BotonAlta, BotonTexto } from "@/components/tabla/estandar/Acciones";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { Buscador, FilaFiltros, FiltroCatalogo, FinFiltros } from "@/components/tabla/estandar/Filtros";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";

// (01/12/2026) Editor de checklists con el estándar de editar ADAMIA (docs/estandar-editar.md): campos de 36 px y 13 px
// (CLASE_CONTROL), secciones planas, botones de ícono de 32 px y la barra de guardar pegada abajo. Va dentro del módulo
// (debajo de sus pestañas), por eso no usa PaginaFormulario ni EncabezadoFormulario (no tiene dirección propia).
// (01/12/2026, homologación, parte 3; docs/estandar-editar.md) Campos «en línea» (solo línea abajo, 36 px y 13 px) como
// los demás formularios: EstiloCampos + TOKENS_ESTANDAR en el formulario; preguntas y «Agregar pregunta» sin cajas
// (renglones planos separados por una línea fina); Datos del checklist en 3 columnas sin renglones a medias.
const control = (extra = "") => claseControl(null, extra, "linea");
const ICONO_ED = "grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30";
const ETIQUETA_ED = "block text-[13px] font-semibold text-slate-900";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES,
  TH_NOMBRE, etiqueta as etiquetaEstado,
} from "@/components/tabla/estandar/estilos";


function useIds() {
  const n = useRef(0);
  return () => `n${Date.now().toString(36)}${(n.current += 1)}`;
}

function configInicial(tipo, nuevoId, previa = {}) {
  if (tipo === "si_no") return { correcta: previa.correcta ?? "si" };
  if (tipo === "opcion") return { opciones: previa.opciones?.length ? previa.opciones : OPCIONES_RAPIDAS[0].opciones.map(([texto, valor]) => ({ id: nuevoId(), texto, valor })) };
  if (tipo === "multiple") return { opciones: previa.opciones?.length ? previa.opciones : [["Opción 1", 50], ["Opción 2", 50]].map(([texto, valor]) => ({ id: nuevoId(), texto, valor })) };
  if (tipo === "numero") return { min: previa.min ?? "", max: previa.max ?? "", unidad: previa.unidad ?? "" };
  return {};
}

// Tipos en dos grupos para que se entienda a simple vista qué cuenta en la calificación.
function SelectorTipo({ valor, onElegir, etiquetaGrupo }) {
  const grupo = (califica, titulo) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <span data-chico className="w-full text-[12.5px] font-semibold text-slate-700 sm:w-auto sm:pr-1">{titulo}</span>
      {TIPOS.filter((t) => t.califica === califica).map((t) => (
        <button key={t.clave} type="button" aria-pressed={valor === t.clave} title={t.ayuda} onClick={() => onElegir(t.clave)}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-2.5 text-[13px] font-semibold ${valor === t.clave ? "border-brand bg-blue-50 text-brand" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}>
          <IconoTipo tipo={t.clave} className="size-3.5" />{t.texto}
        </button>
      ))}
    </div>
  );
  return (
    <div role="group" aria-label={etiquetaGrupo} className="space-y-1.5">
      {grupo(true, "Se califican")}
      {grupo(false, "Solo registran")}
    </div>
  );
}

function EditorOpciones({ p, cambiar, nuevoId }) {
  const ops = p.opciones ?? [];
  const suma = ops.reduce((s, o) => s + (Number(o.valor) || 0), 0);
  const setOp = (i, k, v) => cambiar({ opciones: ops.map((o, j) => (j === i ? { ...o, [k]: v } : o)) });
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-slate-700">
        <span>{p.tipo === "opcion" ? "Elige una. Cada opción vale un %; la ideal vale 100 %." : "Puede elegir varias. Cada una suma su %, hasta 100 %."}</span>
        <select aria-label="Usar opciones listas" data-variante="linea" className={control("ml-auto w-auto")} value=""
          onChange={(e) => { const r = OPCIONES_RAPIDAS[Number(e.target.value)]; if (r) cambiar({ opciones: r.opciones.map(([texto, valor]) => ({ id: nuevoId(), texto, valor })) }); }}>
          <option value="">Usar opciones listas…</option>
          {OPCIONES_RAPIDAS.map((r, i) => <option key={r.nombre} value={i}>{r.nombre}</option>)}
        </select>
      </div>
      <ul className="space-y-1.5">
        {ops.map((o, i) => (
          <li key={o.id} className="flex items-center gap-2">
            <span className={`size-3.5 shrink-0 border-2 border-slate-400 ${p.tipo === "opcion" ? "rounded-full" : "rounded"}`} aria-hidden="true" />
            <input aria-label={`Opción ${i + 1}`} className={control()} value={o.texto} onChange={(e) => setOp(i, "texto", e.target.value)} placeholder={`Opción ${i + 1}`} />
            <label className="flex shrink-0 items-center gap-1 text-[13px] text-slate-700">vale
              <input aria-label={`Valor de la opción ${i + 1}`} type="number" min="0" max="100" className={control("w-20 text-right")} value={o.valor} onChange={(e) => setOp(i, "valor", e.target.value === "" ? "" : Number(e.target.value))} />%
            </label>
            <button type="button" aria-label={`Quitar opción ${i + 1}`} disabled={ops.length <= 2} onClick={() => cambiar({ opciones: ops.filter((_, j) => j !== i) })} data-tamano="icon" className={`${ICONO_ED} hover:text-red-600`}><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => cambiar({ opciones: [...ops, { id: nuevoId(), texto: "", valor: 0 }] })} className="inline-flex min-h-9 items-center gap-1 text-[13px] font-semibold text-brand"><Plus className="size-4" /> Opción</button>
        {p.tipo === "multiple" ? <span className={`text-[12px] font-semibold ${suma >= 100 ? "text-green-700" : "text-amber-700"}`}>Suman {suma}%{suma > 100 ? " (cuenta hasta 100 %)" : ""}</span> : null}
      </div>
    </div>
  );
}

function TarjetaPregunta({ p, i, total, preguntas, cambiar, mover, duplicar, quitar, nuevoId, error }) {
  const vale = valorDePregunta(preguntas, p);
  return (
    <li className={`space-y-3 border-t border-slate-100 pt-4 first:border-t-0 first:pt-0 ${error ? "border-l-2 border-l-red-400 pl-3" : ""}`} data-pregunta={i + 1}>
      <div className="flex items-start gap-2">
        <span className="mt-2 grid size-6 shrink-0 place-items-center rounded-full bg-slate-100 text-[12px] font-bold text-slate-600">{i + 1}</span>
        <input aria-label={`Pregunta ${i + 1}`} className={control("font-semibold")} value={p.texto} onChange={(e) => cambiar({ texto: e.target.value })} placeholder="Escribe la pregunta, p. ej. ¿El área está ordenada?" />
        <span className="flex shrink-0">
          <button type="button" aria-label={`Subir pregunta ${i + 1}`} disabled={i === 0} onClick={() => mover(-1)} data-tamano="icon" className={ICONO_ED}><ArrowUp className="size-4" /></button>
          <button type="button" aria-label={`Bajar pregunta ${i + 1}`} disabled={i === total - 1} onClick={() => mover(1)} data-tamano="icon" className={ICONO_ED}><ArrowDown className="size-4" /></button>
          <button type="button" aria-label={`Duplicar pregunta ${i + 1}`} onClick={duplicar} data-tamano="icon" className={ICONO_ED}><Copy className="size-4" /></button>
          <button type="button" aria-label={`Quitar pregunta ${i + 1}`} onClick={quitar} data-tamano="icon" className={`${ICONO_ED} hover:text-red-600`}><Trash2 className="size-4" /></button>
        </span>
      </div>
      <SelectorTipo valor={p.tipo} etiquetaGrupo={`Tipo de respuesta de la pregunta ${i + 1}`} onElegir={(tipo) => cambiar({ tipo, ...configInicial(tipo, nuevoId, p), ...(tipo === "foto" || !TIPOS.find((t) => t.clave === tipo)?.califica ? { pideFoto: false, permiteNA: false } : {}) })} />

      <div className="border-l-2 border-slate-200 pl-3">
        {p.tipo === "si_no" ? (
          <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-slate-700">La respuesta buena es
            {["si", "no"].map((v) => (
              <button key={v} type="button" aria-pressed={p.correcta === v} onClick={() => cambiar({ correcta: v })}
                className={`min-h-9 rounded-xl border px-3 ${p.correcta === v ? "border-green-600 bg-green-600 text-white" : "border-slate-200 bg-white text-slate-700"}`}>{v === "si" ? "Sí" : "No"}</button>
            ))}
            <span className="font-normal text-slate-700">· vale 100 %; la otra, 0 %</span>
          </div>
        ) : null}
        {p.tipo === "opcion" || p.tipo === "multiple" ? <EditorOpciones p={p} cambiar={cambiar} nuevoId={nuevoId} /> : null}
        {p.tipo === "numero" ? (
          <div className="flex flex-wrap items-end gap-3 text-[13px]">
            <label className="font-semibold text-slate-900">Mínimo<input aria-label={`Mínimo de la pregunta ${i + 1}`} type="number" className={control("mt-1 w-28")} value={p.min} onChange={(e) => cambiar({ min: e.target.value === "" ? "" : Number(e.target.value) })} /></label>
            <label className="font-semibold text-slate-900">Máximo<input aria-label={`Máximo de la pregunta ${i + 1}`} type="number" className={control("mt-1 w-28")} value={p.max} onChange={(e) => cambiar({ max: e.target.value === "" ? "" : Number(e.target.value) })} /></label>
            <label className="font-semibold text-slate-900">Unidad<input aria-label={`Unidad de la pregunta ${i + 1}`} className={control("mt-1 w-28")} value={p.unidad} onChange={(e) => cambiar({ unidad: e.target.value })} placeholder="°C, pesos…" /></label>
            <span className="pb-2.5 text-slate-700">Vale 100 % si está dentro del rango; si no, 0 %. Vacío = sin límite.</span>
          </div>
        ) : null}
        {p.tipo === "foto" ? <p className="text-[13px] text-slate-700">Vale 100 % si sube la foto.</p> : null}
        {p.tipo === "estrellas" ? <p className="text-[13px] text-slate-700">De 1 a 5 estrellas: cada una vale 20 % (3 de 5 = 60 %).</p> : null}
        {p.tipo === "firma" ? <p className="text-[13px] text-slate-700">Firma con el dedo (p. ej. «Recibió»). Solo se registra; no cuenta en el %.</p> : null}
        {p.tipo === "texto" ? <p className="text-[13px] text-slate-700">Una línea (un nombre, un folio). Solo se registra; no cuenta en el %.</p> : null}
        {p.tipo === "texto_largo" ? <p className="text-[13px] text-slate-700">Párrafo para observaciones. Solo se registra; no cuenta en el %.</p> : null}
        {p.tipo === "fecha" ? <p className="text-[13px] text-slate-700">Elige una fecha del calendario (p. ej. caducidad). Solo se registra; no cuenta en el %.</p> : null}
        {p.tipo === "fecha_hora" ? <p className="text-[13px] text-slate-700">Fecha y hora (p. ej. cuándo llegó el proveedor). Solo se registra; no cuenta en el %.</p> : null}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
        {esCalificable(p) ? (
          <label className="flex items-center gap-2 font-semibold text-slate-900">Peso
            <input aria-label={`Peso de la pregunta ${i + 1}`} type="number" min="1" max="10" className={control("w-16")} value={p.peso} onChange={(e) => cambiar({ peso: e.target.value === "" ? "" : Number(e.target.value) })} />
            <span className="font-normal text-slate-700">= {vale ?? 0}% del checklist</span>
          </label>
        ) : null}
        <label className="flex items-center gap-1.5 font-semibold text-slate-900"><input type="checkbox" className="size-4 accent-blue-600" checked={p.obligatoria} onChange={(e) => cambiar({ obligatoria: e.target.checked })} /> Obligatoria</label>
        {esCalificable(p) ? <label className="flex items-center gap-1.5 font-semibold text-slate-900" title="Si no aplica ese día (p. ej. la terraza cerrada), no cuenta en la calificación"><input type="checkbox" className="size-4 accent-blue-600" checked={p.permiteNA} onChange={(e) => cambiar({ permiteNA: e.target.checked })} /> Permite «No aplica»</label> : null}
        {esCalificable(p) && p.tipo !== "foto" ? <label className="flex items-center gap-1.5 font-semibold text-slate-900"><input type="checkbox" className="size-4 accent-blue-600" checked={p.pideFoto} onChange={(e) => cambiar({ pideFoto: e.target.checked })} /> Pide foto de evidencia</label> : null}
      </div>
      {error ? <p role="alert" className="m-0 text-[12.5px] font-medium text-red-600">{error}</p> : null}
    </li>
  );
}

function VistaPrevia({ nombre, hora, preguntas }) {
  const [respuestas, setRespuestas] = useState({});
  const calif = calificarRespuestas(preguntas, respuestas);
  return (
    <aside aria-label="Vista previa en el celular" className="sticky top-4 space-y-2">
      <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-600"><Smartphone className="size-4" /> Así lo verá en su celular · contéstalo de prueba</p>
      <div className="mx-auto max-h-[72vh] w-full max-w-[360px] overflow-y-auto rounded-[28px] border-[6px] border-slate-800 bg-white p-4 shadow-xl">
        <p className="text-lg font-extrabold leading-tight text-[#080d36]">{nombre || "Nombre del checklist"}</p>
        <p className="text-[12px] text-slate-500">Antes de las {hora}</p>
        <ol className="mt-3 space-y-4">
          {preguntas.map((p, i) => (
            <li key={p.id} className="space-y-2 border-t border-slate-100 pt-3 first:border-0 first:pt-0">
              <p className="text-[14px] font-semibold text-[#080d36]">{i + 1}. {p.texto || "Pregunta sin texto"}{p.obligatoria ? <span className="ml-1 text-red-600" aria-label="obligatoria">*</span> : null}</p>
              <CampoRespuesta pregunta={p} respuesta={respuestas[p.id]} onChange={(r) => setRespuestas((x) => ({ ...x, [p.id]: r }))} />
            </li>
          ))}
        </ol>
        <div className="sticky bottom-0 -mx-4 -mb-4 mt-4 border-t border-slate-200 bg-white px-4 py-3 text-center">
          <p className="text-[12px] text-slate-500">Calificación de prueba</p>
          <p className={`text-2xl font-extrabold tabular-nums ${colorCalificacion(calif)}`}>{calif ?? "—"}%</p>
          <button type="button" onClick={() => setRespuestas({})} className="text-[12px] font-semibold text-brand">Borrar respuestas de prueba</button>
        </div>
      </div>
    </aside>
  );
}

const DIAS = [[1, "L"], [2, "M"], [3, "Mi"], [4, "J"], [5, "V"], [6, "S"], [7, "D"]];
const NOMBRE_DIA = { 1: "lunes", 2: "martes", 3: "miércoles", 4: "jueves", 5: "viernes", 6: "sábado", 7: "domingo" };
const REVISA = [["jefe_inmediato", "Su jefe inmediato"], ["dueno", "Recursos Humanos / el dueño"], ["nadie", "Nadie, se aprueba solo"]];

// A quién le toca: una o varias filas «Puesto / Persona / Departamento» + cuál.
function Asignaciones({ valor, onChange }) {
  const { puestos, personas, departamentos } = useTareas();
  const opciones = { puesto: puestos.map((p) => [p.id, p.nombre]), empleado: personas.map((p) => [p.id, `${p.nombre}${p.puesto ? ` · ${p.puesto}` : ""}`]), departamento: departamentos.map((d) => [d, d]) };
  const set = (i, cambio) => onChange(valor.map((a, j) => (j === i ? { ...a, ...cambio } : a)));
  return (
    <fieldset className="md:col-span-2">
      <legend className={ETIQUETA_ED}>¿A quién le toca?</legend>
      <ul className="mt-1 space-y-1.5">
        {valor.map((a, i) => (
          <li key={i} className="flex gap-2">
            <select aria-label={`Tipo de asignación ${i + 1}`} data-variante="linea" className={control("w-40 shrink-0")} value={a.tipo} onChange={(e) => set(i, { tipo: e.target.value, valor: "" })}>
              <option value="puesto">Puesto</option><option value="empleado">Persona</option><option value="departamento">Departamento</option>
            </select>
            <select aria-label={`A quién ${i + 1}`} data-variante="linea" className={control()} value={a.valor ?? ""} onChange={(e) => set(i, { valor: e.target.value })}>
              <option value="">Elige…</option>
              {opciones[a.tipo].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
            {valor.length > 1 ? <button type="button" aria-label={`Quitar asignación ${i + 1}`} onClick={() => onChange(valor.filter((_, j) => j !== i))} data-tamano="icon" className={`${ICONO_ED} hover:text-red-600`}><Trash2 className="size-4" /></button> : null}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => onChange([...valor, { tipo: "puesto", valor: "" }])} className="mt-1 inline-flex min-h-9 items-center gap-1 text-[13px] font-semibold text-brand"><Plus className="size-4" /> Agregar otro</button>
    </fieldset>
  );
}

function Editor({ inicial, alCerrar }) {
  const { guardarChecklist, archivarChecklist, checklists, sucursales } = useTareas();
  const nuevoId = useIds();
  const [f, setF] = useState(() => inicial ?? {
    nombre: "", frecuencia: "diario", diasSemana: [1], fechaUnica: "", hora: "09:00", revisa: "jefe_inmediato", soloSiCheco: true, sucursal: "",
    asignaciones: [{ tipo: "puesto", valor: "" }], preguntas: [],
  });
  const [intento, setIntento] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorServidor, setErrorServidor] = useState("");
  const [eligiendo, setEligiendo] = useState(!inicial);
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const problemas = useMemo(() => problemasChecklist(f.nombre, f.preguntas), [f.nombre, f.preguntas]);
  const sinAsignar = !f.asignaciones.some((a) => a.valor !== "" && a.valor != null);
  const errorDe = (id) => (intento ? problemas.find((x) => x.id === id)?.error : null);
  const generales = intento ? [...problemas.filter((x) => x.id == null).map((x) => x.error), ...(sinAsignar ? ["Elige a quién le toca."] : []), ...(f.frecuencia === "semanal" && !f.diasSemana.length ? ["Elige qué días de la semana."] : []), ...(f.frecuencia === "una_vez" && !f.fechaUnica ? ["Elige la fecha."] : [])] : [];
  const cambiarPregunta = (i, cambios) => setF((v) => ({ ...v, preguntas: v.preguntas.map((p, j) => (j === i ? { ...p, ...cambios } : p)) }));
  const agregar = (tipo) => setF((v) => ({ ...v, preguntas: [...v.preguntas, { id: nuevoId(), texto: "", tipo, peso: 1, obligatoria: true, permiteNA: false, pideFoto: false, ...configInicial(tipo, nuevoId) }] }));
  const usarPlantilla = (c) => setF((v) => ({ ...v, nombre: v.nombre || `${c.nombre} (copia)`, preguntas: c.preguntas.map((p) => ({ ...p, id: nuevoId(), opciones: p.opciones?.map((o) => ({ ...o, id: nuevoId() })) })) }));
  const resumen = `${f.frecuencia === "diario" ? "cada día que trabaje" : f.frecuencia === "semanal" ? `cada ${f.diasSemana.map((d) => NOMBRE_DIA[d]).join(", ") || "…"}` : `el ${f.fechaUnica || "…"}`}`;

  const guardar = async (e) => {
    e.preventDefault();
    setIntento(true);
    setErrorServidor("");
    if (problemas.length || sinAsignar || (f.frecuencia === "semanal" && !f.diasSemana.length) || (f.frecuencia === "una_vez" && !f.fechaUnica)) return;
    setGuardando(true);
    const r = await guardarChecklist(f);
    setGuardando(false);
    if (!r.ok) { setErrorServidor(r.codigo === "VERSION" ? "Alguien más lo cambió mientras lo editabas. Cierra y vuelve a abrirlo para ver lo último." : r.error); return; }
    alCerrar(f.id ? "Cambios guardados." : `«${f.nombre}» quedó creado y asignado.`);
  };

  const archivar = async () => { if (window.confirm(`¿Archivar «${f.nombre}»? Deja de llegarle a la gente; el historial se conserva.`)) { const r = await archivarChecklist(f); if (r.ok) alCerrar(); } };

  return (
    <EstiloCampos variante="linea">
    <form onSubmit={guardar} className={cn("flex flex-col gap-6 text-[13px] text-slate-900", TOKENS_ESTANDAR)} noValidate data-editor-checklist>
      {/* Encabezado compacto (el editor no tiene dirección propia: «Checklists» cierra sin guardar). */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <nav aria-label="Ruta" className="flex flex-wrap items-center gap-1.5 text-[13px] text-slate-500">
            <button type="button" onClick={() => alCerrar()} disabled={guardando} className="inline-flex items-center gap-1.5 font-semibold text-[#2563eb] hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />Checklists</button>
            <span className="truncate">/ {f.id ? (f.nombre || "Checklist") : "Nuevo"}</span>
          </nav>
          <h2 className="m-0 mt-2 text-[22px] font-bold leading-tight text-slate-900">{f.id ? "Editar checklist" : "Checklist nuevo"}</h2>
        </div>
        {f.id ? <BotonTexto accion="archivar" variante="azul" disabled={guardando} onClick={archivar} data-accion="archivar">Archivar</BotonTexto> : null}
      </div>

      {/* Nombre (2) | Sucursal ; A quién le toca (2) | Quién lo revisa ; Cada cuándo | Antes de qué hora | Solo los días que checó. */}
      <SeccionFormulario titulo="Datos del checklist" columnas={1} className="md:grid-cols-3">
        <CampoFormulario id="ck-nombre" etiqueta="Nombre del checklist" className="md:col-span-2">
          {(c) => <input {...c} autoFocus className={cn(c.className, "font-semibold")} value={f.nombre} onChange={set("nombre")} placeholder="Ej. Apertura de restaurante" />}
        </CampoFormulario>
        <CampoFormulario id="ck-sucursal" etiqueta="¿En qué sucursal?">
          {(c) => <select {...c} value={f.sucursal} onChange={set("sucursal")}><option value="">Todas</option>{sucursales.map((x) => <option key={x}>{x}</option>)}</select>}
        </CampoFormulario>
        <Asignaciones valor={f.asignaciones} onChange={(asignaciones) => setF((v) => ({ ...v, asignaciones }))} />
        <CampoFormulario id="ck-revisa" etiqueta="¿Quién lo revisa?">
          {(c) => <select {...c} value={f.revisa} onChange={set("revisa")}>{REVISA.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}
        </CampoFormulario>
        <div className="flex flex-col gap-1.5">
          <CampoFormulario id="ck-frecuencia" etiqueta="¿Cada cuándo?">
            {(c) => <select {...c} value={f.frecuencia} onChange={set("frecuencia")}><option value="diario">Diario</option><option value="semanal">Algunos días de la semana</option><option value="una_vez">Una sola vez</option></select>}
          </CampoFormulario>
          {f.frecuencia === "semanal" ? (
            <div role="group" aria-label="Días de la semana" className="flex gap-1">
              {DIAS.map(([n, t]) => { const on = f.diasSemana.includes(n); return (
                <button key={n} type="button" aria-pressed={on} aria-label={NOMBRE_DIA[n]} onClick={() => setF((v) => ({ ...v, diasSemana: on ? v.diasSemana.filter((x) => x !== n) : [...v.diasSemana, n].sort() }))}
                  className={`size-9 rounded-xl border text-[13px] font-semibold ${on ? "border-brand bg-brand text-white" : "border-slate-200 bg-white text-slate-600"}`}>{t}</button>
              ); })}
            </div>
          ) : null}
          {f.frecuencia === "una_vez" ? <input type="date" aria-label="Fecha" className={control()} value={f.fechaUnica} onChange={set("fechaUnica")} /> : null}
        </div>
        <CampoFormulario id="ck-hora" etiqueta="¿Antes de qué hora?">
          {(c) => <input {...c} type="time" value={f.hora} onChange={set("hora")} />}
        </CampoFormulario>
        <label className="flex min-h-9 items-center gap-2 self-start text-[13px] font-semibold text-slate-900 md:mt-[26px]"><input type="checkbox" className="size-4 accent-blue-600" checked={f.soloSiCheco} onChange={set("soloSiCheco")} /> Solo los días que checó entrada</label>
        <Nota className="col-span-full leading-relaxed">
          Así quedará: <b>{resumen}</b>{f.sucursal ? ` en ${f.sucursal}` : ""}, le llega «{f.nombre || "este checklist"}» en su app. Lo llena antes de las <b>{f.hora}</b>
          {f.revisa === "nadie" ? <> y <b>queda aprobado solo</b></> : <>, lo envía y <b>lo revisa {REVISA.find(([v]) => v === f.revisa)?.[1].toLowerCase()}</b></>}.
          {f.soloSiCheco ? " Si ese día no checó entrada, no le cuenta." : " Si no lo envía, cuenta 0 %."}
        </Nota>
      </SeccionFormulario>

      <div className="flex flex-wrap items-start gap-x-10 gap-y-6 border-t border-slate-100 pt-6">
        <section aria-label="Preguntas" className="min-w-0 flex-[999_1_560px] space-y-3">
          <h2 className="m-0 text-[15px] font-bold text-slate-900">Preguntas</h2>
          {eligiendo && !f.preguntas.length ? (
            <div data-empezar>
              <p className="m-0 text-[13px] font-semibold text-slate-900">¿Cómo quieres empezar?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {checklists.map((c) => <BotonTexto key={c.id} variante="secundario" Icono={false} onClick={() => { usarPlantilla(c); setEligiendo(false); }}>Copiar «{c.nombre}»</BotonTexto>)}
                <BotonTexto variante="primario" Icono={false} onClick={() => { agregar("si_no"); setEligiendo(false); }}>Empezar en blanco</BotonTexto>
              </div>
            </div>
          ) : null}
          <ol className="space-y-4">
            {f.preguntas.map((p, i) => (
              <TarjetaPregunta key={p.id} p={p} i={i} total={f.preguntas.length} preguntas={f.preguntas} nuevoId={nuevoId} error={errorDe(p.id)}
                cambiar={(c) => cambiarPregunta(i, c)}
                mover={(d) => setF((v) => { const ps = [...v.preguntas]; const [x] = ps.splice(i, 1); ps.splice(i + d, 0, x); return { ...v, preguntas: ps }; })}
                duplicar={() => setF((v) => { const ps = [...v.preguntas]; ps.splice(i + 1, 0, { ...p, id: nuevoId(), opciones: p.opciones?.map((o) => ({ ...o, id: nuevoId() })) }); return { ...v, preguntas: ps }; })}
                quitar={() => setF((v) => ({ ...v, preguntas: v.preguntas.filter((_, j) => j !== i) }))} />
            ))}
          </ol>
          {!eligiendo || f.preguntas.length ? (
            <div className="border-t border-slate-100 pt-4" data-agregar-pregunta>
              <p className="m-0 mb-2 text-[13px] font-semibold text-slate-900">Agregar pregunta <span className="font-normal text-slate-700">· las primeras 6 se califican; las demás solo registran</span></p>
              <div className="flex flex-wrap gap-1.5">
                {TIPOS.map((t) => (
                  <button key={t.clave} type="button" onClick={() => agregar(t.clave)} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700 hover:border-blue-300 hover:text-brand">
                    <Plus className="size-3.5" /><IconoTipo tipo={t.clave} className="size-3.5" />{t.texto}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {generales.map((g) => <p key={g} role="alert" className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">{g}</p>)}
          {intento && problemas.some((x) => x.id != null) ? <p role="alert" className="m-0 text-[13px] font-semibold text-red-600">Revisa lo marcado en rojo.</p> : null}
          {errorServidor ? <p role="alert" className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">{errorServidor}</p> : null}
        </section>
        {/* Vista previa del celular (se conserva su superficie). */}
        <div className="min-w-0 flex-[1_1_340px]"><VistaPrevia nombre={f.nombre} hora={f.hora} preguntas={f.preguntas} /></div>
      </div>

      <BarraAccionesFormulario
        etiqueta="Guardar o cancelar"
        aviso={intento && (generales.length || problemas.length) ? <span className="font-medium text-red-600">Faltan o hay que corregir datos</span> : null}
        cancelar={{ onClick: () => alCerrar(), deshabilitado: guardando }}
        principal={{ type: "submit", texto: guardando ? "Guardando…" : "Guardar y asignar", cargando: guardando }}
      />
    </form>
    </EstiloCampos>
  );
}

export default function Checklists({ porRevisar = 0 }) {
  const { checklists, enviosHoy, puestos, personas, sucursales } = useTareas();
  const [editando, setEditando] = useState(null); // null | "nuevo" | checklist
  const [aviso, setAviso] = useState("");
  const [texto, setTexto] = useState("");
  const [sucursal, setSucursal] = useState("");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  if (editando) return <Editor key={editando === "nuevo" ? "nuevo" : editando.id} inicial={editando === "nuevo" ? null : editando} alCerrar={(t) => { setEditando(null); setAviso(t ?? ""); }} />;
  // (01/12/2026) Homologado (docs/homologacion.md): la lista de checklists pasó de tarjetas a la tabla estándar.
  // (16/12/2026, decisiones definitivas) «Nuevo checklist» arriba a la derecha del encabezado; buscador y sucursal en la
  // fila de filtros con caja y «N por revisar» al final de esa fila; paginación 10/50/100 encima de la tabla; la tabla
  // cabe a 1440 (frecuencia corta, un tipo de pregunta y «+N»). Los filtros trabajan sobre lo ya cargado.
  const palabras = normalizar(texto).split(" ").filter(Boolean);
  const lista = checklists.filter((c) => (!palabras.length || palabras.every((p) => normalizar(c.nombre).includes(p)))
    && (!sucursal || !c.sucursal || c.sucursal === sucursal));
  const { filas, pagina: actual, total } = paginar(lista, pagina, porPagina);
  const nuevo = () => { setAviso(""); setEditando("nuevo"); };
  return (
    <div className="space-y-5" data-lista-checklists>
      <AltaEncabezado><BotonAlta onClick={nuevo} corto="Nuevo" data-accion="nuevo-checklist">Nuevo checklist</BotonAlta></AltaEncabezado>
      {aviso ? <AvisoFicha tono="exito">{aviso}</AvisoFicha> : null}
      <FilaFiltros etiqueta="Filtros de checklists" data-filtros-checklists>
        <Buscador valor={texto} alCambiar={(v) => { setTexto(v); setPagina(1); }} placeholder="Buscar checklist…" etiqueta="Buscar checklist" />
        <FiltroCatalogo id="checklists-filtro-sucursal" etiqueta="Sucursal" todos="Todas las sucursales" buscar="Buscar sucursal…" valor={sucursal}
          alCambiar={(v) => { setSucursal(v); setPagina(1); }} opciones={sucursales.map((x) => ({ value: x, label: x }))} />
        <FinFiltros><IndicadorPorRevisar n={porRevisar} /></FinFiltros>
      </FilaFiltros>
      <div className={TARJETA_TABLA} data-tabla-checklists>
        <BarraTabla page={actual} limit={porPagina} total={total} onPageChange={setPagina} onLimitChange={(n) => { setPorPagina(n); setPagina(1); }} />
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse">
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th className={TH_NOMBRE}>Checklist</th>
                <th className={TH}>Preguntas</th>
                <th className={TH}>Cada cuándo</th>
                <th className={TH}>A quién le toca</th>
                <th className={TH}>Tipos de pregunta</th>
                <th className={TH}>Enviados hoy</th>
                <th className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {filas.map((c) => {
                const deHoy = enviosHoy.filter((e) => e.id_checklist === c.id && e.estado !== "no_aplica");
                const enviados = deHoy.filter((e) => ["por_revisar", "aprobado", "regresado"].includes(e.estado)).length;
                const tipos = [...new Set(c.preguntas.map((p) => p.tipo))];
                const nombresTipos = tipos.map((t) => TIPOS.find((x) => x.clave === t)?.texto ?? t);
                const abrir = () => { setAviso(""); setEditando(c); };
                return (
                  <tr key={c.id} className={FILA_CLIC} onClick={abrir} data-checklist={c.id}>
                    <td className={CELDA_NOMBRE}>{c.nombre}</td>
                    <td>{c.preguntas.length}</td>
                    <td>{textoFrecuenciaCorta(c)} · antes de {c.hora}</td>
                    <td><span className="block max-w-[260px] truncate" title={textoAsignacion(c, { puestos, personas })}>{textoAsignacion(c, { puestos, personas, corto: true })}</span></td>
                    <td>
                      {tipos.length ? (
                        <span className="inline-flex items-center gap-1.5" title={nombresTipos.join(", ")}>
                          <span className={`${etiquetaEstado("neutro")} gap-1`}><IconoTipo tipo={tipos[0]} className="size-3" />{nombresTipos[0]}</span>
                          {tipos.length > 1 ? <span className={etiquetaEstado("neutro")}>+{tipos.length - 1}</span> : null}
                        </span>
                      ) : <span className={SECUNDARIO}>—</span>}
                    </td>
                    <td>{deHoy.length ? `${enviados} de ${deHoy.length}` : <span className={SECUNDARIO}>Hoy no toca</span>}</td>
                    <td className={CELDA_ACCIONES}>
                      <AccionesFila acciones={[{ accion: "editar", etiqueta: `Editar «${c.nombre}»`, onClick: abrir }]} />
                    </td>
                  </tr>
                );
              })}
              {!lista.length ? (
                <tr>
                  <td colSpan={7} className={SIN_DATOS}>
                    {checklists.length ? "Ningún checklist coincide con los filtros."
                      : "Aún no hay checklists. Crea el primero (apertura, cierre, limpieza…): eliges las preguntas, cuánto vale cada respuesta y a quién le toca."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
