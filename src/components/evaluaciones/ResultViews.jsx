"use client";
import { useState } from "react";
import { useEvaluations, useEvaluationQuery } from "./EvaluationContext";
import {
  Heading,
  Panel,
  Field,
  Input,
  Textarea,
  Toggle,
  Button,
  Badge,
  DataTable,
  Notice,
  ScoreBar,
  Modal,
  QueryState,
  PILA,
  useExportar,
} from "./ui";
import { EncabezadoFicha, FranjaDatos } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { FileSpreadsheet, FileDown, Send } from "lucide-react";
import { PlanList } from "./PlanViews";
import { useDescargarPdf, IaResultado, Evolucion, AvisoPrivacidad } from "./InsightViews";
import { ObjetivosSeccion } from "./talento/ObjetivosView";
import {
  PERSPECTIVES,
  dateText,
  scoreText,
} from "@/lib/evaluaciones/model.mjs";
const receiptText =
  "Confirmo que recibí este resultado. Recibir no significa que acepto la calificación.";
function Score({ value }) {
  return value == null ? (
    <Badge>Sin calificación disponible</Badge>
  ) : (
    <strong className="font-semibold tabular-nums text-slate-800">{scoreText(value)} / 5</strong>
  );
}
// Lo que recibió la persona (con su plan dentro del detalle). La vista de RH vive en cada campaña.
export function Results() {
  const { href } = useEvaluations();
  const [page, setPage] = useState(1),
    [limit, setLimit] = useState(10),
    query = useEvaluationQuery("/my/results", {
      page,
      pageSize: limit,
    });
  const rows = (query.data || []).map((r) => ({
    ...r,
    id: `${r.campaignId}:${r.subjectId ?? r.employeeId}`,
  }));
  return (
    <>
      <Heading
        title="Mis resultados"
        description="Tus evaluaciones publicadas y tu plan de acción."
      />
      <AvisoPrivacidad />
      <QueryState query={query}>
        <DataTable
          etiqueta="Mis resultados"
          query={query}
          page={page}
          setPage={setPage}
          limit={limit}
          setLimit={(n) => {
            setLimit(n);
            setPage(1);
          }}
          rows={rows}
          columns={[
            {
              key: "campaignName",
              label: "Campaña",
              render: (r) => r.campaignName || r.campaign?.name,
            },
            {
              key: "score",
              label: "Resultado",
              render: (r) =>
                Object.hasOwn(r, "score") ? (
                  <Score value={r.score} />
                ) : (
                  <Badge>Acceso limitado</Badge>
                ),
            },
            {
              key: "publication",
              label: "Publicación",
              render: (r) => (
                <Badge>
                  {r.publication?.publishedAt || r.publishedAt
                    ? "Publicado"
                    : "En revisión"}
                </Badge>
              ),
            },
          ]}
          acciones={(r) => [
            { accion: "ver", etiqueta: "Ver evaluación", href: href(`resultados/${r.campaignId}/${r.subjectId ?? r.employeeId}`) },
          ]}
        />
      </QueryState>
    </>
  );
}
export function ResultDetail({ campaignId, subjectId }) {
  const { actor, api, perform, busy, capabilities, href } = useEvaluations();
  const { exportar } = useExportar();
  const { descargar } = useDescargarPdf();
  const path = `/campaigns/${campaignId}/results/${subjectId}`,
    query = useEvaluationQuery(path);
  const history = useEvaluationQuery(`/people/${subjectId}/history`);
  const [action, setAction] = useState(""),
    [typedName, setTypedName] = useState(""),
    [accepted, setAccepted] = useState(false),
    [observations, setObservations] = useState(""),
    [borradorPlan, setBorradorPlan] = useState(null);
  const r = query.data,
    own = String(subjectId) === actor.id;
  async function execute() {
    const done = await perform(
      () =>
        api.mutate(
          "POST",
          `${path}/${action}`,
          action === "receipt" ? { typedName, accepted, observations } : {},
          { idempotent: action === "publish" }
        ),
      action === "receipt" ? "Recepción registrada" : "Resultado actualizado"
    );
    if (done) setAction("");
  }
  const publicado = !!(r?.publication?.publishedAt || r?.publishedAt);
  const nombre = r?.subjectName || r?.person?.name || "Evaluación";
  const regreso = own
    ? ["mis-evaluaciones", "Mis resultados"]
    : capabilities.flags?.canViewCampaigns
    ? [`campanas/${campaignId}`, "Campaña"]
    : ["equipo", "Mi equipo"];
  // (01/12/2026, homologación) Estándar de fichas: encabezado con Aprobar / Publicar a la vista, exportar y PDF en «⋯»,
  // franja con la calificación y secciones planas.
  return (
    <QueryState query={query}>
      {r && (
        <>
          <EncabezadoFicha
            volver={{ href: href(regreso[0]), texto: regreso[1] }}
            titulo={nombre}
            iniciales={nombre
              .split(" ")
              .slice(0, 2)
              .map((n) => n[0])
              .join("")}
            subtitulo="Resultado de evaluación"
            estado={publicado ? { texto: "Publicado", tono: "exito" } : { texto: "En revisión", tono: "aviso" }}
            acciones={
              capabilities.flags?.canPublishResults &&
              !publicado && (
                <>
                  <BotonTexto
                    accion="aprobar"
                    disabled={busy || r.capabilities?.canApprove === false}
                    onClick={() => setAction("approve")}
                  />
                  <BotonTexto
                    Icono={Send}
                    etiqueta="Publicar"
                    variante="primario"
                    disabled={busy || r.capabilities?.canPublish === false}
                    onClick={() => setAction("publish")}
                  />
                </>
              )
            }
            menu={[
              !own && capabilities.scopes.includes("results") && {
                accion: "exportar",
                etiqueta: "Exportar CSV",
                Icono: FileSpreadsheet,
                disabled: busy,
                onClick: () =>
                  exportar("results", {
                    campaignId: Number(campaignId),
                    subjectId: Number(subjectId),
                  }),
              },
              {
                accion: "descargar",
                etiqueta: "Descargar PDF",
                Icono: FileDown,
                disabled: busy,
                onClick: () => descargar(`${path}/report.pdf`, `evaluacion-${campaignId}-${subjectId}.pdf`),
              },
            ].filter(Boolean)}
          />
          <FranjaDatos
            datos={[
              Object.hasOwn(r, "score") && { etiqueta: "Calificación", valor: <Score value={r.score} /> },
              r.band && { etiqueta: "Nivel", valor: <Badge tone={r.band.color}>{r.band.label}</Badge> },
              { etiqueta: "Campaña", valor: r.campaignName || r.campaign?.name },
            ]}
          />
          {Array.isArray(r.categories) && (
            <Panel title="Resultados por categoría">
              <div className={PILA}>
                {r.categories.map((c, i) => (
                  <ScoreBar
                    key={c.id ?? i}
                    label={c.name}
                    score={c.score ?? null}
                  />
                ))}
              </div>
            </Panel>
          )}
          {Array.isArray(r.groups) && (
            <Panel title="Perspectivas">
              <div className={PILA}>
                {r.groups.map((g) => (
                  <div key={g.key} className="flex flex-col gap-1.5 text-[13px] text-slate-700 [&_p]:m-0">
                    <h3 className="m-0 text-[14px] font-semibold text-slate-800">{PERSPECTIVES[g.key] || g.key}</h3>
                    {Object.hasOwn(g, "score") && <Score value={g.score} />}
                    {g.privateGroup && (
                      <Notice>
                        Grupo protegido por el mínimo de respuestas.
                      </Notice>
                    )}
                    {g.comments?.map((c, i) => (
                      <p key={i}>{typeof c === "string" ? c : c.text}</p>
                    ))}
                  </div>
                ))}
              </div>
            </Panel>
          )}
          {Array.isArray(r.comments) && (
            <Panel title="Comentarios">
              <div className="flex flex-col gap-2 text-[13px] text-slate-700 [&_p]:m-0">
                {r.comments.map((c, i) => (
                  <p key={i}>{typeof c === "string" ? c : c.text}</p>
                ))}
              </div>
            </Panel>
          )}
          {!own && (
            <IaResultado
              campaignId={campaignId}
              subjectId={subjectId}
              onPlan={setBorradorPlan}
            />
          )}
          {capabilities.scopes.includes("plans") && (
            <PlanList
              campaignId={campaignId}
              subjectId={subjectId}
              borrador={borradorPlan}
            />
          )}
          <Evolucion employeeId={subjectId} />
          {own && publicado && (
            <Panel title="Confirmación de recibido">
              <div className={PILA}>
                <p className="m-0 text-[13px] text-slate-600">{receiptText}</p>
                {r.receipt ? (
                  <Notice tone="green">
                    Recepción registrada:{" "}
                    {r.receipt.typedName || r.receipt.name} ·{" "}
                    {dateText(r.receipt.signedAt)}
                  </Notice>
                ) : (
                  <Button className="self-start" onClick={() => setAction("receipt")}>
                    Confirmar recibido
                  </Button>
                )}
              </div>
            </Panel>
          )}
          <Panel title="Historial publicado">
            <QueryState query={history}>
              <DataTable
                etiqueta="Historial publicado"
                rows={(history.data || []).map((h, i) => ({
                  ...h,
                  id: h.id ?? i,
                }))}
                columns={[
                  { key: "campaignName", label: "Campaña" },
                  {
                    key: "score",
                    label: "Resultado",
                    render: (h) =>
                      Object.hasOwn(h, "score") && <Score value={h.score} />,
                  },
                ]}
                acciones={(h) =>
                  h.campaignId
                    ? [{ accion: "ver", etiqueta: "Consultar", href: href(`resultados/${h.campaignId}/${subjectId}`) }]
                    : []
                }
              />
            </QueryState>
          </Panel>
          {/* (22/12/2026) Objetivos del periodo como sección de la evaluación (docs/evaluaciones/talento.md). */}
          <ObjetivosSeccion campaignId={campaignId} subjectId={subjectId} />
          <Modal
            open={!!action}
            onOpenChange={() => setAction("")}
            title={
              {
                approve: "Aprobar resultado",
                publish: "Publicar resultado",
                receipt: "Confirmar recepción",
              }[action] || "Resultado"
            }
            description={
              action === "receipt"
                ? receiptText
                : "Se guardará la operación en el servidor."
            }
            footer={
              <Button
                disabled={
                  busy ||
                  (action === "receipt" && (!accepted || !typedName.trim()))
                }
                onClick={execute}
              >
                Confirmar
              </Button>
            }
          >
            {action === "receipt" && (
              <>
                <Field label="Nombre completo">
                  <Input
                    value={typedName}
                    maxLength={160}
                    onChange={(e) => setTypedName(e.target.value)}
                  />
                </Field>
                <Field label="Observaciones (opcional)">
                  <Textarea
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                  />
                </Field>
                <Toggle
                  label={receiptText}
                  checked={accepted}
                  onChange={setAccepted}
                />
              </>
            )}
          </Modal>
        </>
      )}
    </QueryState>
  );
}
