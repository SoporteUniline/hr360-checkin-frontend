"use client";

// Expediente del candidato (postulaciones de la página y de WhatsApp, mismo proceso): respuestas, notas, historial,
// etapa y «Contratar». Los de WhatsApp sin proceso se ven en solo lectura.
// Estándar de fichas ADAMIA (docs/estandar-fichas.md, 01/12/2026): EncabezadoFicha («← Candidatos») → FranjaDatos →
// avisos (sugerencia del agente, aviso por WhatsApp) → etapa → PestanasFicha → SeccionFicha + Campos.
import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, MessageCircle, Plus, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  Campo,
  Campos,
  EncabezadoFicha,
  FranjaDatos,
  PestanasFicha,
  SeccionFicha,
} from "@/components/ficha/estandar/Ficha";
import { SECUNDARIO } from "@/components/tabla/estandar/estilos";
import { STAGES, formatDate, formatDateTime } from "@/lib/reclutamiento/model";
import { mensajeError, urlConversacion, urlEmpleado, urlWhatsappCandidato } from "@/lib/reclutamiento/adaptador.mjs";
import { usePostulacion } from "@/hooks/useReclutamiento";
import { Modal, iniciales, tonoEtapa } from "./RecruitmentUI";
import { useRecruitment } from "./RecruitmentContext";
import HiringForm from "./HiringForm";
import { AvisoWhatsapp, DialogoDescartar, EntrevistaAgente, RespuestasAgente, SugerenciaAgente } from "./ProcesoWhatsapp";
import RespuestasCandidato from "./respuestas/RespuestasCandidato";
import { ENTREVISTAS_REAL, RECRUITMENT_BASE, vacancyHref } from "./navigation";
import { useEntrevistaCandidato } from "./EntrevistaCandidato";
import PasosProceso from "./PasosProceso";
import BotonVerCv from "./BotonVerCv";
import DocumentosCandidato, { useDocumentosCandidato } from "./DocumentosCandidato";

const BOTON = "h-9 rounded-xl text-[13px]";
const CONTROL =
  "h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-800 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-500";
const TONO_CALIFICACION = { califica: "exito", no_califica: "neutro" };

// Envoltura: en la página, una ficha (región con nombre para lectores de pantalla); fuera de ella, una ventana.
function Superficie({ embedded, title, description, onClose, children }) {
  if (embedded)
    return (
      <section aria-label={title} className="space-y-5" data-ficha="candidato">
        {children}
      </section>
    );
  return (
    <Modal title={title} description={description} onClose={onClose}>
      <div className="space-y-5">{children}</div>
    </Modal>
  );
}

function WhatsappCandidate({ candidate, vacancy, onClose, embedded, volver }) {
  const { startWhatsapp, openCandidate } = useRecruitment();
  const [starting, setStarting] = useState(false);
  const entrevista = useEntrevistaCandidato(candidate.conversationId);
  const start = async () => {
    setStarting(true);
    const id = await startWhatsapp(candidate.interviewId);
    setStarting(false);
    if (id) openCandidate(id);
  };
  return (
    <Superficie
      embedded={embedded}
      title="Candidato de WhatsApp"
      description={`${vacancy?.title || "Vacante"} · entrevista del asistente`}
      onClose={onClose}
    >
      <EncabezadoFicha
        volver={embedded ? volver : null}
        titulo={candidate.name}
        iniciales={iniciales(candidate.name)}
        subtitulo={`Candidato de WhatsApp · ${vacancy?.title || "Vacante"} · entrevista del asistente`}
        estado={{ texto: candidate.ratingLabel, tono: TONO_CALIFICACION[candidate.rating] || "aviso", dato: candidate.rating }}
        acciones={
          <>
            {entrevista.boton}
            {candidate.canStart ? (
              <Button className={BOTON} onClick={start} loading={starting} disabled={starting} data-iniciar-proceso="">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Iniciar proceso
              </Button>
            ) : null}
            <Button className={BOTON} variant={candidate.canStart ? "outline" : undefined} asChild>
              <Link href={urlConversacion(candidate.conversationId)}>
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Abrir conversación
              </Link>
            </Button>
          </>
        }
      />
      <FranjaDatos
        datos={[
          { etiqueta: "Teléfono", valor: candidate.phone || "Sin teléfono" },
          {
            etiqueta: "Vacante",
            valor: vacancy?.title || "Vacante",
            href: vacancy ? vacancyHref(vacancy.id) : undefined,
          },
          { etiqueta: "Escribió el", valor: formatDate(candidate.submittedAt) },
        ]}
      />
      {entrevista.tarjeta}
      {entrevista.archivos}
      <SeccionFicha
        primera
        titulo="Resumen de la entrevista"
        acciones={
          <Button variant="outline" className={BOTON} asChild>
            <Link href={ENTREVISTAS_REAL}>
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Ver agenda de entrevistas
            </Link>
          </Button>
        }
      >
        <p className="m-0 whitespace-pre-wrap text-[13px] text-slate-800">
          {candidate.summary || "El asistente aún no termina la entrevista."}
        </p>
      </SeccionFicha>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-[13px] text-slate-500">
          {candidate.canStart
            ? "Aceptó el aviso de privacidad: puedes llevarlo en el proceso de selección."
            : "Aún no acepta el aviso de privacidad; su conversación sigue en la bandeja de WhatsApp."}
        </span>
        <Button variant="outline" className={BOTON} onClick={onClose}>
          {embedded ? `Volver a ${volver.texto.toLowerCase()}` : "Cerrar"}
        </Button>
      </div>
    </Superficie>
  );
}

export default function CandidatePanel({
  candidate,
  vacancy,
  data,
  onClose,
  initialTab = "profile",
  embedded = false,
  // «←» de la ficha: a donde se venía (lista, vacante, selección o contrataciones). Por omisión, Candidatos.
  volver = { href: `${RECRUITMENT_BASE}/candidatos`, texto: "Candidatos" },
}) {
  if (candidate.readOnly)
    return (
      <WhatsappCandidate
        candidate={candidate}
        vacancy={vacancy}
        onClose={onClose}
        embedded={embedded}
        volver={volver}
      />
    );
  return (
    <WebCandidate
      candidate={candidate}
      vacancy={vacancy}
      data={data}
      onClose={onClose}
      initialTab={initialTab}
      embedded={embedded}
      volver={volver}
    />
  );
}

// Datos que siempre se piden (no son del cuestionario).
const BASE = new Set(["name", "email", "phone", "cv"]);
const valorRespuesta = (answer) =>
  answer.type === "file"
    ? answer.value
      ? "Currículum recibido · ábrelo con «Ver CV» arriba."
      : "Sin archivo adjunto"
    : Array.isArray(answer.value)
    ? answer.value.join(", ") || "Sin respuesta"
    : String(answer.value ?? "") || "Sin respuesta";

// Vista de antes de las respuestas de la página (si «Respuestas» del cuestionario no está disponible).
function RespuestasFormulario({ answers, version }) {
  if (!answers.length) return null;
  return (
    <SeccionFicha primera titulo="Respuestas del formulario" subtitulo={`Formulario versión ${version}. Estas respuestas conservan las preguntas tal como se enviaron.`}>
      <Campos columnas={2}>
        {answers.map((answer) => (
          <Campo key={answer.id} etiqueta={answer.label}>
            <span className="whitespace-pre-wrap">{valorRespuesta(answer)}</span>
          </Campo>
        ))}
      </Campos>
    </SeccionFicha>
  );
}

function WebCandidate({ candidate, vacancy, data, onClose, initialTab, embedded, volver }) {
  const recruitment = useRecruitment();
  const { changeStage, addNote } = recruitment;
  const { detail, error: detailError, isLoading } = usePostulacion(candidate.id, candidate);
  const person = detail || candidate;
  const wa = person.origin === "whatsapp" ? person.whatsapp : null;
  const entrevista = useEntrevistaCandidato(wa?.conversationId);
  const verCv = person.hasCv ? <BotonVerCv idPostulacion={person.id} nombre={person.name} /> : null;
  const escribirWhatsapp = wa ? null : urlWhatsappCandidato(person.phone, { nombre: person.name, vacante: vacancy?.title });
  const [tab, setTab] = useState(initialTab);
  const [note, setNote] = useState("");
  const [discard, setDiscard] = useState(false);
  const [savingStage, setSavingStage] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [askDiscard, setAskDiscard] = useState(false);
  // Aviso por WhatsApp pendiente de confirmar (después de contratar, descartar u ofrecer).
  const [notice, setNotice] = useState(null);
  useEffect(() => setTab(initialTab), [initialTab]);
  const moveTo = async (stage, options) => {
    setSavingStage(true);
    const ok = await changeStage(person.id, stage, options);
    setSavingStage(false);
    if (ok && wa && (stage === "offer" || stage === "rejected")) setNotice(stage === "offer" ? "oferta" : "descartado");
    return ok;
  };
  const noticeData = {
    nombre: person.name,
    vacante: vacancy?.title,
    empresa: data.company,
    fechaIngreso: person.hiring.startDate,
    sucursal: data.branches.find((branch) => branch.id === person.hiring.branchId)?.name,
  };
  const saveNote = async () => {
    if (!note.trim()) return;
    setSavingNote(true);
    if (await addNote(person.id, note.trim())) setNote("");
    setSavingNote(false);
  };
  const close = () => {
    if (note.trim()) setDiscard(true);
    else onClose();
  };
  const hired = person.stage === "hired";
  // (18/12/2026) Documentos del candidato: «Contratar» se atenúa hasta aprobar los obligatorios que se le pidieron.
  const documentos = useDocumentosCandidato(person.id, data.companyId);
  const stage = STAGES.find((item) => item.id === person.stage);
  const hiringBranch = data.branches.find((branch) => branch.id === person.hiring.branchId);
  return (
    <Superficie
      embedded={embedded}
      title="Expediente del candidato"
      description={`${vacancy?.title || "Vacante"} · ${person.source}`}
      onClose={close}
    >
      <EncabezadoFicha
        volver={embedded ? volver : null}
        titulo={person.name}
        iniciales={iniciales(person.name)}
        subtitulo={`${wa && !wa.linkedToWeb ? "Llegó por WhatsApp el" : "Postulación del"} ${formatDate(person.submittedAt)} · ${vacancy?.title || "Vacante"} · ${person.source}`}
        estado={{ texto: stage?.singular || person.stage, tono: tonoEtapa(person.stage), dato: person.stage }}
        acciones={
          <>
            {entrevista.boton}
            {verCv}
            {wa?.conversationId ? (
              <BotonTexto accion="chat" etiqueta="Abrir chat" Icono={MessageCircle} variante="secundario" href={urlConversacion(wa.conversationId)} data-abrir-chat="" />
            ) : escribirWhatsapp ? (
              // Llegó por la página: RH le escribe desde su propio WhatsApp (sin el agente).
              <BotonTexto accion="chat" etiqueta="Escribir por WhatsApp" Icono={MessageCircle} variante="secundario" href={escribirWhatsapp}
                target="_blank" rel="noopener noreferrer" data-escribir-whatsapp="" />
            ) : null}
          </>
        }
      />
      <FranjaDatos
        datos={[
          {
            etiqueta: "Vacante",
            valor: vacancy?.title || "Vacante",
            href: vacancy ? vacancyHref(vacancy.id) : undefined,
          },
          { etiqueta: "Correo", valor: person.email || "Sin correo" },
          { etiqueta: "Teléfono", valor: person.phone || "Sin teléfono" },
          { etiqueta: "Origen", valor: person.source },
          { etiqueta: "Postulación", valor: formatDate(person.submittedAt) },
          { etiqueta: "Ingreso", valor: person.hiring.startDate ? formatDate(person.hiring.startDate) : "Por definir" },
        ]}
      />
      {wa?.suggestion && !hired ? (
        <SugerenciaAgente
          suggestion={wa.suggestion}
          busy={savingStage}
          onAccept={() => moveTo(wa.suggestion.stage, { sugerencia: true })}
        />
      ) : null}
      {notice && wa ? (
        <AvisoWhatsapp
          key={notice}
          tipo={notice}
          conversationId={wa.conversationId}
          windowOpen={wa.windowOpen}
          template={wa.template}
          datos={noticeData}
          onDone={(sent) => { if (!sent) setNotice(null); }}
        />
      ) : null}
      {detailError && (
        <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-900" role="alert">
          {mensajeError(detailError, "No se pudo cargar el expediente completo.")}
        </p>
      )}
      <PasosProceso
        etapa={person.stage}
        accion={
          <div className="flex items-center gap-2">
            <label htmlFor={`etapa-${person.id}`} className="whitespace-nowrap text-[13px] text-slate-500">
              Mover a
            </label>
            <select
              id={`etapa-${person.id}`}
              className={`${CONTROL} w-auto min-w-[150px] max-sm:h-11`}
              value={person.stage}
              disabled={hired || savingStage}
              onChange={(event) => {
                // Descartar pide el motivo (opcional) antes de guardar.
                if (event.target.value === "rejected") setAskDiscard(true);
                else moveTo(event.target.value);
              }}
            >
              {STAGES.map((item) => (
                <option key={item.id} value={item.id} disabled={item.id === "hired"}>
                  {item.singular}
                </option>
              ))}
            </select>
          </div>
        }
      />
      {entrevista.tarjeta}
      <PestanasFicha
        etiqueta="Secciones del expediente"
        valor={tab}
        onElegir={setTab}
        pestanas={[
          { id: "profile", texto: "Respuestas" },
          { id: "activity", texto: "Seguimiento", n: person.notes.length },
          { id: "documents", texto: "Documentos", n: documentos.proceso?.por_revisar || undefined },
          { id: "hiring", texto: "Contratar" },
        ]}
      />
      {tab === "profile" && (
        <div className="space-y-5" role="tabpanel">
          {wa ? <EntrevistaAgente whatsapp={wa} conRespuestas={false} /> : null}
          {entrevista.archivos}
          {!detail && isLoading ? (
            <p className="m-0 flex items-center gap-2 text-[13px] text-slate-500" role="status">
              <Loader2 className="size-4 animate-spin" /> Cargando respuestas…
            </p>
          ) : (
            <>
              {/* (OT-004 · F2c) Una sola lista del cuestionario; sin la migración, la vista de antes. */}
              <RespuestasCandidato
                idPostulacion={person.id}
                respaldo={
                  <>
                    {wa ? <RespuestasAgente answers={wa.answers} /> : null}
                    <RespuestasFormulario answers={person.answers.filter((a) => !BASE.has(a.id))} version={person.formVersion} />
                  </>
                }
              />
              <SeccionFicha titulo="Datos de contacto">
                <Campos columnas={2}>
                  {person.answers.filter((a) => BASE.has(a.id)).map((answer) => (
                    <Campo key={answer.id} etiqueta={answer.label}>
                      <span className="whitespace-pre-wrap">{valorRespuesta(answer)}</span>
                    </Campo>
                  ))}
                </Campos>
              </SeccionFicha>
            </>
          )}
        </div>
      )}
      {tab === "activity" && (
        <div className="space-y-5" role="tabpanel">
          <SeccionFicha primera titulo="Notas del equipo" subtitulo="Internas · el candidato no las ve">
            <div className="flex max-w-3xl flex-col gap-2">
              <label htmlFor={`nota-${person.id}`} className="text-[13px] text-slate-500">
                Agregar una nota
              </label>
              <textarea
                id={`nota-${person.id}`}
                className="min-h-[88px] w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-blue-100"
                placeholder="Ej. Buen manejo de herramientas administrativas…"
                value={note}
                maxLength={3000}
                onChange={(event) => setNote(event.target.value)}
              />
              <div>
                <Button onClick={saveNote} disabled={!note.trim() || savingNote} loading={savingNote} className={BOTON}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Guardar nota
                </Button>
              </div>
            </div>
            {person.notes.length ? (
              <ul className="m-0 mt-4 flex list-none flex-col p-0">
                {[...person.notes].reverse().map((item) => (
                  <li key={item.id} className="whitespace-pre-wrap break-words border-t border-slate-100 py-3 text-[13px] text-slate-800">
                    {item.text}
                    <div className={`mt-1 text-[12px] ${SECUNDARIO}`}>
                      {item.author ? `${item.author} · ` : ""}
                      {formatDateTime(item.at)}
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </SeccionFicha>
          <SeccionFicha
            titulo="Entrevistas"
            subtitulo="Las entrevistas se agendan en la agenda de WhatsApp de la vacante. Mueve a la persona a «Entrevista» para llevar el seguimiento aquí."
            acciones={
              <Button variant="outline" className={BOTON} asChild>
                <Link href={ENTREVISTAS_REAL}>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Abrir agenda de entrevistas
                </Link>
              </Button>
            }
          >
            {null}
          </SeccionFicha>
          <SeccionFicha titulo="Historial del proceso">
            <div className="ml-1.5 flex flex-col gap-3 border-l border-slate-200 pl-4">
              {[...person.activity].reverse().map((event) => (
                <div
                  key={event.id}
                  className="relative text-[13px] text-slate-700 before:absolute before:-left-[21px] before:top-1.5 before:h-2 before:w-2 before:rounded-full before:bg-[#2563eb] before:content-['']"
                >
                  {event.text}
                  <div className={`text-[12px] ${SECUNDARIO}`}>
                    {event.author ? `${event.author} · ` : ""}
                    {formatDateTime(event.at)}
                  </div>
                </div>
              ))}
              {!person.activity.length && (
                <p className="m-0 text-[13px] text-slate-500">{isLoading ? "Cargando historial…" : "Sin movimientos."}</p>
              )}
            </div>
          </SeccionFicha>
        </div>
      )}
      {tab === "documents" && (
        <div role="tabpanel">
          <DocumentosCandidato person={person} vacancy={vacancy} idEmpresa={data.companyId} empresa={data.company} />
        </div>
      )}
      {tab === "hiring" && (
        <div role="tabpanel">
          {hired ? (
            <SeccionFicha
              primera
              titulo="Contratación completada"
              subtitulo={
                person.hiring.employeeId
                  ? `${person.hiring.existingEmployee ? "Se usó su ficha de empleado existente." : "Se creó su ficha de empleado."}${
                      person.employee?.name ? ` ${person.employee.name} · ${person.employee.status}` : ""
                    }`
                  : null
              }
              acciones={
                person.hiring.employeeId ? (
                  <Button variant="outline" className={BOTON} asChild>
                    <Link href={urlEmpleado(person.hiring.employeeId)}>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      Ver ficha del empleado
                    </Link>
                  </Button>
                ) : null
              }
            >
              <Campos>
                <Campo etiqueta="Ingreso" valor={formatDate(person.hiring.startDate)} />
                <Campo etiqueta="Sucursal" valor={hiringBranch?.name} />
              </Campos>
            </SeccionFicha>
          ) : (
            <HiringForm
              key={`${person.id}-${person.stage}`}
              person={person}
              branches={data.branches}
              vacancy={vacancy}
              actions={recruitment}
              bloqueo={documentos.estado.bloqueaContratar ? documentos.estado.textoBloqueo : ""}
              onHired={() => { documentos.mutate(); if (wa) setNotice("contratado"); }}
            />
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        {discard ? (
          <>
            <span className="text-[13px] text-slate-500">Tienes una nota sin guardar.</span>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className={BOTON} onClick={() => setDiscard(false)}>
                Continuar
              </Button>
              <Button variant="destructive" className={BOTON} onClick={onClose}>
                Salir sin guardar
              </Button>
            </div>
          </>
        ) : (
          <>
            <span className="text-[13px] text-slate-500">Los cambios los ve todo tu equipo.</span>
            <Button variant="outline" className={BOTON} onClick={close}>
              {embedded ? `Volver a ${volver.texto.toLowerCase()}` : "Cerrar"}
            </Button>
          </>
        )}
      </div>
      {askDiscard ? (
        <DialogoDescartar
          name={person.name}
          whatsapp={Boolean(wa)}
          onClose={() => setAskDiscard(false)}
          onConfirm={(motivo) => moveTo("rejected", { motivo })}
        />
      ) : null}
    </Superficie>
  );
}
