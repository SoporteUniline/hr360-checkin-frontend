"use client";

// Vista Kanban de Candidatos (F1 · OT-003; antes «Selección», SelectionBoard.jsx). Columnas por etapa con la página
// que dio el servidor (hasta 100). Escritorio: se arrastra (a Descartado pide motivo; a Contratado abre «Contratar»).
// Celular: no se arrastra; «Etapa a mostrar» y «Mover a…» en cada tarjeta. Quien llegó por WhatsApp sin proceso no
// se mueve (aún no tiene postulación): su tarjeta solo abre.
import { useState } from "react";
import { DndContext, PointerSensor, useSensor, useSensors, useDraggable, useDroppable } from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import { BotonAccion } from "@/components/tabla/estandar/Acciones";
import { SECUNDARIO } from "@/components/tabla/estandar/estilos";
import { STAGES, formatDate } from "@/lib/reclutamiento/model";
import { Badge, Person } from "./RecruitmentUI";

const TARJETA = "flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-[13px] shadow-sm";
const SELECTOR =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-2 text-[13px] text-slate-700 outline-none focus:border-[#2563eb] disabled:bg-slate-50 md:h-9";
const movible = (c) => !c.readOnly && c.stage !== "hired";

function Tarjeta({ candidate, global, onOpen, onMove, handle }) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <button type="button" className="min-w-0 text-left" onClick={() => onOpen(candidate)}>
          <Person candidate={candidate} />
        </button>
        {handle}
      </div>
      {global && candidate.vacancyTitle ? <p className="m-0 truncate text-[13px] text-slate-600">{candidate.vacancyTitle}</p> : null}
      <div className="flex items-center justify-between gap-2">
        <span className={`text-[12px] tabular-nums ${SECUNDARIO}`}>
          {candidate.origin === "whatsapp" ? "WhatsApp · " : ""}
          {formatDate(candidate.lastActivity || candidate.submittedAt)}
        </span>
        <BotonAccion accion="ver" etiqueta={`Abrir ${candidate.name}`} onClick={() => onOpen(candidate)} />
      </div>
      {movible(candidate) ? (
        <select
          className={SELECTOR}
          aria-label={`Mover a ${candidate.name}`}
          value=""
          onChange={(event) => event.target.value && onMove(candidate, event.target.value)}
        >
          <option value="">Mover a…</option>
          {STAGES.filter((stage) => stage.id !== candidate.stage).map((stage) => (
            <option value={stage.id} key={stage.id}>
              {stage.id === "hired" ? "Contratar…" : stage.singular}
            </option>
          ))}
        </select>
      ) : candidate.readOnly ? (
        <p className={`m-0 text-[12px] ${SECUNDARIO}`}>Llegó por WhatsApp; ábrelo para iniciar su proceso.</p>
      ) : null}
    </>
  );
}

function TarjetaArrastrable(props) {
  const { candidate, marcada } = props;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: candidate.id, disabled: !movible(candidate) });
  return (
    <article
      ref={setNodeRef}
      className={`${TARJETA} ${isDragging ? "opacity-40" : ""} ${marcada === String(candidate.id) ? "!border-blue-300 !bg-blue-50/60" : ""}`}
      data-dragging={isDragging}
      data-tarjeta={candidate.id}
    >
      <Tarjeta
        {...props}
        handle={
          movible(candidate) ? (
            <button
              type="button"
              className="inline-grid h-8 w-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-600"
              {...attributes}
              {...listeners}
              aria-label={`Arrastrar a ${candidate.name}`}
            >
              <GripVertical className="h-4 w-4" />
            </button>
          ) : null
        }
      />
    </article>
  );
}

function Columna({ stage, candidates, total, ...props }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });
  return (
    <section
      ref={setNodeRef}
      className={`flex min-h-[285px] flex-col gap-2.5 rounded-2xl border p-3 transition-colors ${
        isOver ? "border-blue-300 bg-blue-50" : "border-slate-200 bg-slate-50"
      }`}
      data-over={isOver}
      data-columna={stage.id}
      aria-label={`Etapa ${stage.label}`}
    >
      <div className="flex items-center justify-between px-0.5 pb-1">
        <Badge stage={stage.id} />
        <strong className="text-[13px] font-bold tabular-nums text-slate-500">{total}</strong>
      </div>
      {candidates.length ? (
        candidates.map((candidate) => <TarjetaArrastrable key={candidate.id} candidate={candidate} {...props} />)
      ) : (
        <p className="m-0 px-2 py-8 text-center text-[13px] text-slate-400">
          {stage.id === "hired" ? "Las contrataciones completadas aparecen aquí." : "Sin candidatos en esta etapa."}
        </p>
      )}
    </section>
  );
}

// rows: la página del servidor; counts: totales por etapa (con todos los filtros salvo etapa); stages: etapas visibles.
export default function KanbanCandidatos({ rows, counts, stages, global, onOpen, onMove, marcada }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const visibles = STAGES.filter((stage) => !stages.length || stages.includes(stage.id));
  const [enCelular, setEnCelular] = useState(visibles[0]?.id || "new");
  const etapaCelular = visibles.some((stage) => stage.id === enCelular) ? enCelular : visibles[0]?.id;
  const props = { global, onOpen, onMove, marcada };
  const columnas = visibles.length || 1;
  return (
    <>
      <DndContext
        sensors={sensors}
        onDragEnd={({ active, over }) => {
          const candidate = rows.find((item) => String(item.id) === String(active.id));
          if (over && candidate && over.id !== candidate.stage) onMove(candidate, over.id);
        }}
      >
        <div
          className="hidden min-h-[340px] items-start gap-3 overflow-x-auto pb-3.5 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin] md:grid"
          style={{ gridTemplateColumns: `repeat(${columnas}, minmax(220px, 1fr))` }}
          aria-label="Tablero de candidatos"
          data-kanban=""
        >
          {visibles.map((stage) => (
            <Columna
              key={stage.id}
              stage={stage}
              total={counts[stage.id] ?? 0}
              candidates={rows.filter((candidate) => candidate.stage === stage.id)}
              {...props}
            />
          ))}
        </div>
      </DndContext>
      <div className="flex flex-col gap-3 md:hidden" data-kanban-celular="">
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-slate-700">
          Etapa a mostrar
          <select className={SELECTOR} value={etapaCelular} onChange={(event) => setEnCelular(event.target.value)}>
            {visibles.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.label} ({counts[stage.id] ?? 0})
              </option>
            ))}
          </select>
        </label>
        {rows
          .filter((candidate) => candidate.stage === etapaCelular)
          .map((candidate) => (
            <article
              key={candidate.id}
              data-tarjeta={candidate.id}
              className={`${TARJETA} ${marcada === String(candidate.id) ? "!border-blue-300 !bg-blue-50/60" : ""}`}
            >
              <Tarjeta candidate={candidate} {...props} />
            </article>
          ))}
        {!rows.some((candidate) => candidate.stage === etapaCelular) && (
          <p className="m-0 py-8 text-center text-[13px] text-slate-400">Sin candidatos en esta etapa.</p>
        )}
      </div>
    </>
  );
}
