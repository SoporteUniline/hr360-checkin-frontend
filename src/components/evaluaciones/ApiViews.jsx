"use client";
// (01/12/2026, homologación ADAMIA; docs/homologacion.md) Listas con el estándar de listas (EncabezadoPagina → cifras →
// fila de filtros → tabla con BarraTabla arriba y AccionesFila) y la campaña con el estándar de fichas
// (EncabezadoFicha → FranjaDatos → secciones planas). Las llamadas a la API, permisos y diálogos no cambian.
import { useState } from "react";
import { Archive, ArchiveRestore, BellRing, CalendarPlus, Check, Lock, Rocket } from "lucide-react";
import { useEvaluations, useEvaluationQuery } from "./EvaluationContext";
import {
  Heading,
  Panel,
  Button,
  ActionLink,
  DataTable,
  SearchInput,
  Select,
  Status,
  Field,
  Input,
  Textarea,
  Modal,
  Confirm,
  QueryState,
  FILTROS,
  SELECT_FILTRO,
  estadoFicha,
} from "./ui";
import {
  PRESETS,
  PERSPECTIVES,
  dateText,
  scoreText,
} from "@/lib/evaluaciones/model.mjs";
import { filasCampana, pasosCampana } from "@/lib/evaluaciones/avance.mjs";
import { EncabezadoFicha, FranjaDatos } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { Indicadores } from "./Indicadores";
import { TableroCampania, AvisoPrivacidad } from "./InsightViews";
import { GaleriaPlantillas } from "./GaleriaPlantillas";
// Paginación del servidor con 10 / 50 / 100 registros (BarraTabla); al cambiar un filtro se vuelve a la página 1.
function usePaginas() {
  const [page, setPage] = useState(1),
    [limit, setLimit] = useState(10);
  return { page, setPage, limit, setLimit: (n) => { setLimit(n); setPage(1); } };
}
// El servidor manda archivedAt (fecha o null) en la lista de plantillas; `archived` queda por compatibilidad.
const archivada = (t) => t?.archived ?? !!t?.archivedAt;
export function Templates() {
  const { api, perform, busy, navigate, capabilities, href } = useEvaluations();
  const [q, setQ] = useState(""),
    [archived, setArchived] = useState("active"),
    [confirm, setConfirm] = useState(null);
  const paginas = usePaginas(),
    { page, setPage, limit } = paginas;
  const query = useEvaluationQuery("/templates", {
    q,
    archived,
    page,
    pageSize: limit,
  });
  const change = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const manage = capabilities.flags?.canManageTemplates;
  async function action(t, duplicate) {
    const result = await perform(
      async () => {
        const detail = (await api.get(`/templates/${t.id}`)).data;
        return api.mutate(
          duplicate ? "POST" : "PATCH",
          `/templates/${t.id}/${duplicate ? "duplicate" : "archive"}`,
          duplicate ? {} : { archived: !archivada(t) },
          { version: detail.revision }
        );
      },
      duplicate ? "Plantilla duplicada" : "Plantilla actualizada"
    );
    if (result) {
      setConfirm(null);
      if (duplicate) navigate(`plantillas/${result.id}`);
    }
  }
  return (
    <>
      <Heading
        title="Plantillas de evaluación"
        description="Elige una plantilla lista (se puede editar todo) o crea la tuya. Después decides a quién evaluar en cada evaluación."
        actions={
          manage && (
            <ActionLink to="plantillas/nueva" primary>
              Crear la mía
            </ActionLink>
          )
        }
      />
      <GaleriaPlantillas />
      <Panel
        title="Tus plantillas"
        description="Las que usaste o creaste; las evaluaciones ya iniciadas conservan su versión."
        data-ev-tus-plantillas
      >
        <div role="search" aria-label="Filtros de plantillas" className={FILTROS}>
          <SearchInput
            value={q}
            onChange={change(setQ)}
            placeholder="Buscar plantilla…"
          />
          <Select
            label="Estado de plantillas"
            className={SELECT_FILTRO}
            value={archived}
            onChange={(e) => change(setArchived)(e.target.value)}
          >
            <option value="active">Disponibles</option>
            <option value="archived">Archivadas</option>
            <option value="all">Todas</option>
          </Select>
        </div>
        <QueryState query={query}>
          {/* (15/12/2026) Tipo y Quién evalúa no se guardan en la plantilla de la empresa (se eligen en cada
              evaluación), por eso la tabla muestra Preguntas y Versión. */}
          <DataTable
            etiqueta="Tus plantillas"
            query={query}
            {...paginas}
            rows={query.data || []}
            empty="Todavía no tienes plantillas: usa una profesional o crea la tuya."
            columns={[
              { key: "name", label: "Plantilla" },
              { key: "questions", label: "Preguntas" },
              { key: "version", label: "Versión", render: (t) => t.currentVersion ?? t.version ?? "—" },
            ]}
            acciones={(t) =>
              manage
                ? [
                    { accion: "editar", href: href(`plantillas/${t.id}`) },
                    { accion: "duplicar", disabled: busy, onClick: () => action(t, true) },
                    {
                      accion: archivada(t) ? "restaurar" : "archivar",
                      etiqueta: archivada(t) ? "Restaurar" : "Archivar",
                      Icono: archivada(t) ? ArchiveRestore : Archive,
                      disabled: busy,
                      onClick: () => setConfirm(t),
                    },
                  ]
                : []
            }
          />
        </QueryState>
      </Panel>
      <Confirm
        open={!!confirm}
        onOpenChange={() => setConfirm(null)}
        title={archivada(confirm) ? "Restaurar plantilla" : "Archivar plantilla"}
        description="Las campañas existentes conservarán su versión."
        onConfirm={() => action(confirm, false)}
      />
    </>
  );
}
const ESTADOS_CAMPANA = {
  draft: "Borrador",
  scheduled: "Programada",
  active: "Activa",
  overdue: "Vencida",
  closed: "Cerrada",
};
export function Campaigns() {
  const { capabilities, href } = useEvaluations();
  const [q, setQ] = useState(""),
    [status, setStatus] = useState("");
  const paginas = usePaginas(),
    { page, setPage, limit } = paginas;
  const query = useEvaluationQuery("/campaigns", {
    q,
    status,
    page,
    pageSize: limit,
  });
  return (
    <>
      <Heading
        title="Evaluación de desempeño"
        description="Organiza cada periodo y consulta su avance."
        actions={
          capabilities.flags?.canManageCampaigns && (
            <ActionLink to="campanas/nueva" primary>
              Nueva evaluación
            </ActionLink>
          )
        }
      />
      <Indicadores />
      {/* (16/12/2026, aprobado por el dueño) Como en Encuestas: las plantillas precargadas en la pantalla principal. */}
      <GaleriaPlantillas />
      <h2 className="m-0 mt-2 font-titulo text-[19px] font-bold text-slate-900">Tus evaluaciones</h2>
      <div role="search" aria-label="Filtros de campañas" className={FILTROS}>
        <SearchInput
          value={q}
          onChange={(v) => {
            setQ(v);
            setPage(1);
          }}
        />
        <Select
          label="Estado"
          className={SELECT_FILTRO}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Todas</option>
          {Object.entries(ESTADOS_CAMPANA).map(([s, texto]) => (
            <option key={s} value={s}>
              {texto}
            </option>
          ))}
        </Select>
      </div>
      <QueryState query={query}>
        <DataTable
          etiqueta="Campañas"
          query={query}
          {...paginas}
          rows={query.data || []}
          columns={[
            { key: "name", label: "Campaña" },
            {
              key: "model",
              label: "Modelo",
              render: (c) => PRESETS[c.model]?.label || c.model,
            },
            {
              key: "dueOn",
              label: "Fecha límite",
              render: (c) => dateText(c.dueOn),
            },
            {
              key: "status",
              label: "Estado",
              render: (c) => <Status value={c.status} />,
            },
            { key: "submitted", label: "Recibidas" },
            { key: "pending", label: "Pendientes" },
          ]}
          acciones={(c) => [{ accion: "ver", etiqueta: "Ver campaña", href: href(`campanas/${c.id}`) }]}
        />
      </QueryState>
    </>
  );
}
export function CampaignDetail({ id }) {
  const { api, perform, busy, navigate, actor, href } = useEvaluations(),
    query = useEvaluationQuery(`/campaigns/${id}`);
  // Resultados y planes de esta campaña para la fila de cada persona (en borrador aún no hay).
  const abierta = !!query.data && query.data.status !== "draft",
    resultados = useEvaluationQuery(
      "/results",
      { campaignId: id },
      { enabled: abierta, all: true }
    ),
    planes = useEvaluationQuery(
      "/plans",
      { campaignId: id },
      { enabled: abierta, all: true }
    );
  const [action, setAction] = useState(""),
    [reason, setReason] = useState(""),
    [due, setDue] = useState("");
  const c = query.data,
    flags = c?.capabilities || {};
  async function execute() {
    const result = await perform(
      () =>
        api.mutate(
          "POST",
          `/campaigns/${id}/${action}`,
          action === "extend"
            ? { dueOn: due, reason }
            : action === "close"
            ? { reason }
            : {},
          {
            version: c.revision,
            idempotent: ["launch", "reminders"].includes(action),
          }
        ),
      "Operación completada"
    );
    if (result) {
      setAction("");
      setReason("");
      if (action === "duplicate") navigate(`campanas/${result.id}/editar`);
    }
  }
  const asignaciones = Array.isArray(c?.assignments) ? c.assignments : [];
  // Encabezado de la ficha: a la vista lo principal (Editar / Lanzar) y lo que cierra; lo demás en «⋯».
  const menu = c
    ? [
        flags.canDuplicate && { accion: "duplicar", disabled: busy, onClick: () => setAction("duplicate") },
        flags.canExtend && {
          accion: "ampliar",
          etiqueta: "Ampliar plazo",
          Icono: CalendarPlus,
          onClick: () => {
            setDue(c.dueOn);
            setAction("extend");
          },
        },
        actor.role === "hr" && c.status === "active" && {
          accion: "recordar",
          etiqueta: "Recordar pendientes",
          Icono: BellRing,
          onClick: () => setAction("reminders"),
        },
      ].filter(Boolean)
    : [];
  return (
    <QueryState query={query}>
      {c && (
        <>
          <EncabezadoFicha
            volver={{ href: href("campanas"), texto: "Evaluaciones" }}
            titulo={c.name}
            subtitulo={`${dateText(c.periodStart)} — ${dateText(c.periodEnd)}`}
            estado={estadoFicha(c.status)}
            acciones={
              <>
                {flags.canEdit && (
                  <BotonTexto accion="editar" href={href(`campanas/${id}/editar`)} variante={flags.canLaunch ? "secundario" : "primario"} />
                )}
                {flags.canLaunch && (
                  <BotonTexto Icono={Rocket} etiqueta="Lanzar campaña" variante="primario" disabled={busy} onClick={() => setAction("launch")} />
                )}
                {flags.canClose && (
                  <BotonTexto Icono={Lock} etiqueta="Cerrar campaña" variante="peligro" onClick={() => setAction("close")} />
                )}
              </>
            }
            menu={menu}
          />
          <FranjaDatos
            datos={[
              { etiqueta: "Modelo", valor: PRESETS[c.model]?.label || c.model },
              { etiqueta: "Periodo evaluado", valor: `${dateText(c.periodStart)} — ${dateText(c.periodEnd)}` },
              { etiqueta: "Fecha límite", valor: dateText(c.dueOn), destacado: true },
              { etiqueta: "Evaluaciones", valor: asignaciones.length, destacado: true },
            ]}
          />
          <CampaignProgress
            campaign={c}
            results={abierta ? resultados.data : []}
            plans={abierta ? planes.data : []}
            loading={abierta && (!resultados.data || !planes.data)}
          />
          {abierta && <TableroCampania campaignId={id} />}
          <Panel title={`Cada evaluación (${asignaciones.length})`} description="Quién evalúa a quién y en qué va cada evaluación.">
            <DataTable
              etiqueta="Evaluaciones de la campaña"
              rows={asignaciones}
              columns={[
                {
                  key: "subjectId",
                  label: "Colaborador",
                  render: (a) =>
                    c.subjects?.find(
                      (s) => String(s.employeeId) === String(a.subjectId)
                    )?.name || a.subjectId,
                },
                { key: "evaluatorName", label: "Evaluador" },
                {
                  key: "perspective",
                  label: "Perspectiva",
                  render: (a) => PERSPECTIVES[a.perspective] || a.perspective,
                },
                {
                  key: "status",
                  label: "Estado",
                  render: (a) => <Status value={a.status} />,
                },
              ]}
              acciones={(a) => [{ accion: "ver", etiqueta: "Consultar", href: href(`responder/${a.id}`) }]}
            />
          </Panel>
          <Modal
            open={!!action}
            onOpenChange={() => setAction("")}
            title={
              {
                launch: "Lanzar campaña",
                close: "Cerrar campaña",
                extend: "Ampliar plazo",
                duplicate: "Duplicar campaña",
                reminders: "Recordar pendientes",
              }[action] || "Campaña"
            }
            description={
              action === "duplicate"
                ? "Se creará un borrador sin respuestas. Revisa participantes y fechas."
                : action === "reminders"
                ? "El servidor programará los avisos a los evaluadores pendientes."
                : "Confirma la operación sobre esta campaña."
            }
            footer={
              <Button
                disabled={
                  busy ||
                  (["extend", "close"].includes(action) && !reason.trim()) ||
                  (action === "extend" && !due)
                }
                onClick={execute}
              >
                Confirmar
              </Button>
            }
          >
            {action === "extend" && (
              <Field label="Nueva fecha límite">
                <Input
                  type="date"
                  min={c.dueOn}
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                />
              </Field>
            )}
            {["extend", "close"].includes(action) && (
              <Field label="Motivo">
                <Textarea
                  value={reason}
                  maxLength={500}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
            )}
          </Modal>
        </>
      )}
    </QueryState>
  );
}
// Círculo de cada paso (como PestanasPasos): ✓ verde si está hecho, azul el actual y gris lo que falta.
const PASO = {
  hecho: ["bg-green-600 text-white", "text-slate-700", "border-green-600"],
  actual: ["bg-[#2563eb] text-white", "text-[#2563eb]", "border-[#2563eb]"],
  pendiente: ["bg-slate-200 text-slate-600", "text-slate-500", "border-slate-200"],
};
// Los 5 pasos de la campaña y una fila por persona (respuestas, resultado y plan).
// Al abrir a la persona se ven sus respuestas, su resultado y su plan de acción (ResultDetail).
function CampaignProgress({ campaign, results, plans, loading }) {
  const { href } = useEvaluations();
  const filas = filasCampana(campaign, results || [], plans || []);
  const pasos = pasosCampana(campaign, filas);
  const abierta = campaign.status !== "draft";
  return (
    <Panel title="Avance" description="Los pasos de la campaña y en qué va cada persona.">
      <ol
        className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-5"
        aria-label="Pasos de la campaña"
        data-pasos-campana
      >
        {pasos.map((p, i) => {
          const [circulo, texto, borde] = PASO[p.estado] || PASO.pendiente;
          return (
            <li
              key={p.clave}
              data-estado={p.estado}
              aria-current={p.estado === "actual" ? "step" : undefined}
              className={`flex min-w-0 items-start gap-2.5 border-b-2 pb-2.5 text-[13px] ${borde}`}
            >
              <span aria-hidden="true" className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${circulo}`}>
                {p.estado === "hecho" ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
              </span>
              <span className="flex min-w-0 flex-col">
                <strong className={`font-semibold ${texto}`}>
                  {i + 1} · {p.titulo}
                </strong>
                <span className="text-slate-500">{loading && i > 1 ? "Calculando…" : p.detalle}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <DataTable
        etiqueta="Personas"
        rows={filas}
        columns={[
          { key: "nombre", label: "Persona" },
          {
            key: "respuestas",
            label: "Respuestas",
            render: (f) =>
              f.total ? (
                <span
                  className={
                    f.faltan.length ? "text-amber-700" : "text-green-700"
                  }
                >
                  {f.respondidas} de {f.total}
                  {f.faltan.length > 0 && ` · falta ${f.faltan.join(", ")}`}
                </span>
              ) : (
                "—"
              ),
          },
          {
            key: "resultado",
            label: "Resultado",
            render: (f) =>
              f.resultado?.score != null ? (
                `${scoreText(f.resultado.score)} / 5`
              ) : (
                <Status
                  value={
                    f.resultado?.status || (abierta ? "pending" : "draft")
                  }
                />
              ),
          },
          {
            key: "planes",
            label: "Plan",
            render: (f) =>
              f.planes ? `${f.planes} plan${f.planes > 1 ? "es" : ""}` : "—",
          },
        ]}
        acciones={(f) =>
          abierta ? [{ accion: "ver", etiqueta: "Abrir", href: href(`resultados/${campaign.id}/${f.id}`) }] : []
        }
      />
    </Panel>
  );
}
export function Assignments() {
  const { href } = useEvaluations();
  const paginas = usePaginas(),
    query = useEvaluationQuery("/my/assignments", { page: paginas.page, pageSize: paginas.limit });
  return (
    <>
      <Heading
        title="Por responder"
        description="Evaluaciones asignadas a tu cuenta."
      />
      <AvisoPrivacidad />
      <QueryState query={query}>
        <DataTable
          etiqueta="Evaluaciones por responder"
          query={query}
          {...paginas}
          rows={query.data || []}
          columns={[
            {
              key: "subjectName",
              label: "Colaborador",
              render: (a) => a.subjectName || a.subject?.name || a.name,
            },
            {
              key: "campaignName",
              label: "Campaña",
              render: (a) => a.campaignName || a.campaign?.name,
            },
            {
              key: "perspective",
              label: "Perspectiva",
              render: (a) => PERSPECTIVES[a.perspective],
            },
            {
              key: "dueOn",
              label: "Fecha límite",
              render: (a) => dateText(a.dueOn || a.campaign?.dueOn),
            },
            {
              key: "status",
              label: "Estado",
              render: (a) => <Status value={a.status} />,
            },
          ]}
          acciones={(a) => [
            a.status === "submitted"
              ? { accion: "ver", etiqueta: "Consultar", href: href(`responder/${a.id}`) }
              : { accion: "editar", etiqueta: "Responder", href: href(`responder/${a.id}`) },
          ]}
        />
      </QueryState>
    </>
  );
}
export function Team() {
  const { href } = useEvaluations();
  const [q, setQ] = useState("");
  const paginas = usePaginas(),
    query = useEvaluationQuery("/team", { q, page: paginas.page, pageSize: paginas.limit });
  return (
    <>
      <Heading
        title="Mi equipo"
        description="Avance de las evaluaciones de tu equipo."
      />
      <div role="search" aria-label="Filtros de mi equipo" className={FILTROS}>
        <SearchInput
          value={q}
          onChange={(v) => {
            setQ(v);
            paginas.setPage(1);
          }}
        />
      </div>
      <QueryState query={query}>
        <DataTable
          etiqueta="Mi equipo"
          query={query}
          {...paginas}
          rows={(query.data || []).map((r) => ({
            ...r,
            id: r.id ?? `${r.campaignId}:${r.subjectId ?? r.employeeId}`,
          }))}
          columns={[
            {
              key: "name",
              label: "Colaborador",
              render: (r) => r.name || r.subjectName,
            },
            { key: "area", label: "Área" },
            { key: "position", label: "Puesto" },
            { key: "pending", label: "Pendientes" },
            { key: "submitted", label: "Completadas" },
          ]}
          acciones={(r) =>
            r.campaignId && (r.subjectId || r.employeeId)
              ? [{ accion: "ver", etiqueta: "Ver resultado", href: href(`resultados/${r.campaignId}/${r.subjectId || r.employeeId}`) }]
              : []
          }
        />
      </QueryState>
    </>
  );
}
