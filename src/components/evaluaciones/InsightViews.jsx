"use client";
// (26/11/2026, desemp1) Plantillas base, tablero de campaña, PDF, Adamia AI, evidencia objetiva, aviso de privacidad y
// estado de WhatsApp. Todos los números y permisos vienen del servidor; aquí solo se muestran. La IA nunca guarda ni
// envía: sus sugerencias llenan el formulario y la persona decide.
// (01/12/2026, homologación; docs/homologacion.md) Secciones planas: las plantillas base pasan de tarjetas a la tabla
// estándar (con sus conductas en una ventana), las cifras del tablero a una fila compacta (FranjaDatos) y el resto sin
// cajas grises. Los data-ev-* marcan los bloques que revisa scripts/verify-evaluaciones-tablero.cjs.
import { useEffect, useState } from "react";
import { FileDown, Sparkles, CopyPlus } from "lucide-react";
import { useEvaluations, useEvaluationQuery } from "./EvaluationContext";
import {
  Panel,
  Badge,
  Button,
  Notice,
  QueryState,
  Field,
  Textarea,
  Progress,
  DataTable,
  ExportButton,
  Modal,
  PILA,
  ACCIONES,
  ENLACE,
} from "./ui";
import { FranjaDatos } from "@/components/ficha/estandar/Ficha";
import { BOTON_BARRA } from "@/components/tabla/estandar/estilos";
import {
  BRECHA,
  aplicarBorrador,
  filasCalor,
  frasesEvidencia,
  mensajeIa,
  num,
  pct,
  planDeSugerencia,
  tonoCalificacion,
} from "@/lib/evaluaciones/tablero.mjs";

// Subtítulo dentro de una sección (14 px seminegrita) y texto de 13 px.
const SUBTITULO = "m-0 text-[14px] font-semibold text-slate-800";
const TEXTO = "m-0 text-[13px] leading-relaxed text-slate-600";
// Bloque de Adamia AI dentro de una sección: plano, con línea arriba.
const BLOQUE_IA = "flex flex-col gap-3 border-t border-slate-100 pt-4 first:border-t-0 first:pt-0";
// Respuesta de la IA: una caja clara (un solo nivel, sin tarjeta dentro de tarjeta).
const RESPUESTA_IA = "flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] text-slate-700 [&_ul]:m-0 [&_ul]:list-disc [&_ul]:pl-[18px]";

function guardarArchivo({ blob, filename }) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Descargar el PDF del servidor; useDescargarPdf sirve para ponerlo en un menú «⋯».
export function useDescargarPdf() {
  const { api, perform, busy } = useEvaluations();
  return { descargar: (path, filename) => perform(async () => guardarArchivo(await api.download(path, filename))), busy };
}
export function DescargarPdf({ path, filename, children = "Descargar PDF" }) {
  const { descargar, busy } = useDescargarPdf();
  return (
    <Button variant="outline" className={BOTON_BARRA} disabled={busy} onClick={() => descargar(path, filename)}>
      <FileDown className="mr-2 h-4 w-4" aria-hidden="true" /> {children}
    </Button>
  );
}

// Llamada a la IA con su propio estado (no recarga toda la pantalla ni pierde lo escrito).
function useIa() {
  const { api } = useEvaluations();
  const [estado, setEstado] = useState({ cargando: false, error: "", datos: null });
  const pedir = async (path, body = {}) => {
    setEstado((e) => ({ ...e, cargando: true, error: "" }));
    try {
      const datos = await api.mutate("POST", path, body);
      setEstado({ cargando: false, error: "", datos });
      return datos;
    } catch (e) {
      setEstado({ cargando: false, error: mensajeIa(e), datos: null });
      return null;
    }
  };
  return [estado, pedir, setEstado];
}

// ───────── Plantillas base ─────────
export function PlantillasBase() {
  const { api, perform, busy, navigate, capabilities } = useEvaluations();
  const query = useEvaluationQuery("/template-library", {}, { enabled: !!capabilities.flags?.canManageTemplates });
  const [abierta, setAbierta] = useState(null);
  if (!capabilities.flags?.canManageTemplates) return null;
  async function usar(key) {
    const r = await perform(() => api.mutate("POST", `/template-library/${key}/copy`, {}), "Plantilla copiada: ya puedes editarla");
    if (r?.id) navigate(`plantillas/${r.id}`);
  }
  const plantillas = (query.data || []).map((p) => ({ ...p, id: p.key }));
  const vista = plantillas.find((p) => p.key === abierta);
  return (
    <Panel title="Plantillas base listas para usar" description="Competencias con conductas observables, escala de 5 niveles y pesos. Al usarla se crea una copia de tu empresa que puedes editar.">
      <QueryState query={query}>
        <DataTable
          etiqueta="Plantillas base"
          rows={plantillas}
          columns={[
            { key: "name", label: "Plantilla", render: (p) => <span data-plantilla-base={p.key}>{p.name.replace("Desempeño · ", "")}</span> },
            { key: "competencies", label: "Competencias", render: (p) => p.competencies.map((c) => `${c.name} · ${c.weight}%`).join(", ") },
            { key: "questions", label: "Preguntas" },
          ]}
          acciones={(p) => [
            { accion: "ver", etiqueta: `Ver ${p.questions} preguntas`, onClick: () => setAbierta(p.key) },
            { accion: "duplicar", etiqueta: "Usar esta plantilla", Icono: CopyPlus, disabled: busy, onClick: () => usar(p.key) },
          ]}
        />
      </QueryState>
      <Modal
        open={!!vista}
        onOpenChange={() => setAbierta(null)}
        title={vista ? vista.name.replace("Desempeño · ", "") : ""}
        description={vista?.description}
        footer={
          <>
            <Button variant="outline" onClick={() => setAbierta(null)}>
              Cerrar
            </Button>
            <Button disabled={busy} onClick={() => usar(vista.key)}>
              Usar esta plantilla
            </Button>
          </>
        }
      >
        {vista && (
          <div className={PILA}>
            {vista.competencies.map((c) => (
              <div key={c.key} className="flex flex-col gap-1">
                <h3 className={SUBTITULO}>
                  {c.name} · {c.weight}%
                </h3>
                <ul className="m-0 list-disc pl-[18px] text-[13px] leading-relaxed text-slate-600">
                  {c.behaviors.map((b) => (
                    <li key={`${c.key}:${b}`}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </Panel>
  );
}

// ───────── Tablero de campaña ─────────
const RELLENO = { red: "bg-[#e0566b]", amber: "bg-[#e3a23b]", green: "bg-[#2fa866]", gray: "bg-slate-300" };
const CALOR = { red: "bg-red-50 text-red-800", amber: "bg-amber-50 text-amber-800", green: "bg-green-50 text-green-800", gray: "bg-slate-100 text-slate-500" };
const TEXTO_TONO = { red: "text-red-600", amber: "text-amber-700", green: "text-green-700", gray: "text-slate-800" };

function Barra({ etiqueta, valor, extra }) {
  const tono = tonoCalificacion(valor);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(80px,1.3fr)_44px] items-center gap-x-2.5 py-1 text-[13px]" data-ev-barra-calificacion>
      <span className="[overflow-wrap:anywhere]">{etiqueta}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        <i className={`block h-full ${RELLENO[tono]}`} style={{ width: `${valor == null ? 0 : (Number(valor) / 5) * 100}%` }} />
      </span>
      <strong className="text-right font-semibold tabular-nums text-slate-800">{num(valor)}</strong>
      {extra && <small className="col-span-full -mt-0.5 text-[13px] text-slate-400">{extra}</small>}
    </div>
  );
}

export function TableroCampania({ campaignId }) {
  const { capabilities } = useEvaluations();
  const permitido = capabilities.scopes.includes("dashboard");
  const query = useEvaluationQuery(`/campaigns/${campaignId}/analytics`, {}, { enabled: permitido });
  const [faltantes, setFaltantes] = useState(false);
  if (!permitido) return null;
  const a = query.data;
  const promedio = tonoCalificacion(a?.distribution?.average);
  return (
    <Panel
      title="Tablero de la campaña"
      description="Calculado con las mismas reglas que cada resultado: lo confidencial no se muestra."
      actions={
        <>
          <ExportButton filters={{ campaignId: Number(campaignId) }} />
          <DescargarPdf path={`/campaigns/${campaignId}/report.pdf`} filename={`informe-campania-${campaignId}.pdf`}>
            PDF de campaña
          </DescargarPdf>
        </>
      }
    >
      <QueryState query={query}>
        {a && (
          <div className="flex min-w-0 flex-col gap-6">
            <div data-ev-cifras>
              <FranjaDatos
                datos={[
                  { etiqueta: "Avance de respuestas", valor: pct(a.progress.percent), destacado: true },
                  { etiqueta: "Con resultado", valor: `${a.distribution.n} de ${a.progress.subjects}`, destacado: true },
                  {
                    etiqueta: "Promedio (1 a 5)",
                    valor: <span className={TEXTO_TONO[promedio]}>{num(a.distribution.average)}</span>,
                    destacado: true,
                  },
                  { etiqueta: "Brecha auto − jefe", valor: num(a.gap.average), destacado: true },
                ]}
              />
            </div>
            {a.distribution.partial > 0 && <Notice tone="amber">{a.distribution.partial} resultado(s) parcial(es): la campaña se cerró sin todas las respuestas.</Notice>}

            <section aria-labelledby="ev-avance" className={PILA}>
              <h3 id="ev-avance" className={SUBTITULO}>Avance y quién falta</h3>
              {a.progress.byPerspective.map((p) => (
                <Progress key={p.key} value={p.total ? (p.done / p.total) * 100 : 0} label={`${p.label}: ${p.done} de ${p.total}`} />
              ))}
              {a.progress.missing.length > 0 && (
                <>
                  <button type="button" className={`${ENLACE} self-start text-[13px]`} aria-expanded={faltantes} onClick={() => setFaltantes(!faltantes)}>
                    {faltantes ? "Ocultar" : `Ver quién falta (${a.progress.missing.length} evaluaciones de ${a.progress.evaluatorsMissing} personas)`}
                  </button>
                  {faltantes && (
                    <DataTable
                      etiqueta="Quién falta"
                      rows={a.progress.missing.map((m) => ({ ...m, id: m.assignmentId }))}
                      columns={[
                        { key: "evaluatorName", label: "Evaluador" },
                        { key: "subjectName", label: "Evalúa a" },
                        { key: "perspectiveLabel", label: "Perspectiva" },
                      ]}
                    />
                  )}
                </>
              )}
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section aria-labelledby="ev-areas" className={PILA}>
                <h3 id="ev-areas" className={SUBTITULO}>Distribución por área</h3>
                <DataTable
                  etiqueta="Distribución por área"
                  rows={a.byArea.map((r) => ({ ...r, id: String(r.id) }))}
                  columns={[
                    { key: "name", label: "Área" },
                    { key: "n", label: "Con resultado", render: (r) => `${r.n} de ${r.people}` },
                    { key: "average", label: "Promedio", render: (r) => <Badge tone={tonoCalificacion(r.average)}>{num(r.average)}</Badge> },
                    { key: "bands", label: "Semáforo", render: (r) => `${r.bands.below} · ${r.bands.mid} · ${r.bands.high}` },
                  ]}
                />
                <small className="text-[13px] text-slate-500">Semáforo: menos de 3 · de 3 a 3.99 · 4 o más.</small>
              </section>
              <section aria-labelledby="ev-comp" className="flex min-w-0 flex-col gap-2">
                <h3 id="ev-comp" className={SUBTITULO}>Por competencia (de menor a mayor)</h3>
                {a.competencies.length ? a.competencies.map((c) => <Barra key={c.key} etiqueta={c.name} valor={c.average} extra={`n=${c.n}`} />) : <p className={TEXTO}>Aún sin calificaciones.</p>}
              </section>
            </div>

            {a.heatmap.rows.length > 0 && (
              <section aria-labelledby="ev-calor" className={PILA}>
                <h3 id="ev-calor" className={SUBTITULO}>Mapa de calor: competencia × área</h3>
                {/* Escritorio: rejilla competencia × área. Celular: cada competencia con sus áreas en renglones. */}
                <div className="flex flex-col gap-1 text-[13px]" role="table" aria-label="Promedio por competencia y área" data-ev-calor>
                  <div
                    className="hidden gap-1 md:grid md:[grid-template-columns:minmax(150px,1.4fr)_repeat(var(--cols),minmax(0,1fr))]"
                    role="row"
                    style={{ "--cols": a.heatmap.areas.length }}
                  >
                    <span role="columnheader" className="font-semibold text-slate-500">Competencia</span>
                    {a.heatmap.areas.map((x) => (
                      <span role="columnheader" key={String(x.id)} className="font-semibold text-slate-500 [overflow-wrap:anywhere]">
                        {x.name}
                      </span>
                    ))}
                  </div>
                  {filasCalor(a.heatmap).map((r) => (
                    <div
                      className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 p-2 md:rounded-none md:border-0 md:p-0 md:[grid-template-columns:minmax(150px,1.4fr)_repeat(var(--cols),minmax(0,1fr))]"
                      role="row"
                      key={r.key}
                      style={{ "--cols": a.heatmap.areas.length }}
                    >
                      <span role="rowheader" className="col-span-full font-semibold text-slate-700 md:col-span-1 md:font-normal">{r.name}</span>
                      {r.cells.map((c, i) => (
                        <span role="cell" key={String(c.areaId)} className={`rounded-lg p-2 text-center font-semibold tabular-nums ${CALOR[c.tono] || CALOR.gray}`} title={`n=${c.n}`}>
                          <em className="block font-medium not-italic md:hidden">{a.heatmap.areas[i].name}</em>
                          {c.texto}
                          {c.pocos && <small className="text-[13px] font-normal"> (n={c.n})</small>}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="ev-brecha" className={PILA}>
              <h3 id="ev-brecha" className={SUBTITULO}>Brecha autoevaluación vs jefe</h3>
              {a.gap.n ? (
                <>
                  <p className={TEXTO}>
                    {a.gap.n} persona(s) con ambas evaluaciones · {a.gap.overrate} se califican más alto y {a.gap.underrate} más bajo que su jefe (±{a.gap.threshold}).
                  </p>
                  <DataTable
                    etiqueta="Brecha por persona"
                    rows={a.gap.people.map((g) => ({ ...g, id: g.employeeId }))}
                    columns={[
                      { key: "name", label: "Persona" },
                      { key: "self", label: "Auto", render: (g) => num(g.self) },
                      { key: "manager", label: "Jefe", render: (g) => num(g.manager) },
                      { key: "gap", label: "Brecha", render: (g) => <Badge tone={BRECHA[g.signal].tono}>{`${g.gap > 0 ? "+" : ""}${num(g.gap)} · ${BRECHA[g.signal].texto}`}</Badge> },
                    ]}
                  />
                </>
              ) : (
                <p className={TEXTO}>Todavía no hay personas con autoevaluación y evaluación del jefe enviadas.</p>
              )}
            </section>

            {a.nom035 && (
              <Notice>
                NOM-035 · {a.nom035.factor}: {pct(a.nom035.retroalimentacionPct)} con retroalimentación publicada y {pct(a.nom035.acusePct)} con acuse. {a.nom035.nota}
              </Notice>
            )}
            <PreguntaResultados campaignId={campaignId} />
          </div>
        )}
      </QueryState>
    </Panel>
  );
}

// «Pregúntale a tus resultados»: solo datos agregados de la campaña, sin personas.
export function PreguntaResultados({ campaignId }) {
  const [pregunta, setPregunta] = useState("");
  const [ia, pedir] = useIa();
  return (
    <section className={`${BLOQUE_IA} !border-t !pt-5`} aria-labelledby="ev-pregunta" data-ev-ia>
      <h3 id="ev-pregunta" className={`${SUBTITULO} flex items-center gap-1.5`}>
        <Sparkles size={16} aria-hidden="true" className="text-[#2563eb]" /> Pregúntale a tus resultados
      </h3>
      <p className={TEXTO}>Adamia AI responde con los datos agregados de esta campaña (sin nombres; las áreas chicas van juntas). Usa créditos.</p>
      <Field label="Tu pregunta">
        <Textarea value={pregunta} maxLength={500} placeholder="¿Qué competencia debemos reforzar primero y en qué área?" onChange={(e) => setPregunta(e.target.value)} />
      </Field>
      <div className={ACCIONES}>
        <Button disabled={ia.cargando || pregunta.trim().length < 5} onClick={() => pedir(`/campaigns/${campaignId}/ai-ask`, { pregunta })}>
          {ia.cargando ? "Pensando…" : "Preguntar"}
        </Button>
      </div>
      {ia.error && <Notice tone="red">{ia.error}</Notice>}
      {ia.datos && (
        <div className={RESPUESTA_IA} aria-live="polite" data-ev-ia>
          <p className="m-0">{ia.datos.respuesta}</p>
          {ia.datos.cifras?.length > 0 && (
            <ul>
              {ia.datos.cifras.map((c, i) => (
                <li key={i}>
                  {c.dato}: <strong>{c.valor}</strong>
                </li>
              ))}
            </ul>
          )}
          {ia.datos.siguientePaso && <p className="m-0">Siguiente paso: {ia.datos.siguientePaso}</p>}
          <small className="text-[13px] text-slate-500">Respuesta de Adamia AI con grupos de {ia.datos.minimoGrupo} personas o más. Revisa las cifras en el tablero.</small>
        </div>
      )}
    </section>
  );
}

// ───────── Resultado de una persona: resumen 360, plan sugerido y evolución ─────────
export function IaResultado({ campaignId, subjectId, onPlan }) {
  const { capabilities, actor } = useEvaluations();
  const staff = ["hr", "direction"].includes(capabilities.profile);
  const jefe = capabilities.profile === "manager" && String(subjectId) !== actor.id;
  const [resumen, pedirResumen, setResumen] = useIa();
  const [plan, pedirPlan] = useIa();
  const base = `/campaigns/${campaignId}/results/${subjectId}`;
  // Al abrir se consulta el resumen ya generado (no gasta IA).
  useEffect(() => {
    if (staff) pedirResumen(`${base}/ai-summary`, { soloGuardado: true }).then((d) => d?.vacio && setResumen((e) => ({ ...e, datos: null })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, staff]);
  if (!staff && !jefe) return null;
  return (
    <Panel title="Adamia AI" description="Sugerencias para revisar: la IA no califica ni publica nada.">
      <div className="flex min-w-0 flex-col gap-4">
        {staff && (
          <section className={BLOQUE_IA} data-ev-ia>
            <h3 className={SUBTITULO}>Resumen 360°</h3>
            <div className={ACCIONES}>
              <Button variant="outline" disabled={resumen.cargando} onClick={() => pedirResumen(`${base}/ai-summary`, { regenerar: !!resumen.datos })}>
                <Sparkles size={16} aria-hidden="true" /> {resumen.cargando ? "Resumiendo…" : resumen.datos ? "Volver a generar" : "Resumir con IA"}
              </Button>
            </div>
            {resumen.error && <Notice tone="red">{resumen.error}</Notice>}
            {resumen.datos?.resumen && (
              <div className={RESPUESTA_IA} data-ev-ia>
                <p className="m-0">{resumen.datos.resumen}</p>
                {resumen.datos.fortalezas?.length > 0 && (
                  <>
                    <strong>Fortalezas</strong>
                    <ul>{resumen.datos.fortalezas.map((f) => <li key={f}>{f}</li>)}</ul>
                  </>
                )}
                {resumen.datos.oportunidades?.length > 0 && (
                  <>
                    <strong>Oportunidades</strong>
                    <ul>{resumen.datos.oportunidades.map((f) => <li key={f}>{f}</li>)}</ul>
                  </>
                )}
                {resumen.datos.privadas?.length > 0 && <small className="text-[13px] text-slate-500">Sin datos de {resumen.datos.privadas.join(", ")}: no llegaron al mínimo de respuestas (confidencial).</small>}
              </div>
            )}
          </section>
        )}
        <section className={BLOQUE_IA} data-ev-ia>
          <h3 className={SUBTITULO}>Plan de desarrollo sugerido</h3>
          <div className={ACCIONES}>
            <Button variant="outline" disabled={plan.cargando} onClick={() => pedirPlan(`${base}/ai-plan`)}>
              <Sparkles size={16} aria-hidden="true" /> {plan.cargando ? "Preparando…" : "Sugerir plan"}
            </Button>
          </div>
          {plan.error && <Notice tone="red">{plan.error}</Notice>}
          {plan.datos?.acciones?.map((a, i) => (
            <div key={i} className={RESPUESTA_IA} data-ev-ia>
              <strong>{a.titulo}</strong>
              <p className="m-0">
                {a.medidaDeExito} · {a.dias} días{a.competencia ? ` · ${a.competencia}` : ""}
              </p>
              {onPlan && (
                <button type="button" className={`${ENLACE} inline-flex min-h-9 items-center self-start text-[13px]`} onClick={() => onPlan(planDeSugerencia(a))}>
                  Crear plan con esta acción
                </button>
              )}
            </div>
          ))}
        </section>
      </div>
    </Panel>
  );
}

export function Evolucion({ employeeId }) {
  const query = useEvaluationQuery(`/people/${employeeId}/evolution`);
  const items = query.data || [];
  if (!query.loading && items.length < 2) return null;
  const claves = [...new Map(items.flatMap((i) => i.categories).map((c) => [c.key, c.name])).entries()];
  return (
    <Panel title="Evolución" description="Resultados publicados de esta persona, del más antiguo al más reciente.">
      <QueryState query={query}>
        <div className={PILA}>
          <div className="flex flex-col gap-1">
            {items.map((i) => (
              <Barra key={i.campaignId} etiqueta={i.campaignName} valor={i.score} extra={i.comparable === false ? "otra plantilla" : undefined} />
            ))}
          </div>
          {claves.length > 0 && (
            <DataTable
              etiqueta="Evolución por competencia"
              rows={claves.map(([key, name]) => ({ id: key, name, ...Object.fromEntries(items.map((i) => [`c${i.campaignId}`, i.categories.find((c) => c.key === key)?.score ?? null])) }))}
              columns={[{ key: "name", label: "Competencia" }, ...items.map((i) => ({ key: `c${i.campaignId}`, label: i.campaignName, render: (r) => num(r[`c${i.campaignId}`]) }))]}
            />
          )}
        </div>
      </QueryState>
    </Panel>
  );
}

// ───────── Al responder: evidencia objetiva y borrador del jefe ─────────
export function EvidenciaEvaluacion({ assignment }) {
  const permitido = ["descending", "hr", "self"].includes(assignment.perspective);
  const query = useEvaluationQuery(`/assignments/${assignment.id}/evidence`, {}, { enabled: permitido });
  if (!permitido) return null;
  const e = query.data;
  return (
    <Panel title="Evidencia del periodo" description="Contexto para evaluar: no califica sola.">
      <QueryState query={query}>
        {e && (
          <div className="flex min-w-0 flex-col gap-2 text-[13px] text-slate-600 [&_p]:m-0" data-ev-evidencia>
            {frasesEvidencia(e).map((f) => (
              <p key={f}>{f}</p>
            ))}
            {e.tareas && (
              <p>
                Tareas: {e.tareas.hechas} de {e.tareas.asignadas} terminadas ({pct(e.tareas.cumplimientoPct)}), {e.tareas.aTiempo} a tiempo, {e.tareas.vencidas} vencidas.
              </p>
            )}
            {e.checklists?.asignados > 0 && (
              <p>
                Checklists: {e.checklists.enviados} de {e.checklists.asignados} enviados · promedio {num(e.checklists.promedio, 1)}.
              </p>
            )}
            {!e.asistencia && !e.tareas && <p>Sin datos de asistencia ni tareas en el periodo.</p>}
            <small className="text-[13px] text-slate-400">
              Periodo {e.periodo.inicio} a {e.periodo.fin}. Mismas reglas que nómina y el reporte de asistencias; incapacidad, maternidad, vacaciones y permisos no cuentan en contra.
            </small>
          </div>
        )}
      </QueryState>
    </Panel>
  );
}

export function BorradorIa({ assignment, answers, locked, onApply }) {
  const { capabilities } = useEvaluations();
  const [notas, setNotas] = useState("");
  const [ia, pedir] = useIa();
  const [aplicado, setAplicado] = useState("");
  const estado = useEvaluationQuery("/ai/status", {}, { enabled: !locked && ["descending", "hr"].includes(assignment.perspective) });
  if (locked || !["descending", "hr"].includes(assignment.perspective)) return null;
  const s = estado.data;
  const disponible = s && s.migracion && s.activo && (s.panel || (capabilities.profile === "manager" && s.jefes));
  if (!disponible) return null;
  function aplicar(reemplazar) {
    const r = aplicarBorrador(answers, ia.datos.respuestas, { reemplazar });
    onApply(r.respuestas, ia.datos.comentario);
    setAplicado(`${r.aplicadas} respuesta(s) llenadas. Revisa, cambia lo que haga falta y guarda: nada se envió.`);
  }
  return (
    <Panel title="Borrador con Adamia AI" description="Usa la evidencia del periodo y tus notas. Tú decides cada respuesta.">
      <div className={PILA}>
        <Field label="Tus notas (opcional)" hint="Ejemplos concretos del periodo. No escribas datos de salud ni personales.">
          <Textarea value={notas} maxLength={2000} onChange={(e) => setNotas(e.target.value)} />
        </Field>
        <Button variant="outline" className="self-start" disabled={ia.cargando} onClick={() => pedir(`/assignments/${assignment.id}/ai-draft`, { notas })}>
          <Sparkles size={16} aria-hidden="true" /> {ia.cargando ? "Preparando borrador…" : "Preparar borrador"}
        </Button>
        {ia.error && <Notice tone="red">{ia.error}</Notice>}
        {ia.datos && (
          <div className={RESPUESTA_IA} data-ev-ia>
            <p className="m-0">{ia.datos.aviso}</p>
            <ul>
              {ia.datos.respuestas.filter((r) => r.razon).slice(0, 8).map((r) => (
                <li key={r.id}>{r.razon}</li>
              ))}
            </ul>
            {ia.datos.advertencias?.map((a) => <Notice key={a} tone="amber">{a}</Notice>)}
            <div className={ACCIONES}>
              <Button onClick={() => aplicar(false)}>Llenar las vacías</Button>
              <Button variant="ghost" onClick={() => aplicar(true)}>Reemplazar todas</Button>
            </div>
          </div>
        )}
        {aplicado && <Notice tone="green">{aplicado}</Notice>}
      </div>
    </Panel>
  );
}

// ───────── Portal del empleado: aviso de privacidad ─────────
export function AvisoPrivacidad() {
  const { api, perform, busy, capabilities } = useEvaluations();
  const query = useEvaluationQuery("/privacy-notice");
  const [abierto, setAbierto] = useState(false);
  const d = query.data;
  if (!d || capabilities.employeeId == null) return null;
  if (d.aceptadoEn && !abierto)
    return (
      <p className="m-0 text-[13px] text-slate-500" data-ev-privacidad>
        Leíste el aviso de privacidad de la evaluación.{" "}
        <button type="button" className={ENLACE} onClick={() => setAbierto(true)}>
          Volver a leer
        </button>
      </p>
    );
  return (
    <Panel title={d.aviso.titulo} description={`Versión ${d.aviso.version}${d.requerido ? " · tu empresa pide leerlo antes de enviar una evaluación" : ""}`}>
      <div className={PILA} data-ev-privacidad>
        {(abierto || !d.aceptadoEn ? d.aviso.secciones : []).map((s) => (
          <div key={s.titulo} className="flex flex-col gap-1">
            <h3 className={SUBTITULO}>{s.titulo}</h3>
            <p className={TEXTO}>{s.texto}</p>
          </div>
        ))}
        {!d.aceptadoEn && d.migracion && (
          <Button className="self-start" disabled={busy} onClick={() => perform(() => api.mutate("POST", "/privacy-notice/accept", { version: d.aviso.version }), "Listo: quedó registrado que leíste el aviso")}>
            Lo leí
          </Button>
        )}
        {d.aceptadoEn && (
          <Button variant="ghost" className="self-start" onClick={() => setAbierto(false)}>
            Cerrar
          </Button>
        )}
      </div>
    </Panel>
  );
}

// ───────── Configuración: WhatsApp ─────────
export function EstadoWhatsapp() {
  const query = useEvaluationQuery("/whatsapp/status");
  const d = query.data;
  return (
    <Panel title="Avisos por WhatsApp" description="Evaluación por responder, resultado publicado y acuse pendiente. El correo sigue saliendo como respaldo.">
      <QueryState query={query}>
        {d && (
          <div className={PILA}>
            {!d.configurado && <Notice tone="amber">{d.motivo}. Mientras tanto solo sale el correo.</Notice>}
            {!d.migracion && <Notice tone="amber">Falta preparar la base de datos de evaluaciones: no se mandará WhatsApp.</Notice>}
            {d.configurado && d.migracion && <Notice tone="green">Listo para enviar cuando enciendas «Avisos por WhatsApp» arriba.</Notice>}
            <details className="text-[13px] text-slate-600">
              <summary className="cursor-pointer font-semibold text-[#2563eb]">Mensajes aprobados por WhatsApp (no se pueden cambiar)</summary>
              <div className="mt-2 flex flex-col gap-2">
                {(Array.isArray(d.plantillas) ? d.plantillas : []).map((p) => (
                  <p key={p.nombre} className="m-0">
                    <strong className="text-slate-800">{p.nombre}</strong>: {p.cuerpo}
                  </p>
                ))}
              </div>
            </details>
            {d.ultimos30Dias?.length > 0 && (
              <p className={TEXTO}>
                Últimos 30 días: {d.ultimos30Dias.map((u) => `${u.n} ${u.estado === "sent" ? "enviados" : u.estado === "failed" ? "rechazados" : "pendientes"}`).join(" · ")}
              </p>
            )}
          </div>
        )}
      </QueryState>
    </Panel>
  );
}
