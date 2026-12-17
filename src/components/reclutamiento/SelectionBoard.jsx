"use client";

// Proceso de selección (tablero por etapas). Estándar ADAMIA (docs/homologacion.md, 01/12/2026): fila de filtros sin
// tarjeta y tablero con columnas planas (gris claro) y tarjetas de 13 px; mismo arrastre, selector de etapa y vista
// de celular de antes.
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import { GripVertical, Users } from "lucide-react";
import { BotonAccion } from "@/components/tabla/estandar/Acciones";
import { FILA_FILTROS, SECUNDARIO } from "@/components/tabla/estandar/estilos";
import { STAGES, matches, formatDate } from "@/lib/reclutamiento/model";
import { Badge, Buscador, EmptyState, FilterTabs, FiltroSelect, Person } from "./RecruitmentUI";
import { useRecruitment } from "./RecruitmentContext";
import { DialogoDescartar } from "./ProcesoWhatsapp";
import { recordarFila, useRegresoLista } from "./useRegresoLista";

const TARJETA = "flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-[13px] shadow-sm";
const SELECTOR =
  "h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-[13px] text-slate-700 outline-none focus:border-[#2563eb] disabled:bg-slate-50";

function CandidateCard({ candidate, vacancy, onOpen, onMove, handle }) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <button type="button" className="min-w-0 text-left" onClick={() => onOpen(candidate.id)}>
          <Person candidate={candidate} />
        </button>
        {handle}
      </div>
      <p className="m-0 truncate text-[13px] text-slate-600">{vacancy?.title}</p>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-[12px] tabular-nums ${SECUNDARIO}`}>{formatDate(candidate.submittedAt)}</span>
        <BotonAccion accion="ver" etiqueta={`Abrir ${candidate.name}`} onClick={() => onOpen(candidate.id)} />
      </div>
      <select
        className={SELECTOR}
        aria-label={`Etapa de ${candidate.name}`}
        value={candidate.stage}
        disabled={candidate.stage === "hired"}
        onChange={(event) => onMove(candidate.id, event.target.value)}
      >
        {STAGES.map((stage) => (
          <option value={stage.id} key={stage.id}>
            {stage.id === "hired" && candidate.stage !== "hired"
              ? "Preparar contratación…"
              : stage.singular}
          </option>
        ))}
      </select>
    </>
  );
}
function DraggableCandidate(props) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: props.candidate.id,
    disabled: props.candidate.stage === "hired",
  });
  return (
    <article
      ref={setNodeRef}
      className={`${TARJETA} ${isDragging ? "opacity-40" : ""} ${props.marcada === String(props.candidate.id) ? "!border-blue-300 !bg-blue-50/60" : ""}`}
      data-dragging={isDragging}
      data-tarjeta={props.candidate.id}
    >
      <CandidateCard
        {...props}
        handle={
          props.candidate.stage !== "hired" ? (
            <button
              type="button"
              className="inline-grid h-8 w-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-600"
              {...attributes}
              {...listeners}
              aria-label={`Mover a ${props.candidate.name}`}
            >
              <GripVertical className="h-4 w-4" />
            </button>
          ) : null
        }
      />
    </article>
  );
}
function StageColumn({ stage, candidates, data, onOpen, onMove, marcada }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });
  return (
    <section
      ref={setNodeRef}
      className={`flex min-h-[285px] flex-col gap-2.5 rounded-2xl border p-3 transition-colors ${
        isOver ? "border-blue-300 bg-blue-50" : "border-slate-200 bg-slate-50"
      }`}
      data-over={isOver}
      aria-label={`Etapa ${stage.label}`}
    >
      <div className="flex items-center justify-between px-0.5 pb-1">
        <Badge stage={stage.id} />
        <strong className="text-[13px] font-bold tabular-nums text-slate-500">{candidates.length}</strong>
      </div>
      {candidates.length ? (
        candidates.map((candidate) => (
          <DraggableCandidate
            key={candidate.id}
            candidate={candidate}
            vacancy={data.vacancies.find((item) => item.id === candidate.vacancyId)}
            onOpen={onOpen}
            onMove={onMove}
            marcada={marcada}
          />
        ))
      ) : (
        <p className="m-0 px-2 py-8 text-center text-[13px] text-slate-400">
          {stage.id === "hired"
            ? "Las contrataciones completadas aparecen aquí."
            : "Sin candidatos en esta etapa."}
        </p>
      )}
    </section>
  );
}
export default function SelectionBoard() {
  const { data, openCandidate, changeStage, success } = useRecruitment();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = useState(() => (params.get("q") || "").slice(0, 80));
  const [vacancyId, setVacancyId] = useState(params.get("vacante") || "all");
  const [mobileStage, setMobileStage] = useState("all");
  // Regla 1: búsqueda y vacante en la dirección, para volver del expediente igual.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (query) p.set("q", query);
    else p.delete("q");
    if (vacancyId !== "all") p.set("vacante", vacancyId);
    else p.delete("vacante");
    const q = p.toString();
    if (q !== window.location.search.slice(1)) router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  }, [query, vacancyId, pathname, router]);
  const marcada = useRegresoLista(data.candidates.length > 0, "data-tarjeta");
  const abrir = (id, tab) => {
    recordarFila(id);
    openCandidate(id, tab);
  };
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const candidates = data.candidates.filter(
    (candidate) =>
      (vacancyId === "all" || candidate.vacancyId === vacancyId) &&
      matches(
        `${candidate.name} ${candidate.email} ${
          data.vacancies.find((item) => item.id === candidate.vacancyId)?.title
        }`,
        query
      )
  );
  // Los candidatos de WhatsApp siguen su proceso en la bandeja; aquí solo las postulaciones de la página.
  const [descartar, setDescartar] = useState(null);
  const confirmarDescarte = async (motivo) => {
    const ok = await changeStage(descartar.id, "rejected", { motivo });
    if (ok) success(`${descartar.name}: Descartado.`);
    return ok;
  };
  const move = async (id, stage) => {
    const candidate = data.candidates.find((item) => item.id === id);
    if (!candidate || candidate.stage === stage || candidate.stage === "hired") return;
    if (stage === "hired") {
      abrir(id, "hiring");
      return;
    }
    // Descartar pide confirmación y motivo (opcional), igual que en la ficha; cancelar deja la tarjeta donde estaba.
    if (stage === "rejected") {
      setDescartar(candidate);
      return;
    }
    const label = STAGES.find((item) => item.id === stage)?.singular;
    if (label && (await changeStage(id, stage))) success(`${candidate.name}: ${label}.`);
  };
  const cardProps = (candidate) => ({
    candidate,
    vacancy: data.vacancies.find((item) => item.id === candidate.vacancyId),
    onOpen: abrir,
    onMove: move,
  });
  // Si el filtro de la URL apunta a una vacante que no existe, el select muestra «Todas las vacantes».
  const vacancyValue = vacancyId === "all" || data.vacancies.some((item) => item.id === vacancyId) ? vacancyId : "all";
  return (
    <div className="space-y-5" data-vista="seleccion">
      <div role="search" aria-label="Filtros de selección" className={FILA_FILTROS}>
        <Buscador
          value={query}
          onChange={setQuery}
          label="Buscar en selección"
          placeholder="Buscar candidato o vacante…"
        />
        <FiltroSelect
          label="Vacante de selección"
          value={vacancyValue}
          activo={vacancyId !== "all"}
          onChange={setVacancyId}
          opciones={[
            { id: "all", texto: "Todas las vacantes" },
            ...data.vacancies.map((item) => ({ id: item.id, texto: item.title })),
          ]}
        />
        <span className="text-[13px] tabular-nums text-slate-500">{candidates.length} candidatos</span>
      </div>
      <p className="m-0 text-[13px] text-slate-500">
        Mueve los perfiles entre etapas o usa el selector de cada tarjeta. Para contratar, se abre
        la revisión de ingreso antes de completar el proceso.
      </p>
      {!candidates.length ? (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <EmptyState
            icon={Users}
            title="Sin candidatos con estos filtros"
            description="Prueba con otro nombre o selecciona otra vacante."
          />
        </div>
      ) : (
        <>
          <DndContext
            sensors={sensors}
            onDragEnd={({ active, over }) => {
              if (over) move(active.id, over.id);
            }}
          >
            <div
              className="hidden min-h-[340px] grid-cols-[repeat(6,minmax(235px,1fr))] items-start gap-3.5 overflow-x-auto pb-3.5 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin] md:grid"
              aria-label="Tablero de selección"
            >
              {STAGES.map((stage) => (
                <StageColumn
                  key={stage.id}
                  stage={stage}
                  candidates={candidates.filter((candidate) => candidate.stage === stage.id)}
                  data={data}
                  onOpen={abrir}
                  marcada={marcada}
                  onMove={move}
                />
              ))}
            </div>
          </DndContext>
          <div className="flex flex-col gap-3 md:hidden">
            <FilterTabs
              label="Etapa de selección móvil"
              value={mobileStage}
              onChange={setMobileStage}
              items={[
                { id: "all", label: "Todos", count: candidates.length },
                ...STAGES.map((stage) => ({
                  ...stage,
                  count: candidates.filter((candidate) => candidate.stage === stage.id).length,
                })),
              ]}
            />
            {candidates
              .filter((candidate) => mobileStage === "all" || candidate.stage === mobileStage)
              .map((candidate) => (
                <article
                  key={candidate.id}
                  data-tarjeta={candidate.id}
                  className={`${TARJETA} ${marcada === String(candidate.id) ? "!border-blue-300 !bg-blue-50/60" : ""}`}
                >
                  <Badge stage={candidate.stage} />
                  <CandidateCard {...cardProps(candidate)} />
                </article>
              ))}
            {!candidates.some(
              (candidate) => mobileStage === "all" || candidate.stage === mobileStage
            ) && <p className="m-0 py-8 text-center text-[13px] text-slate-400">No hay candidatos en esta etapa.</p>}
          </div>
        </>
      )}
      {descartar ? (
        <DialogoDescartar
          name={descartar.name}
          whatsapp={descartar.origin === "whatsapp"}
          onClose={() => setDescartar(null)}
          onConfirm={confirmarDescarte}
        />
      ) : null}
    </div>
  );
}
