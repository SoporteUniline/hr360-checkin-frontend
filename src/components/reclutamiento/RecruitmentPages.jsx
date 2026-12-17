"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { VACANCY_STATUSES } from "@/lib/reclutamiento/model";
import { textoVolver, volverSeguro } from "@/lib/reclutamiento/regreso.mjs";
import { useRecruitment } from "./RecruitmentContext";
import { EmptyState } from "./RecruitmentUI";
import { RECRUITMENT_BASE as base, vacancyHref, vacancyTab } from "./navigation";
import VacanciesView from "./VacanciesView";
import { InterruptorBolsa } from "@/components/whatsapp/EnlacesVacantes";
import VacancyDetail from "./VacancyDetail";
import CandidatesView from "./CandidatesView";
import CandidatePanel from "./CandidatePanel";
import CatalogDialog from "./CatalogDialog";

export function VacanciesPage() {
  const { data, empresa, vacancyFilters, setVacancyFilters, action, openVacancy, createVacancy } =
    useRecruitment();
  const params = useSearchParams();
  const status = params.get("estado");
  const query = params.get("q");
  useEffect(() => {
    if (status || query)
      setVacancyFilters({
        query: query || "",
        status: VACANCY_STATUSES[status] ? status : "all",
        modality: "all",
        page: 1,
      });
  }, [status, query, setVacancyFilters]);
  // «Publicar mis vacantes en la bolsa de trabajo» a la vista, donde se crean las vacantes (antes solo estaba en
  // Conversaciones → Enlaces de vacantes, que sigue igual).
  return (
    <div className="space-y-5">
      {empresa ? <InterruptorBolsa idEmpresa={empresa} /> : null}
      <VacanciesView
        data={data}
        filters={vacancyFilters}
        setFilters={setVacancyFilters}
        onAction={action}
        onOpen={openVacancy}
        onCreate={createVacancy}
      />
    </div>
  );
}
export function VacancyRecord({ vacancyId }) {
  const { data, empresa, action, openCandidate, saveVacancy, createVacancy } = useRecruitment();
  const router = useRouter();
  const params = useSearchParams();
  const seccion = params.get("seccion");
  const tab = vacancyTab(seccion);
  // ?seccion=vacancy|form|whatsapp de antes → ?seccion=configuracion, conservando el resto de la dirección.
  useEffect(() => {
    if (!["vacancy", "form", "whatsapp"].includes(seccion)) return;
    const p = new URLSearchParams(params.toString());
    p.set("seccion", "configuracion");
    router.replace(`${base}/vacantes/${encodeURIComponent(vacancyId)}?${p}`, { scroll: false });
  }, [seccion, params, router, vacancyId]);
  const vacancy = data.vacancies.find((item) => item.id === vacancyId);
  if (!vacancy) return <MissingRecord href={`${base}/vacantes`} label="Volver a vacantes" />;
  return (
    <VacancyDetail
      vacancy={vacancy}
      data={data}
      empresa={empresa}
      tab={tab}
      setTab={(value) => router.replace(vacancyHref(vacancyId, value), { scroll: false })}
      onAction={action}
      onCandidate={openCandidate}
      onSave={(value) => saveVacancy(value, false, false)}
      onCreate={createVacancy}
    />
  );
}
export function CandidatesPage() {
  // Filtros en la dirección (CandidatesView): ?etapa=, ?dias=, ?vacante= de los enlaces del Resumen siguen igual;
  // ?vista=kanban (antes «Selección») y ?etapa=offer,hired (antes «Contrataciones»).
  const { openCandidate } = useRecruitment();
  return <CandidatesView onOpen={openCandidate} />;
}
export function CandidateRecord({ candidateId }) {
  const { data } = useRecruitment();
  const router = useRouter();
  const params = useSearchParams();
  const candidate =
    data.candidates.find((item) => item.id === candidateId) ||
    data.whatsappCandidates.find((item) => item.id === candidateId);
  if (!candidate) return <MissingRecord href={`${base}/candidatos`} label="Volver a candidatos" />;
  // Regla 1: «←» regresa a la lista o vista de origen (?volver=, solo rutas de Reclutamiento).
  const origen = volverSeguro(params.get("volver"));
  const volver = { href: origen || `${base}/candidatos`, texto: textoVolver(origen) };
  const tab = ["profile", "activity", "hiring"].includes(params.get("seccion"))
    ? params.get("seccion")
    : "profile";
  return (
    <CandidatePanel
      key={`${candidateId}-${tab}`}
      embedded
      candidate={candidate}
      vacancy={data.vacancies.find((item) => item.id === candidate.vacancyId)}
      data={data}
      onClose={() => router.push(volver.href)}
      initialTab={tab}
      volver={volver}
    />
  );
}
export function CatalogsPage() {
  const { data, addModality, updateModality, deleteModality } = useRecruitment();
  return <CatalogDialog embedded data={data} onSave={addModality} onUpdate={updateModality} onDelete={deleteModality} />;
}
function MissingRecord({ href, label }) {
  return (
    <EmptyState
      title="No encontramos este registro"
      description="Puede que lo hayan quitado o que pertenezca a otra empresa. Consulta el listado para continuar."
    >
      <Button asChild variant="outline">
        <Link href={href}>{label}</Link>
      </Button>
    </EmptyState>
  );
}
