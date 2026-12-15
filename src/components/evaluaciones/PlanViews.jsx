"use client";
import { useState, useEffect } from "react";
import { useEvaluations, useEvaluationQuery } from "./EvaluationContext";
import {
  Panel,
  Field,
  Input,
  Select,
  Textarea,
  Button,
  Status,
  DataTable,
  Notice,
  Modal,
  QueryState,
  ExportButton,
  PILA,
  FILTROS,
  SELECT_FILTRO,
  ENLACE,
} from "./ui";
import { TrendingUp } from "lucide-react";
import { dateText } from "@/lib/evaluaciones/model.mjs";
import { ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";
// Planes de una persona en una campaña; se ven dentro del resultado de la persona (desde la campaña o
// desde «Mis resultados»).
export function PlanList({ campaignId, subjectId, borrador = null }) {
  const { api, perform, busy, actor } = useEvaluations();
  const [page, setPage] = useState(1),
    [limit, setLimit] = useState(10),
    [status, setStatus] = useState(""),
    [editing, setEditing] = useState(null),
    [mode, setMode] = useState("create");
  const query = useEvaluationQuery("/plans", {
    campaignId,
    subjectId,
    status,
    page,
    pageSize: limit,
  });
  const canManage = ["hr", "manager"].includes(actor.role);
  // (26/11/2026) Acción sugerida por Adamia AI: abre el formulario de plan nuevo ya llenado (la persona lo guarda).
  useEffect(() => {
    if (!borrador || !canManage) return;
    setMode("create");
    setEditing({
      title: "",
      successMeasure: "",
      campaignId: campaignId || "",
      subjectId: subjectId || "",
      ownerId: subjectId || "",
      dueOn: "",
      ...borrador,
    });
  }, [borrador, canManage, campaignId, subjectId]);
  const open = async (id, nextMode) => {
    const p = await perform(() => api.get(`/plans/${id}`).then((r) => r.data));
    if (p) {
      setMode(nextMode);
      setEditing(p);
    }
  };
  return (
    <>
      <Panel
        title="Seguimiento"
        description="Planes de acción de esta persona y sus avances."
        actions={
          canManage && (
            <Button
              onClick={() => {
                setMode("create");
                setEditing({
                  title: "",
                  successMeasure: "",
                  campaignId: campaignId || "",
                  subjectId: subjectId || "",
                  ownerId: subjectId || "",
                  dueOn: "",
                });
              }}
            >
              Nuevo plan
            </Button>
          )
        }
      >
        <div role="search" aria-label="Filtros de planes" className={FILTROS}>
          <Select
            label="Estado del plan"
            className={SELECT_FILTRO}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos</option>
            <option value="pending">Pendiente</option>
            <option value="in_progress">En proceso</option>
            <option value="completed">Completado</option>
          </Select>
        </div>
        <QueryState query={query}>
          <DataTable
            etiqueta="Planes de acción"
            query={query}
            page={page}
            setPage={setPage}
            limit={limit}
            setLimit={(n) => {
              setLimit(n);
              setPage(1);
            }}
            izquierda={
              canManage && (
                <ExportButton
                  kind="plans"
                  filters={{
                    ...(campaignId ? { campaignId: Number(campaignId) } : {}),
                    ...(subjectId ? { subjectId: Number(subjectId) } : {}),
                    ...(status ? { status } : {}),
                  }}
                />
              )
            }
            rows={query.data || []}
            columns={[
              { key: "title", label: "Acción" },
              { key: "subjectName", label: "Colaborador" },
              { key: "ownerName", label: "Responsable" },
              {
                key: "dueOn",
                label: "Compromiso",
                render: (p) => dateText(p.dueOn),
              },
              {
                key: "status",
                label: "Estado",
                render: (p) => <Status value={p.status} />,
              },
            ]}
            acciones={(p) => [
              { accion: "historial", etiqueta: "Ver avances", disabled: busy, onClick: () => open(p.id, "read") },
              actor.role !== "direction" && {
                accion: "avance",
                etiqueta: "Registrar avance",
                Icono: TrendingUp,
                disabled: busy,
                onClick: () => open(p.id, "progress"),
              },
              canManage && { accion: "editar", disabled: busy, onClick: () => open(p.id, "edit") },
            ]}
          />
        </QueryState>
      </Panel>
      {editing && (
        <PlanEditor
          key={`${mode}:${editing.id || "new"}`}
          initial={editing}
          mode={mode}
          close={() => setEditing(null)}
        />
      )}
    </>
  );
}
function PlanEditor({ initial, mode, close }) {
  const { api, perform, busy, capabilities } = useEvaluations();
  const [form, setForm] = useState(initial),
    [note, setNote] = useState(""),
    [evidence, setEvidence] = useState([]),
    [url, setUrl] = useState(""),
    [title, setTitle] = useState(""),
    [error, setError] = useState(""),
    [options, setOptions] = useState({ people: [], campaigns: [] });
  const editable = ["create", "edit"].includes(mode);
  useEffect(() => {
    if (!editable) return;
    const controller = new AbortController();
    Promise.all([
      api.all("/people", {}, controller.signal),
      mode === "create"
        ? capabilities.scopes.includes("campaigns")
          ? api.all("/campaigns", {}, controller.signal)
          : initial.campaignId
          ? Promise.resolve([
              {
                id: initial.campaignId,
                name: initial.campaignName || `Campaña ${initial.campaignId}`,
                status: "active",
              },
            ])
          : api.all("/team", {}, controller.signal).then((rows) => [
              ...new Map(
                rows
                  .filter((r) => r.campaignId)
                  .map((r) => [
                    r.campaignId,
                    {
                      id: r.campaignId,
                      name: r.campaignName || r.campaign?.name,
                      status: "active",
                    },
                  ])
              ).values(),
            ])
        : Promise.resolve([]),
    ])
      .then(([people, campaigns]) => {
        if (!controller.signal.aborted) setOptions({ people: ordenarEmpleados(people, (p) => p.name), campaigns }); // personas A→Z
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [
    api,
    editable,
    mode,
    capabilities.scopes,
    initial.campaignId,
    initial.campaignName,
  ]);
  function change(patch) {
    setForm((f) => ({ ...f, ...patch }));
  }
  async function save() {
    const result = await perform(() => {
      if (mode === "progress")
        return api.mutate(
          "POST",
          `/plans/${form.id}/updates`,
          { status: form.status, note, evidence },
          { version: form.revision }
        );
      const body = {
        title: form.title,
        successMeasure: form.successMeasure,
        dueOn: form.dueOn,
        ownerId: Number(form.ownerId),
      };
      if (mode === "create")
        return api.mutate("POST", "/plans", {
          ...body,
          campaignId: Number(form.campaignId),
          subjectId: Number(form.subjectId),
        });
      return api.mutate("PATCH", `/plans/${form.id}`, body, {
        version: form.revision,
      });
    }, "Plan de desarrollo guardado");
    if (result) close();
  }
  function addEvidence() {
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol) || !title.trim())
        throw new Error();
      setEvidence((v) => [
        ...v,
        { title: title.trim(), externalUrl: parsed.href },
      ]);
      setTitle("");
      setUrl("");
      setError("");
    } catch {
      setError("Escribe un título y un enlace http:// o https:// válido.");
    }
  }
  return (
    <Modal
      open
      onOpenChange={close}
      title={
        {
          create: "Nuevo plan",
          edit: "Editar plan",
          progress: "Registrar avance",
          read: "Historial de avances",
        }[mode]
      }
      description="Los avances se conservan como registros independientes."
      footer={
        mode !== "read" && (
          <Button
            disabled={
              busy ||
              (editable &&
                (!form.title.trim() ||
                  !form.ownerId ||
                  !form.dueOn ||
                  !form.subjectId ||
                  !form.campaignId))
            }
            onClick={save}
          >
            Guardar
          </Button>
        )
      }
    >
      <div className={PILA}>
        {error && <Notice tone="red">{error}</Notice>}
        {editable ? (
          <>
            {mode === "create" && (
              <>
                <Field label="Campaña">
                  <Select
                    value={form.campaignId}
                    onChange={(e) => change({ campaignId: e.target.value })}
                  >
                    <option value="">Selecciona una campaña</option>
                    {options.campaigns
                      .filter((c) => c.status !== "draft")
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </Select>
                </Field>
                <Field label="Colaborador">
                  <Select
                    value={form.subjectId}
                    onChange={(e) =>
                      change({
                        subjectId: e.target.value,
                        ownerId: e.target.value,
                      })
                    }
                  >
                    <option value="">Selecciona un colaborador</option>
                    {options.people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </>
            )}
            <Field label="Acción">
              <Input
                maxLength={250}
                value={form.title}
                onChange={(e) => change({ title: e.target.value })}
              />
            </Field>
            <Field label="Criterio de cumplimiento">
              <Textarea
                maxLength={2000}
                value={form.successMeasure}
                onChange={(e) => change({ successMeasure: e.target.value })}
              />
            </Field>
            <Field label="Responsable">
              <Select
                value={form.ownerId}
                onChange={(e) => change({ ownerId: e.target.value })}
              >
                <option value="">Selecciona responsable</option>
                {options.people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Fecha compromiso">
              <Input
                type="date"
                value={form.dueOn}
                onChange={(e) => change({ dueOn: e.target.value })}
              />
            </Field>
          </>
        ) : (
          <>
            <h3 className="m-0 text-[15px] font-bold text-slate-900">{form.title}</h3>
            <p className="m-0 text-[13px] text-slate-600">{form.successMeasure}</p>
            {mode === "progress" && (
              <>
                <Field label="Estado">
                  <Select
                    value={form.status}
                    onChange={(e) => change({ status: e.target.value })}
                  >
                    <option value="pending">Pendiente</option>
                    <option value="in_progress">En proceso</option>
                    <option value="completed">Completado</option>
                  </Select>
                </Field>
                <Field label="Avance">
                  <Textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </Field>
                <Field label="Título de evidencia">
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </Field>
                <Field label="Enlace de evidencia">
                  <Input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                </Field>
                <Button
                  variant="outline"
                  className="self-start"
                  disabled={evidence.length >= 10}
                  onClick={addEvidence}
                >
                  Agregar enlace ({evidence.length}/10)
                </Button>
                {evidence.map((e, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 text-[13px]">
                    <a
                      className={ENLACE}
                      href={e.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {e.title}
                    </a>
                    <Button
                      variant="ghost"
                      onClick={() =>
                        setEvidence((v) => v.filter((_, n) => n !== i))
                      }
                    >
                      Quitar
                    </Button>
                  </div>
                ))}
              </>
            )}
            {(form.updates || []).map((u, i) => (
              <Panel key={u.id ?? i} title={dateText(u.createdAt || u.at)}>
                <div className="flex flex-col items-start gap-1.5 text-[13px] text-slate-700 [&_p]:m-0">
                  <Status value={u.status} />
                  <p>{u.note}</p>
                  {(u.evidence || []).map(
                    (e, n) =>
                      /^https?:\/\//i.test(e.externalUrl) && (
                        <p key={n}>
                          <a
                            className={ENLACE}
                            href={e.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {e.title}
                          </a>
                        </p>
                      )
                  )}
                </div>
              </Panel>
            ))}
          </>
        )}
      </div>
    </Modal>
  );
}
