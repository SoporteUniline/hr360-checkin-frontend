"use client";

// Detalle de una vacante con el estándar de fichas ADAMIA (docs/estandar-fichas.md, 01/12/2026):
// EncabezadoFicha («← Vacantes», estado, Editar y «⋯») → FranjaDatos → PestanasFicha (?seccion=…) → SeccionFicha.
// Mismas acciones, diálogos y componentes de WhatsApp de antes.
import { useState } from "react";
import Link from "next/link";
import { CalendarDays, ClipboardCheck, ExternalLink, ListChecks, MessageCircle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  AvisoFicha,
  Campo,
  Campos,
  EncabezadoFicha,
  FranjaDatos,
  PestanasFicha,
  SeccionFicha,
} from "@/components/ficha/estandar/Ficha";
import {
  CELDA_ACCIONES,
  CELDA_NOMBRE,
  DESPLAZA_TABLA,
  FILA,
  FILA_CLIC,
  FILA_ENCABEZADO,
  SECUNDARIO,
  TARJETA_TABLA,
  TH,
  TH_ACCIONES,
  TH_NOMBRE,
  etiqueta,
} from "@/components/tabla/estandar/estilos";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import { VACANCY_STATUSES, vacancyStatus, formatDate, money, textOf } from "@/lib/reclutamiento/model";
import { tonoVacante } from "./RecruitmentUI";
import { RichDescription } from "./RichTextEditor";
import { accionesVacante } from "./VacanciesView";
import CandidatesView from "./CandidatesView";
import PublicationPanel, { previewPath } from "./PublicationPanel";
import { RECRUITMENT_BASE } from "./navigation";
// WhatsApp de la vacante: se reutilizan los componentes reales de la bandeja (enlace, entrevista y agenda).
import { EnlaceVacanteEnLinea } from "@/components/whatsapp/EnlaceWhatsappVacante";
import EditorEntrevista from "@/components/whatsapp/EditorEntrevista";
import AgendaVacante from "@/components/whatsapp/AgendaVacante";
import EditorRequisitos from "@/components/whatsapp/EditorRequisitos";

const BOTON = "h-9 rounded-xl text-[13px]";

export default function VacancyDetail({
  vacancy,
  data,
  empresa,
  tab,
  setTab,
  onAction,
  onCandidate,
  onSave,
  onCreate,
}) {
  const [dialog, setDialog] = useState(null);
  const candidates = data.candidates.filter((item) => item.vacancyId === vacancy.id);
  // Sin proceso (solo lectura) + los de WhatsApp que ya son postulaciones (mismo proceso que la página).
  const waReadOnly = (data.whatsappCandidates || []).filter((item) => item.vacancyId === vacancy.id);
  const whatsapp = [...candidates.filter((item) => item.origin === "whatsapp"), ...waReadOnly];
  const status = vacancyStatus(vacancy);
  const live = status === "open";
  const branch = data.branches.find((item) => item.id === vacancy.branchId);
  const modality = data.modalities.find((item) => item.id === vacancy.modalityId);
  const lugares = vacancy.unlimited
    ? "Sin límite"
    : `${vacancy.remaining} de ${vacancy.openings} disponibles`;
  const sueldo =
    vacancy.showSalary && vacancy.salaryFrom
      ? `${money(vacancy.salaryFrom)}${vacancy.salaryTo ? ` – ${money(vacancy.salaryTo)}` : ""} MXN`
      : vacancy.salaryText || "No se muestra";
  // «Editar» a la vista; «Cerrar vacante» (la destructiva) también; lo demás en «⋯».
  const todas = accionesVacante(vacancy, onAction);
  const cerrar = todas.find((item) => item.accion === "cerrar");
  const menu = [
    ...todas.filter((item) => !["editar", "cerrar"].includes(item.accion)),
    onCreate ? { accion: "nueva", etiqueta: "Nueva vacante", Icono: Plus, onClick: onCreate } : null,
  ].filter(Boolean);
  return (
    <div className="space-y-5" data-ficha="vacante">
      <EncabezadoFicha
        volver={{ href: `${RECRUITMENT_BASE}/vacantes`, texto: "Vacantes" }}
        titulo={vacancy.title}
        subtitulo={`${branch?.name || "Sin sucursal"} · ${modality?.name || vacancy.modalityText || "Sin modalidad"} · ${
          vacancy.unlimited
            ? "Sin límite de lugares"
            : `${vacancy.openings} ${Number(vacancy.openings) === 1 ? "lugar" : "lugares"}`
        }`}
        estado={{ texto: VACANCY_STATUSES[status]?.label, tono: tonoVacante(status), dato: status }}
        acciones={
          <>
            <BotonTexto accion="editar" variante="primario" onClick={() => onAction("edit", vacancy)} />
            {live && vacancy.slug && (
              <BotonTexto
                accion="publica"
                etiqueta="Página pública"
                Icono={ExternalLink}
                variante="secundario"
                href={previewPath(vacancy)}
                target="_blank"
                rel="noopener noreferrer"
              />
            )}
            {cerrar && <BotonTexto accion="cerrar" etiqueta={cerrar.etiqueta} Icono={cerrar.Icono} variante="peligro" onClick={cerrar.onClick} />}
          </>
        }
        menu={menu}
      />
      <FranjaDatos
        datos={[
          { etiqueta: "Sucursal", valor: branch?.name || "Sin sucursal" },
          { etiqueta: "Modalidad", valor: modality?.name || vacancy.modalityText || "Sin modalidad" },
          { etiqueta: "Jornada", valor: vacancy.employmentType },
          { etiqueta: "Lugares", valor: lugares },
          { etiqueta: "Sueldo mensual", valor: sueldo },
          { etiqueta: "Cierre", valor: formatDate(vacancy.closesOn) },
          {
            etiqueta: "Candidatos",
            valor: candidates.length + waReadOnly.length,
            destacado: true,
            onClick: () => setTab("candidates"),
          },
        ]}
      />
      {status === "draft" && !textOf(vacancy.description) ? (
        <AvisoFicha accion={{ texto: "Editar vacante", onClick: () => onAction("edit", vacancy) }}>
          Agrega la descripción para completar este borrador.
        </AvisoFicha>
      ) : null}
      <PestanasFicha
        etiqueta="Secciones de la vacante"
        valor={tab}
        onElegir={setTab}
        pestanas={[
          { id: "vacancy", texto: "Vacante" },
          { id: "form", texto: "Formulario", n: vacancy.questions.length },
          { id: "candidates", texto: "Candidatos", n: candidates.length + waReadOnly.length },
          { id: "whatsapp", texto: "WhatsApp" },
          { id: "publication", texto: "Publicación" },
        ]}
      />
      {tab === "vacancy" && (
        <div className="space-y-5" role="tabpanel">
          <SeccionFicha primera titulo="Acerca del puesto" onEditar={() => onAction("edit", vacancy)}>
            <RichDescription value={vacancy.description} />
            {!textOf(vacancy.description) && (
              <p className="m-0 text-[13px] italic text-slate-400">Agrega la descripción para completar este borrador.</p>
            )}
          </SeccionFicha>
          <SeccionFicha
            titulo="Tu proceso de selección"
            acciones={
              <Button variant="outline" className={BOTON} onClick={() => setTab("candidates")}>
                Revisar candidatos
              </Button>
            }
          >
            <Campos columnas={4}>
              <Campo etiqueta="Candidatos recibidos" valor={candidates.length} />
              <Campo
                etiqueta="Pendientes de revisar"
                valor={candidates.filter((candidate) => candidate.stage === "new").length}
              />
              <Campo etiqueta="Llegaron por WhatsApp" valor={whatsapp.length} />
              <Campo
                etiqueta="Contrataciones"
                valor={candidates.filter((candidate) => candidate.stage === "hired").length}
              />
            </Campos>
          </SeccionFicha>
        </div>
      )}
      {tab === "form" && (
        <div role="tabpanel">
          <SeccionFicha
            primera
            titulo="Formulario de postulación"
            subtitulo={`Versión ${vacancy.formVersion} · ${vacancy.questions.length} preguntas. La edición permite agregar preguntas y cambiar su orden. Las respuestas recibidas conservan su versión original.`}
            onEditar={() => onAction("form", vacancy)}
            textoEditar="Editar formulario"
          >
            <div className={TARJETA_TABLA}>
              <div className={DESPLAZA_TABLA}>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th scope="col" className={`${TH} w-12`}>#</th>
                      <th scope="col" className={TH}>Pregunta</th>
                      <th scope="col" className={TH}>Respuesta</th>
                      <th scope="col" className={TH}>Opciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vacancy.questions.map((question, index) => (
                      <tr key={question.id} className={FILA}>
                        <td className="text-slate-400">{index + 1}</td>
                        <td className="!whitespace-normal font-semibold text-slate-800">{question.label}</td>
                        <td>
                          <span className={etiqueta(question.required ? "info" : "neutro")}>
                            {question.required ? "Obligatoria" : "Opcional"}
                          </span>
                        </td>
                        <td className="!whitespace-normal">
                          {question.options ? question.options.join(" / ") : <span className={SECUNDARIO}>—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </SeccionFicha>
        </div>
      )}
      {tab === "candidates" && (
        <div role="tabpanel">
          <CandidatesView data={data} vacancyId={vacancy.id} onOpen={onCandidate} />
        </div>
      )}
      {tab === "publication" && (
        <div role="tabpanel">
          <PublicationPanel
            key={vacancy.id}
            vacancy={vacancy}
            company={data.company}
            publishesBoard={data.publishesBoard}
            onSave={onSave}
          />
        </div>
      )}
      {tab === "whatsapp" && (
        <div className="space-y-5" role="tabpanel">
          <SeccionFicha
            primera
            titulo="Enlace de WhatsApp"
            subtitulo="Quien escribe con este enlace llega a tu bandeja de WhatsApp; el asistente le hace las preguntas de la entrevista y agenda según la agenda de la vacante."
          >
            {live ? (
              <EnlaceVacanteEnLinea
                idVacante={vacancy.id}
                titulo={vacancy.title}
                slug={vacancy.slug}
                acciones={
                  <>
                    <Button type="button" variant="outline" className={BOTON} onClick={() => setDialog("interview")}>
                      <ListChecks className="h-4 w-4" aria-hidden="true" />
                      Preguntas de la entrevista
                    </Button>
                    <Button type="button" variant="outline" className={BOTON} onClick={() => setDialog("agenda")}>
                      <CalendarDays className="h-4 w-4" aria-hidden="true" />
                      Agenda
                    </Button>
                    <Button type="button" variant="outline" className={BOTON} onClick={() => setDialog("requisitos")}>
                      <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                      Requisitos
                    </Button>
                  </>
                }
              />
            ) : (
              <p className="m-0 text-[13px] text-slate-500">
                Publica la vacante para compartir su enlace de WhatsApp. El asistente solo
                entrevista en vacantes abiertas.
              </p>
            )}
          </SeccionFicha>
          <SeccionFicha
            titulo={`Candidatos de WhatsApp · ${whatsapp.length}`}
            acciones={
              <Button variant="outline" className={BOTON} asChild>
                <Link href="/panel/whatsapp">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Abrir bandeja de WhatsApp
                </Link>
              </Button>
            }
          >
            {whatsapp.length ? (
              <div className={TARJETA_TABLA}>
                <div className={DESPLAZA_TABLA}>
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className={FILA_ENCABEZADO}>
                        <th scope="col" className={TH_NOMBRE}>Candidato</th>
                        <th scope="col" className={TH}>Calificación del asistente</th>
                        <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {whatsapp.slice(0, 6).map((item) => (
                        <tr key={item.id} className={FILA_CLIC} onClick={() => onCandidate(item.id)}>
                          <td className={CELDA_NOMBRE}>{item.name}</td>
                          <td>{item.whatsapp?.ratingLabel || item.ratingLabel}</td>
                          <td className={CELDA_ACCIONES}>
                            <AccionesFila acciones={[{ accion: "ver", etiqueta: `Ver a ${item.name}`, onClick: () => onCandidate(item.id) }]} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p className="m-0 text-[13px] text-slate-500">Aún no llegan candidatos por WhatsApp a esta vacante.</p>
            )}
          </SeccionFicha>
          <EditorEntrevista
            abierto={dialog === "interview"}
            onCambiar={(open) => !open && setDialog(null)}
            idVacante={vacancy.id}
            titulo={vacancy.title}
          />
          <EditorRequisitos
            abierto={dialog === "requisitos"}
            onCambiar={(open) => !open && setDialog(null)}
            idVacante={vacancy.id}
            titulo={vacancy.title}
          />
          <AgendaVacante
            abierto={dialog === "agenda"}
            onCambiar={(open) => !open && setDialog(null)}
            idVacante={vacancy.id}
            titulo={vacancy.title}
            idEmpresa={empresa}
          />
        </div>
      )}
    </div>
  );
}
