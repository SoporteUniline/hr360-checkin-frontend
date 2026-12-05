"use client";

// Tablero por etapa: arrastrar una tarjeta a otra columna cambia su etapa (mouse, dedo o teclado con @dnd-kit).
// Alternativa accesible en cada tarjeta: el menú «Mover a…». Perdido pide motivo; Propuesta crea los seguimientos.
import Link from "next/link";
import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { ETAPAS, NOMBRE_RANGO, columnasTablero, siguienteAccion, textoOrigenVenta } from "@/lib/ventas/reglas.mjs";
import { Etiqueta } from "./piezas";

function Tarjeta({ p, ahora, onMover }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `p-${p.id}`, data: { prospecto: p } });
  const estilo = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 20 } : undefined;
  const sig = siguienteAccion(p, ahora);
  return (
    <li ref={setNodeRef} style={estilo} data-tarjeta={p.id} className={`grid gap-2 rounded-xl border border-[#D8DEEB] bg-white p-3 ${isDragging ? "opacity-80 ring-[3px] ring-[#2C56E8]/40" : ""}`}>
      <div {...listeners} {...attributes} aria-label={`Arrastrar ${p.empresa || p.nombre}`} aria-roledescription="tarjeta movible" className="grid cursor-grab touch-none gap-1 active:cursor-grabbing">
        <p className="font-bold break-words">{p.empresa || p.nombre}</p>
        {p.empresa ? <p className="text-[#4B5563] break-words">{p.nombre}</p> : null}
        <div className="flex flex-wrap gap-1">
          <Etiqueta tono={p.canal === "partner" ? "partner" : "info"}>{textoOrigenVenta(p)}</Etiqueta>
          {p.no_contactar ? <Etiqueta tono="error">No contactar</Etiqueta> : null}
          {p.empleados_rango ? <Etiqueta>{`${NOMBRE_RANGO[p.empleados_rango]} empl.`}</Etiqueta> : null}
        </div>
        <p className={sig.vencida ? "font-bold text-[#B91C1C]" : "text-[#374151]"}>{sig.texto}</p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <label className="sr-only" htmlFor={`mover-${p.id}`}>{`Mover ${p.empresa || p.nombre} a…`}</label>
        <select id={`mover-${p.id}`} value="" onChange={(e) => onMover(p, e.target.value)} className="h-12 min-w-0 rounded-xl border border-[#C7CEDD] bg-white px-3 text-base text-[#0B1033]">
          <option value="">Mover a…</option>
          {ETAPAS.filter((e) => e.clave !== p.etapa).map((e) => <option key={e.clave} value={e.clave}>{e.nombre}</option>)}
        </select>
        <Link href={`/dashboard/prospectos/${p.id}`} className="inline-flex min-h-12 items-center rounded-xl px-3 font-bold text-[#1F44C8] underline underline-offset-4">Abrir</Link>
      </div>
    </li>
  );
}

function Columna({ etapa, nombre, items, ahora, onMover }) {
  const { setNodeRef, isOver } = useDroppable({ id: etapa, data: { etapa } });
  return (
    <section ref={setNodeRef} aria-label={nombre} data-columna={etapa} className={`grid min-h-40 w-[280px] shrink-0 content-start gap-3 rounded-2xl border p-3 ${isOver ? "border-[#2C56E8] bg-[#EAEFFF]" : "border-[#D8DEEB] bg-[#F5F7FB]"}`}>
      <h2 className="flex items-center justify-between gap-2 text-[1.05rem] font-bold">
        <span>{nombre}</span>
        <span className="rounded-full bg-white px-2 text-base text-[#374151]">{items.length}</span>
      </h2>
      <ul className="grid gap-3">
        {items.map((p) => <Tarjeta key={p.id} p={p} ahora={ahora} onMover={onMover} />)}
      </ul>
      {!items.length ? <p className="text-[#4B5563]">Suelta aquí</p> : null}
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
      <div className="flex gap-3 overflow-x-auto pb-2" data-tablero="">
        {ETAPAS.map((e) => <Columna key={e.clave} etapa={e.clave} nombre={e.nombre} items={columnas[e.clave]} ahora={ahora} onMover={onMover} />)}
      </div>
    </DndContext>
  );
}
