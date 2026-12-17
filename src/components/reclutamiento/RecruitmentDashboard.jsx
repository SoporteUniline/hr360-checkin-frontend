"use client";

// Tablero de Reclutamiento con el estándar ADAMIA (docs/homologacion.md, 01/12/2026): filtros en una fila sin tarjeta,
// una fila compacta de cifras (FranjaDatos, cada una lleva a su lista) y las gráficas y listas en secciones planas
// (SeccionFicha) dentro de una sola hoja blanca. Sin tarjetas de estadísticas grandes ni tarjetas dentro de tarjetas.
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, CalendarDays, Clock3, Inbox, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FILA_FILTROS, SECUNDARIO } from "@/components/tabla/estandar/estilos";
import { FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import {
  STAGES,
  vacancyStatus,
  formatDate,
  formatDateTime,
  localDate,
  interviewStatus,
} from "@/lib/reclutamiento/model";
import { useRecruitment } from "./RecruitmentContext";
import { Badge, COLOR_ETAPA, EmptyState, FiltroSelect } from "./RecruitmentUI";
import { RECRUITMENT_BASE as base, candidateHref, vacancyHref } from "./navigation";

const ENLACE = "inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold text-[#2563eb] hover:underline";
const RENGLON = "flex items-center gap-3 border-b border-slate-100 py-2.5 text-[13px] last:border-b-0 hover:bg-slate-50";

export default function RecruitmentDashboard() {
  const { data, createVacancy } = useRecruitment();
  const [period, setPeriod] = useState("30");
  const [vacancyId, setVacancyId] = useState("all");
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() - Number(period) + 1);
  start.setHours(0, 0, 0, 0);
  const vacancies = data.vacancies.filter((item) => vacancyId === "all" || item.id === vacancyId);
  const candidates = data.candidates.filter(
    (item) => vacancyId === "all" || item.vacancyId === vacancyId
  );
  const cohort = candidates.filter((item) => new Date(item.submittedAt) >= start);
  const recentHires = candidates.filter(
    (item) =>
      item.stage === "hired" &&
      item.hiring.completedAt &&
      new Date(item.hiring.completedAt) >= start
  );
  const unreviewed = candidates.filter((item) => item.stage === "new");
  const offers = candidates.filter((item) => item.stage === "offer");
  // Entrevistas = citas reales de la agenda de WhatsApp (sus candidatos llegaron por WhatsApp).
  const whatsapp = (data.whatsappCandidates || []).filter(
    (item) => vacancyId === "all" || item.vacancyId === vacancyId
  );
  const people = [...candidates, ...whatsapp];
  const interviews = data.interviews.filter(
    (item) => vacancyId === "all" || item.vacancyId === vacancyId
  );
  const overdue = interviews.filter((item) => interviewStatus(item) === "pending");
  const upcoming = interviews
    .filter((item) => interviewStatus(item) === "scheduled")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const events = data.events
    .map((event) => ({ ...event, candidate: candidates.find((item) => item.id === event.candidateId) }))
    .filter((event) => event.candidate)
    .slice(0, 5);
  const stages = STAGES.map((stage) => ({
    ...stage,
    count: candidates.filter((candidate) => candidate.stage === stage.id).length,
  }));
  const series = Array.from({ length: Number(period) }, (_, index) => {
    const date = new Date(start);
    date.setDate(date.getDate() + index);
    return {
      date,
      count: cohort.filter(
        (candidate) => localDate(new Date(candidate.submittedAt)) === localDate(date)
      ).length,
    };
  });
  const peak = Math.max(1, ...series.map((day) => day.count));
  const withVacancy = (url) => `${url}${url.includes("?") ? "&" : "?"}vacante=${vacancyId}`;
  const vacanciesUrl = `${base}/vacantes?estado=open${
    vacancyId === "all" ? "" : `&q=${encodeURIComponent(vacancies[0]?.title || "")}`
  }`;
  const openVacancies = vacancies.filter((vacancy) => vacancyStatus(vacancy) === "open");
  const metrics = [
    {
      label: "Vacantes publicadas",
      value: openVacancies.length,
      detail: "Recibiendo postulaciones ahora",
      href: vacanciesUrl,
    },
    {
      label: "Postulaciones recibidas",
      value: cohort.length,
      detail: `En los últimos ${period} días`,
      href: withVacancy(`${base}/candidatos?dias=${period}`),
    },
    {
      label: "Candidatos por revisar",
      value: unreviewed.length,
      detail: "Pendientes actuales",
      href: withVacancy(`${base}/candidatos?etapa=new`),
    },
    {
      label: "Contrataciones",
      value: recentHires.length,
      detail: `Completadas en los últimos ${period} días`,
      // (F1) Contrataciones vive en Candidatos. El periodo de la lista es por fecha de postulación, no de contratación:
      // se abren todas las contratadas, la más reciente primero.
      href: withVacancy(`${base}/candidatos?etapa=hired&orden=activity`),
    },
  ];
  const tasks = [
    {
      href: withVacancy(`${base}/candidatos?etapa=new`),
      icon: Inbox,
      title: `${unreviewed.length} perfiles por conocer`,
      text: "Revisa las postulaciones nuevas.",
    },
    {
      href: withVacancy(`${base}/candidatos?etapa=offer`),
      icon: UserCheck,
      title: `${offers.length} ofertas en preparación`,
      text: "Define el ingreso y los requisitos.",
    },
    {
      href: withVacancy(`${base}/entrevistas?estado=${overdue.length ? "pending" : "scheduled"}`),
      icon: CalendarDays,
      title: overdue.length ? `${overdue.length} entrevistas por registrar` : `${upcoming.length} próximas entrevistas`,
      text: overdue.length ? "Registra cómo terminó la conversación." : "Consulta tu agenda y prepárate.",
    },
  ];
  return (
    <div className="space-y-5" data-vista="tablero-reclutamiento">
      <div role="search" aria-label="Filtros del dashboard" className={FILA_FILTROS}>
        <FiltroSelect
          label="Vacante del dashboard"
          value={vacancyId}
          activo={vacancyId !== "all"}
          onChange={setVacancyId}
          opciones={[
            { id: "all", texto: "Todas las vacantes" },
            ...data.vacancies.map((vacancy) => ({ id: vacancy.id, texto: vacancy.title })),
          ]}
        />
        <FiltroSelect
          label="Periodo del dashboard"
          value={period}
          onChange={setPeriod}
          opciones={[
            { id: "7", texto: "Últimos 7 días" },
            { id: "30", texto: "Últimos 30 días" },
            { id: "90", texto: "Últimos 90 días" },
          ]}
        />
      </div>
      <FranjaDatos
        data-cifras-reclutamiento=""
        datos={metrics.map((metric) => ({
          etiqueta: metric.label,
          href: metric.href,
          valor: (
            <>
              <b className="text-[15px] font-bold tabular-nums text-slate-900">{metric.value}</b>{" "}
              <span className={SECUNDARIO}>{metric.detail}</span>
            </>
          ),
        }))}
      />
      <div className="grid gap-x-10 gap-y-5 rounded-2xl border border-slate-200 bg-white px-5 py-5 lg:grid-cols-2 lg:px-6">
        <SeccionFicha
          primera
          titulo="Tu proceso, de un vistazo"
          subtitulo={`Distribución actual de ${candidates.length} candidatos · todas las fechas`}
          acciones={
            <Link href={withVacancy(`${base}/candidatos?vista=kanban`)} className={ENLACE}>
              Ver tablero
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        >
          <div className="flex flex-col">
            {stages.map((stage) => (
              <Link
                key={stage.id}
                href={withVacancy(`${base}/candidatos?etapa=${stage.id}`)}
                className="grid grid-cols-[110px_1fr_32px_16px] items-center gap-3 rounded-lg px-1 py-2 hover:bg-slate-50"
              >
                <span><Badge stage={stage.id} /></span>
                <span className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      backgroundColor: COLOR_ETAPA[stage.id],
                      width: `${candidates.length ? (stage.count / candidates.length) * 100 : 0}%`,
                    }}
                  />
                </span>
                <strong className="text-right text-[13px] font-bold tabular-nums text-slate-800">{stage.count}</strong>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </SeccionFicha>
        <SeccionFicha
          primera
          className="border-t border-slate-100 pt-5 lg:border-t-0 lg:pt-0"
          titulo="¿Qué sigue hoy?"
          subtitulo="Pendientes actuales de las vacantes seleccionadas."
        >
          <div className="flex flex-col">
            {tasks.map((task) => (
              <Link key={task.title} href={task.href} className={RENGLON}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-[#2563eb]">
                  <task.icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-slate-800">{task.title}</span>
                  <span className={`block ${SECUNDARIO}`}>{task.text}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-[#2563eb]" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </SeccionFicha>
        <SeccionFicha
          titulo="Así llegan tus candidatos"
          subtitulo={`Postulaciones por día · últimos ${period} días`}
          acciones={
            <span className="text-[13px] text-slate-500">
              <b className="text-[15px] font-bold tabular-nums text-slate-900">{cohort.length}</b> postulaciones
            </span>
          }
        >
          <div
            className="flex h-[135px] items-end gap-1 border-b border-slate-200"
            role="img"
            aria-label={`${cohort.length} postulaciones en los últimos ${period} días. Máximo diario: ${Math.max(
              0,
              ...series.map((day) => day.count)
            )}.`}
          >
            {series.map((day) => (
              <div
                className="flex h-full min-w-px flex-1 items-end"
                key={localDate(day.date)}
                title={`${formatDate(localDate(day.date))}: ${day.count} postulaciones`}
              >
                <span
                  className={`mx-auto block w-full max-w-[45px] rounded-t ${day.count ? "bg-[#2563eb]/70" : "bg-slate-200"}`}
                  style={{ height: day.count ? `${Math.max(4, (day.count / peak) * 100)}%` : "2px" }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[12px] text-slate-400">
            <span>{formatDate(localDate(start))}</span>
            <span>Hoy</span>
          </div>
          <details className="mt-3 text-[13px] text-slate-600">
            <summary className="cursor-pointer font-semibold text-[#2563eb]">Ver cifras por fecha</summary>
            <div className="mt-3 grid max-h-[180px] grid-cols-2 gap-x-5 gap-y-1.5 overflow-auto sm:grid-cols-3">
              {series.map((day) => (
                <span key={localDate(day.date)} className="flex justify-between tabular-nums">
                  {formatDate(localDate(day.date))}
                  <strong className="font-semibold text-slate-800">{day.count}</strong>
                </span>
              ))}
            </div>
          </details>
        </SeccionFicha>
        <SeccionFicha
          titulo="Tu próxima conversación"
          acciones={
            <Link href={withVacancy(`${base}/entrevistas`)} className={ENLACE}>
              Ver agenda
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        >
          {upcoming.length ? (
            <div className="flex flex-col">
              {upcoming.slice(0, 3).map((item) => {
                const candidate = people.find((person) => person.id === item.candidateId);
                return (
                  <Link
                    key={item.id}
                    href={candidate ? candidateHref(candidate.id, "activity") : `${base}/entrevistas`}
                    className={RENGLON}
                  >
                    <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-blue-50 text-[#2563eb]">
                      <strong className="text-[15px] font-bold leading-none">{new Date(item.startsAt).getDate()}</strong>
                      <span className="text-[10.5px] uppercase">
                        {new Date(item.startsAt).toLocaleDateString("es-MX", { month: "short" })}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-slate-800">{candidate?.name || "Candidato de WhatsApp"}</span>
                      <span className={`block truncate ${SECUNDARIO}`}>
                        {data.vacancies.find((vacancy) => vacancy.id === item.vacancyId)?.title}
                      </span>
                      <span className="flex items-center gap-1 text-[12px] text-slate-500">
                        <Clock3 className="h-3 w-3" aria-hidden="true" />
                        {formatDateTime(item.startsAt)} · {item.duration} min
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="Espacio para conocer talento"
              description="Las entrevistas que agende el asistente de WhatsApp o tu equipo aparecen aquí."
            />
          )}
        </SeccionFicha>
        <SeccionFicha
          titulo="Vacantes en marcha"
          acciones={
            <Link href={vacanciesUrl} className={ENLACE}>
              Ver vacantes
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        >
          {openVacancies.length ? (
            <div className="flex flex-col">
              {openVacancies.slice(0, 4).map((vacancy) => (
                <Link href={vacancyHref(vacancy.id)} key={vacancy.id} className={RENGLON}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-slate-800">{vacancy.title}</span>
                    <span className={`block truncate ${SECUNDARIO}`}>
                      {data.branches.find((branch) => branch.id === vacancy.branchId)?.name || "Trabajo remoto"}
                    </span>
                  </span>
                  <span className="whitespace-nowrap tabular-nums text-slate-700">
                    <b className="font-semibold">
                      {candidates.filter((candidate) => candidate.vacancyId === vacancy.id).length}
                    </b>{" "}
                    candidatos
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={BriefcaseBusiness}
              title="Da el primer paso"
              description="Publica una vacante para comenzar a recibir perfiles."
            >
              <Button className="rounded-xl" onClick={createVacancy}>
                Crear vacante
              </Button>
            </EmptyState>
          )}
        </SeccionFicha>
        <SeccionFicha titulo="Últimos movimientos">
          {events.length ? (
            <div className="ml-1.5 flex flex-col gap-3 border-l border-slate-200 pl-4">
              {events.map((event) => (
                <Link
                  key={`${event.candidate.id}-${event.id}`}
                  href={candidateHref(event.candidate.id, "activity")}
                  className="relative block text-[13px] text-slate-700 before:absolute before:-left-[21px] before:top-1.5 before:h-2 before:w-2 before:rounded-full before:bg-[#2563eb] before:content-['']"
                >
                  <strong className="font-semibold text-slate-800">{event.candidate.name}</strong>
                  <span className="block">{event.text}</span>
                  <span className={`block text-[12px] ${SECUNDARIO}`}>{formatDateTime(event.at)}</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="m-0 text-[13px] text-slate-500">El historial se llenará al avanzar tus primeros candidatos.</p>
          )}
        </SeccionFicha>
      </div>
    </div>
  );
}
