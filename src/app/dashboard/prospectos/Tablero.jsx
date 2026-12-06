"use client";

// Tablero por etapa: arrastrar una tarjeta a otra columna cambia su etapa (mouse, dedo o teclado con @dnd-kit).
// Alternativa accesible en cada tarjeta: el menú «Mover a…». Perdido pide motivo; Propuesta crea los seguimientos.
// (05/12/2026, estándar del panel) Tarjetas compactas de 13 px, etiquetas de 12 px y columnas grises planas.
import Link from "next/link";
import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { ETAPAS, NOMBRE_RANGO, columnasTablero, siguienteAccion, textoOrigenVenta } from "@/lib/ventas/reglas.mjs";
import { ENLACE, Etiqueta, SELECT_CHICO, tonoOrigen } from "./piezas";

function Tarjeta({ p, ahora, onMover }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `p-${p.id}`, data: { prospecto: p } });
  const estilo = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 20 } : undefined;
  const sig = siguienteAccion(p, ahora);
  return (
    <li ref={setNodeRef} style={estilo} data-tarjeta={p.id} className={`grid gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-[13px] text-slate-700 shadow-sm ${isDragging ? "opacity-80 ring-2 ring-brand/40" : ""}`}>
      <div {...listeners} {...attributes} aria-label={`Arrastrar ${p.empresa || p.nombre}`} aria-roledescription="tarjeta movible" className="grid cursor-grab touch-none gap-1 active:cursor-grabbing">
        <p className="m-0 truncate font-semibold text-slate-800">{p.empresa || p.nombre}</p>
        {p.empresa ? <p className="m-0 truncate text-slate-500">{p.nombre}</p> : null}
        <div className="flex flex-wrap gap-1">
          <Etiqueta tono={tonoOrigen(p)}>{textoOrigenVenta(p)}</Etiqueta>
          {p.no_contactar ? <Etiqueta tono="error">No contactar</Etiqueta> : null}
          {p.empleados_rango ? <Etiqueta>{`${NOMBRE_RANGO[p.empleados_rango]} empl.`}</Etiqueta> : null}
        </div>
        <p className={`m-0 truncate ${sig.vencida ? "font-semibold text-peligro-texto" : "text-slate-500"}`} title={sig.texto}>{sig.texto}</p>
      </div>
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor={`mover-${p.id}`}>{`Mover ${p.empresa || p.nombre} a…`}</label>
        <select id={`mover-${p.id}`} value="" onChange={(e) => onMover(p, e.target.value)} className={`${SELECT_CHICO} flex-1`}>
          <option value="">Mover a…</option>
          {ETAPAS.filter((e) => e.clave !== p.etapa).map((e) => <option key={e.clave} value={e.clave}>{e.nombre}</option>)}
        </select>
        <Link href={`/dashboard/prospectos/${p.id}`} className={`${ENLACE} px-1`}>Abrir</Link>
      </div>
    </li>
  );
}

function Columna({ etapa, nombre, items, ahora, onMover }) {
  const { setNodeRef, isOver } = useDroppable({ id: etapa, data: { etapa } });
  return (
    <section ref={setNodeRef} aria-label={nombre} data-columna={etapa} className={`grid min-h-40 w-[248px] shrink-0 content-start gap-2 rounded-xl border p-2 ${isOver ? "border-brand bg-seleccion" : "border-slate-200 bg-slate-50"}`}>
      <h2 className="flex items-center justify-between gap-2 px-1 text-[12.5px] font-bold text-slate-700">
        <span>{nombre}</span>
        <span className="rounded-full bg-white px-2 text-[12px] font-semibold tabular-nums text-slate-500">{items.length}</span>
      </h2>
      <ul className="m-0 grid list-none gap-2 p-0">
        {items.map((p) => <Tarjeta key={p.id} p={p} ahora={ahora} onMover={onMover} />)}
      </ul>
      {!items.length ? <p className="m-0 px-1 text-[12.5px] text-slate-500">Suelta aquí</p> : null}
    </section>
  );
}

export default function Tablero({ prospectos, ahora, onMover }) {
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );
  const columnas = columnasTablero(prospectos);
  const soltar = ({ active, over }) => {
    const p = active?.data?.current?.prospecto;
    const etapa = over?.data?.current?.etapa;
    if (p && etapa && etapa !== p.etapa) onMover(p, etapa);
  };
  return (
    <DndContext sensors={sensores} onDragEnd={soltar}>
      <div className="flex gap-2.5 overflow-x-auto pb-2 [scrollbar-color:var(--adamia-borde-campo)_transparent] [scrollbar-width:thin]" data-tablero="">
        {ETAPAS.map((e) => <Columna key={e.clave} etapa={e.clave} nombre={e.nombre} items={columnas[e.clave]} ahora={ahora} onMover={onMover} />)}
      </div>
    </DndContext>
  );
}
