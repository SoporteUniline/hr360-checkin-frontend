"use client";
import { useEffect, useState } from "react";
import { useEvaluations, useEvaluationQuery } from "./EvaluationContext";
import { normalizeTemplate } from "@/lib/evaluaciones/api.mjs";
import { EvidenciaEvaluacion, BorradorIa } from "./InsightViews";
import {
  Heading,
  Panel,
  Field,
  Input,
  Textarea,
  Badge,
  Progress,
  Empty,
  Notice,
  Errors,
  Confirm,
  Person,
  QueryState,
  PILA,
  OPCION,
  RENGLON,
  ENLACE,
  EDITOR,
  LATERAL,
  FormularioEv,
} from "./ui";
import { BarraAccionesFormulario } from "@/components/formulario";
import {
  PERSPECTIVES,
  progress,
  questions,
  validateAnswers,
  dateText,
} from "@/lib/evaluaciones/model.mjs";
export function useUnsavedGuard(dirty) {
  useEffect(() => {
    if (!dirty) return;
    const unload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const click = (e) => {
      const target = e.target.closest(
        'a[href], [data-slot="sidebar-menu-button"]'
      );
      if (
        target &&
        !target.hasAttribute("download") &&
        !window.confirm(
          "Tienes cambios sin guardar. ¿Quieres salir de esta pantalla?"
        )
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const internal = (e) => {
      if (
        !window.confirm(
          "Tienes cambios sin guardar. ¿Quieres cambiar de perfil?"
        )
      )
        e.preventDefault();
    };
    window.addEventListener("evaluation-before-navigate", internal);
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("evaluation-before-navigate", internal);
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
}
export function AnswerControl({
  question: q,
  scale,
  value,
  onChange,
  disabled = false,
}) {
  if (q.type === "scale")
    return (
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2" role="group" aria-label={q.text}>
        {scale.map((s) => (
          <button
            type="button"
            key={s.value}
            aria-pressed={Number(value) === s.value}
            aria-label={`${q.text}: ${s.value}, ${s.label}`}
            title={s.description}
            disabled={disabled}
            onClick={() => onChange(s.value)}
            className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-1 py-2 text-slate-700 transition-colors hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] disabled:cursor-default disabled:opacity-60 aria-pressed:border-[#2563eb] aria-pressed:bg-blue-50 aria-pressed:text-[#2563eb] aria-pressed:shadow-[inset_0_0_0_1px_#2563eb]"
          >
            <b className="text-[15px] font-bold tabular-nums">{s.value}</b>
            <span className="text-center text-[12px] leading-tight text-slate-500">{s.label}</span>
          </button>
        ))}
      </div>
    );
  if (q.type === "text")
    return (
      <Textarea
        label={q.text}
        value={value ?? ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Escribe tu respuesta…"
      />
    );
  if (q.type === "number")
    return (
      <Input
        type="number"
        step="any"
        min={q.min}
        max={q.max}
        label={`${q.text} (${q.min} a ${q.max})`}
        placeholder={`${q.min} a ${q.max}`}
        value={value ?? ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  const options =
    q.type === "boolean"
      ? [
          { id: true, label: "Sí" },
          { id: false, label: "No" },
        ]
      : q.options;
  return (
    <div role="radiogroup" aria-label={q.text}>
      {options.map((o) => (
        <label className={OPCION} key={String(o.id)}>
          <input
            type="radio"
            name={q.id}
            checked={value === o.id}
            onChange={() => onChange(o.id)}
            disabled={disabled}
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}
export function ResponseView({ id }) {
  const query = useEvaluationQuery(`/assignments/${id}`);
  return (
    <QueryState query={query}>
      {query.data && (
        <ResponseEditor
          key={`${id}:${query.data.revision}`}
          id={id}
          assignment={{
            ...query.data,
            template: normalizeTemplate(query.data.template),
          }}
        />
      )}
    </QueryState>
  );
}
function ResponseEditor({ id, assignment }) {
  const { api, perform, busy, navigate } = useEvaluations();
  const [answers, setAnswers] = useState(assignment?.answers || {}),
    [comment, setComment] = useState(assignment?.comment || ""),
    [privateNote, setPrivateNote] = useState(assignment?.privateNote || ""),
    [categoryComments, setCategoryComments] = useState(
      assignment?.categoryComments || {}
    ),
    [section, setSection] = useState(0),
    [dirty, setDirty] = useState(false),
    [errors, setErrors] = useState([]),
    [confirm, setConfirm] = useState(false);
  useUnsavedGuard(dirty);
  const campaign = assignment.campaign || {
    name: assignment.campaignName,
    periodStart: assignment.periodStart,
    periodEnd: assignment.periodEnd,
    dueOn: assignment.dueOn,
  };
  const person = assignment.subject || {
    name: assignment.subjectName || "Colaborador",
    area: assignment.area,
    position: assignment.position,
  };
  const template = assignment.template;
  const flags = assignment.capabilities || {};
  const sent = assignment.status === "submitted",
    category = template.categories[section],
    count = progress({ ...assignment, answers });
  if (!category)
    return <Empty title="La plantilla no tiene preguntas disponibles" />;
  const locked =
    sent || !(flags.canEdit ?? flags.canRespond ?? flags.canSaveDraft ?? false);
  const save = async (submit) => {
    const issues = validateAnswers(template, answers, submit);
    setErrors(issues);
    if (issues.length) {
      setConfirm(false);
      const first = template.categories.findIndex(
        (c) =>
          validateAnswers({ ...template, categories: [c] }, answers, submit)
            .length
      );
      if (first >= 0) setSection(first);
      return;
    }
    if (
      await perform(
        () =>
          api.mutate(
            submit ? "POST" : "PUT",
            `/assignments/${id}/${submit ? "submit" : "draft"}`,
            {
              answers: Object.fromEntries(
                Object.entries(answers).map(([key, value]) => {
                  const q = questions(template).find(
                    (q) => String(q.id) === key
                  );
                  return [
                    key,
                    q?.type === "number" && value !== "" && value != null
                      ? Number(value)
                      : value,
                  ];
                })
              ),
              comment,
              privateNote,
              categoryComments,
            },
            { version: assignment.revision, idempotent: submit }
          ),
        submit ? "Evaluación enviada" : "Borrador guardado"
      )
    ) {
      setDirty(false);
      setConfirm(false);
      if (submit) navigate("mis-pendientes");
    }
  };
  return (
    <>
      <Heading
        title={
          sent
            ? "Evaluación completada"
            : `Evaluar a ${(person.name || "Colaborador").split(" ")[0]}`
        }
        description={campaign.name}
        back="mis-pendientes"
        actions={
          <Badge tone="blue">{PERSPECTIVES[assignment.perspective]}</Badge>
        }
      />
      {/* (01/12/2026, homologación) Estándar de editar: secciones planas a la izquierda, guía a la derecha y la barra
          de Anterior / Guardar borrador / Siguiente o Enviar pegada abajo (BarraAccionesFormulario). */}
      {/* (01/12/2026, homologación, parte 3) Campos en línea del estándar; en celular quedan de 44 px (lo responde el
          colaborador). */}
      <FormularioEv movil44 className={EDITOR}>
        <div className={PILA}>
          <Panel>
            <div className={PILA}>
              <Person person={person} />
              <div className={`${RENGLON} flex-wrap py-0 text-slate-500`}>
                <span>
                  {dateText(campaign.periodStart)} —{" "}
                  {dateText(campaign.periodEnd)}
                </span>
                <span>Fecha límite: {dateText(campaign.dueOn)}</span>
              </div>
              <Progress
                value={(count.answered / count.total) * 100}
                label={`${count.answered} de ${count.total} preguntas respondidas`}
              />
            </div>
          </Panel>
          {sent && (
            <Notice tone="green">
              Enviada el {dateText(assignment.submittedAt)}. Las respuestas
              quedan cerradas.
            </Notice>
          )}
          {!sent && locked && (
            <Notice tone="amber">
              La campaña está fuera de su periodo de respuesta. Puedes consultar
              el borrador, pero no modificarlo.
            </Notice>
          )}
          <Errors errors={errors} />
          <Panel
            title={`${section + 1}. ${category.name}`}
            description="Selecciona la respuesta que mejor describa el desempeño observado."
            actions={<Badge>{category.weight}%</Badge>}
          >
            <div className="flex flex-col">
              {category.questions.map((q, i) => (
                <div className="border-b border-slate-100 py-4 first:pt-1" key={q.id}>
                  <div className="mb-3 text-[13px] font-semibold leading-relaxed text-slate-800">
                    {i + 1}. {q.text}
                    {q.required && <span className="text-red-600"> *</span>}
                  </div>
                  <AnswerControl
                    question={q}
                    scale={template.scale}
                    value={answers[q.id]}
                    disabled={locked || busy}
                    onChange={(value) => {
                      setAnswers({ ...answers, [q.id]: value });
                      setDirty(true);
                    }}
                  />
                  {!q.required && (
                    <button
                      type="button"
                      className={`${ENLACE} mt-2 text-[13px]`}
                      disabled={locked || busy}
                      onClick={() => {
                        const next = { ...answers };
                        delete next[q.id];
                        setAnswers(next);
                        setDirty(true);
                      }}
                    >
                      Limpiar respuesta opcional
                    </button>
                  )}
                </div>
              ))}
              <div className="pt-4">
                <Field label="Comentarios de esta categoría (opcional)">
                  <Textarea
                    label="Comentarios de categoría"
                    value={categoryComments[category.id] || ""}
                    disabled={locked || busy}
                    onChange={(e) => {
                      setCategoryComments({
                        ...categoryComments,
                        [category.id]: e.target.value,
                      });
                      setDirty(true);
                    }}
                  />
                </Field>
              </div>
            </div>
          </Panel>
          {section === template.categories.length - 1 && (
            <Panel title="Comentarios finales">
              <div className={PILA}>
                <Field
                  label="Fortalezas y oportunidades de mejora"
                  hint="RH podrá compartir este comentario según los permisos de la campaña."
                >
                  <Textarea
                    label="Comentarios finales"
                    value={comment}
                    disabled={locked || busy}
                    onChange={(e) => {
                      setComment(e.target.value);
                      setDirty(true);
                    }}
                  />
                </Field>
                <Field
                  label="Nota privada para RH"
                  hint="Esta nota no se publica en el resultado del colaborador."
                >
                  <Textarea
                    label="Nota privada para RH"
                    value={privateNote}
                    disabled={locked || busy}
                    onChange={(e) => {
                      setPrivateNote(e.target.value);
                      setDirty(true);
                    }}
                  />
                </Field>
              </div>
            </Panel>
          )}
        </div>
        <aside className={LATERAL}>
          <EvidenciaEvaluacion assignment={assignment} />
          <BorradorIa
            assignment={assignment}
            answers={answers}
            locked={locked}
            onApply={(siguientes, comentario) => {
              setAnswers(siguientes);
              if (comentario && !comment.trim()) setComment(comentario);
              setDirty(true);
            }}
          />
          <Panel title="Secciones">
            <div className="flex flex-col">
              {template.categories.map((c, i) => {
                const amount = questions({
                  ...template,
                  categories: [c],
                }).filter(
                  (q) => answers[q.id] !== undefined && answers[q.id] !== ""
                ).length;
                return (
                  <button
                    type="button"
                    key={c.id}
                    className={`${RENGLON} rounded-lg px-2 text-left hover:bg-slate-50 ${
                      section === i ? "bg-blue-50 font-semibold text-[#2563eb]" : "text-slate-700"
                    }`}
                    onClick={() => setSection(i)}
                    aria-current={section === i ? "step" : undefined}
                  >
                    <span>
                      {i + 1}. {c.name}
                    </span>
                    <small className="text-[13px] tabular-nums text-slate-500">
                      {amount}/{c.questions.length}
                    </small>
                  </button>
                );
              })}
            </div>
          </Panel>
          <Panel title="Guía de calificación">
            <div className="flex flex-col gap-2.5 text-[13px]">
              {template.scale.map((s) => (
                <div key={s.value}>
                  <strong className="font-semibold text-slate-800">
                    {s.value} · {s.label}
                  </strong>
                  <p className="m-0 text-slate-500">{s.description}</p>
                </div>
              ))}
            </div>
          </Panel>
          {["peer", "ascending"].includes(assignment.perspective) && (
            <small className="text-[13px] text-slate-500">
              Los resultados de esta perspectiva se muestran conforme a la regla
              de confidencialidad de la campaña.
            </small>
          )}
        </aside>
      </FormularioEv>
      <BarraAccionesFormulario
        className="-mx-4 lg:-mx-8 print:hidden"
        aviso={
          <span className={dirty ? "font-medium text-amber-700" : undefined}>
            {dirty
              ? "Tienes cambios sin guardar. Guarda el borrador antes de salir."
              : sent
              ? "Evaluación enviada."
              : "Puedes guardar un borrador y continuar después."}
          </span>
        }
        atras={{
          texto: "Anterior",
          deshabilitado: section === 0,
          onClick: () => setSection(section - 1),
        }}
        cancelar={
          !locked
            ? { texto: "Guardar borrador", clave: "borrador", deshabilitado: busy, onClick: () => save(false) }
            : null
        }
        principal={
          section < template.categories.length - 1
            ? { texto: "Siguiente sección", clave: "siguiente", flecha: true, onClick: () => setSection(section + 1) }
            : !locked
            ? {
                texto: "Enviar evaluación",
                clave: "enviar",
                deshabilitado: busy || flags.canSubmit === false,
                onClick: () => {
                  const issues = validateAnswers(template, answers, true);
                  setErrors(issues);
                  if (!issues.length) setConfirm(true);
                },
              }
            : null
        }
      />
      <Confirm
        open={confirm}
        onOpenChange={setConfirm}
        title="Enviar evaluación"
        description="Revisa tus respuestas. Después de enviarla no podrás modificarlas."
        action="Confirmar envío"
        onConfirm={() => save(true)}
      />
    </>
  );
}
