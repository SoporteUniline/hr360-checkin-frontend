"use client";

// Vacantes con el estándar de listas ADAMIA (docs/estandar-listas.md, 01/12/2026): ResumenFranja por estado (filtra),
// fila de filtros, TARJETA_TABLA con BarraTabla (Exportar, 10/50/100 y paginación arriba) y AccionesFila por vacante.
// En celular (<768 px) queda una lista con lo mismo.
import { useState } from "react";
import { Archive, BriefcaseBusiness, FileSpreadsheet, Pause, Play, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_BARRA,
  BOTON_LIMPIAR,
  CELDA_ACCIONES,
  CELDA_NOMBRE,
  DESPLAZA_TABLA,
  FILA_CLIC,
  FILA_ENCABEZADO,
  FILA_FILTROS,
  SECUNDARIO,
  TARJETA_TABLA,
  TH,
  TH_ACCIONES,
  TH_NOMBRE,
  etiqueta,
} from "@/components/tabla/estandar/estilos";
import {
  VACANCY_STATUSES,
  matches,
  vacancyStatus,
  formatDate,
  downloadCsv,
} from "@/lib/reclutamiento/model";
import { Badge, Buscador, COLOR_ESTADO_VACANTE, EmptyState, FiltroSelect } from "./RecruitmentUI";

const PLURAL = {
  open: "Publicadas",
  draft: "Borradores",
  paused: "Pausadas",
  closed: "Cerradas",
  expired: "Vencidas",
};

// Acciones de una vacante (las mismas de antes): editar, duplicar, pausar o publicar/reabrir y cerrar.
export function accionesVacante(vacancy, onAction, onOpen) {
  const status = vacancyStatus(vacancy);
  return [
    onOpen ? { accion: "ver", etiqueta: "Ver vacante", onClick: () => onOpen(vacancy.id) } : null,
    { accion: "editar", etiqueta: "Editar vacante", onClick: () => onAction("edit", vacancy) },
    { accion: "duplicar", etiqueta: "Duplicar como borrador", onClick: () => onAction("duplicate", vacancy) },
    status === "open"
      ? { accion: "pausar", etiqueta: "Pausar postulaciones", Icono: Pause, onClick: () => onAction("pause", vacancy) }
      : {
          accion: "publicar",
          etiqueta: status === "draft" ? "Revisar y publicar" : "Revisar y reabrir",
          Icono: Play,
          onClick: () => onAction("publish", vacancy),
        },
    !["closed", "draft"].includes(status)
      ? { accion: "cerrar", etiqueta: "Cerrar vacante", Icono: Archive, tono: "rojo", onClick: () => onAction("close", vacancy) }
      : null,
  ].filter(Boolean);
}
export function VacancyActions({ vacancy, onAction }) {
  return <AccionesFila acciones={accionesVacante(vacancy, onAction)} max={4} />;
}

export default function VacanciesView({ data, filters, setFilters, onAction, onOpen, onCreate }) {
  const { query, status, modality, page } = filters;
  const [limit, setLimit] = useState(10);
  const patch = (value) => setFilters((current) => ({ ...current, page: 1, ...value }));
  const branchName = (vacancy) => data.branches.find((branch) => branch.id === vacancy.branchId)?.name;
  const modalityName = (vacancy) =>
    data.modalities.find((item) => item.id === vacancy.modalityId)?.name || vacancy.modalityText;
  const filtered = data.vacancies
    .filter(
      (vacancy) =>
        (status === "all" || vacancyStatus(vacancy) === status) &&
        (modality === "all" || vacancy.modalityId === modality) &&
        matches(
          `${vacancy.title} ${branchName(vacancy) || "remoto"} ${
            data.modalities.find((item) => item.id === vacancy.modalityId)?.name
          }`,
          query
        )
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / limit)));
  const rows = filtered.slice((currentPage - 1) * limit, currentPage * limit);
  const segmentos = Object.keys(VACANCY_STATUSES).map((id) => ({
    id,
    label: PLURAL[id],
    n: data.vacancies.filter((vacancy) => vacancyStatus(vacancy) === id).length,
    color: COLOR_ESTADO_VACANTE[id],
    activo: status === id,
    onClick: () => patch({ status: status === id ? "all" : id }),
  }));
  const hayFiltro = Boolean(query) || status !== "all" || modality !== "all";
  const limpiar = () => patch({ query: "", status: "all", modality: "all" });
  const exportRows = () =>
    downloadCsv(
      "vacantes.csv",
      ["Vacante", "Estado", "Sucursal", "Modalidad", "Lugares", "Candidatos", "Cierre"],
      filtered.map((vacancy) => [
        vacancy.title,
        VACANCY_STATUSES[vacancyStatus(vacancy)].label,
        branchName(vacancy) || "",
        modalityName(vacancy),
        vacancy.unlimited ? "Sin límite" : vacancy.openings,
        data.candidates.filter((candidate) => candidate.vacancyId === vacancy.id).length,
        vacancy.closesOn,
      ])
    );
  const info = (vacancy) => {
    const candidates = data.candidates.filter((candidate) => candidate.vacancyId === vacancy.id);
    const viaWhatsapp =
      (data.whatsappCandidates || []).filter((candidate) => candidate.vacancyId === vacancy.id).length +
      candidates.filter((candidate) => candidate.origin === "whatsapp").length;
    return {
      total: candidates.length + viaWhatsapp,
      nuevos: candidates.filter((candidate) => candidate.stage === "new").length,
      lugares: vacancy.unlimited
        ? "Sin límite de lugares"
        : `${vacancy.remaining} de ${vacancy.openings} ${
            Number(vacancy.openings) === 1 ? "lugar disponible" : "lugares disponibles"
          }`,
    };
  };
  const vacio = (
    <EmptyState
      icon={BriefcaseBusiness}
      title={data.vacancies.length ? "No encontramos vacantes con estos filtros" : "Aún no tienes vacantes"}
      description={
        data.vacancies.length
          ? "Busca otro puesto o limpia los filtros para ver todas las vacantes."
          : "Crea una vacante, prepara su formulario y comparte su página o su enlace de WhatsApp."
      }
    >
      {data.vacancies.length ? (
        <Button variant="outline" className="rounded-xl" onClick={limpiar}>
          Limpiar filtros
        </Button>
      ) : (
        <Button className="rounded-xl" onClick={onCreate}>
          <Plus aria-hidden="true" />
          Crear vacante
        </Button>
      )}
    </EmptyState>
  );
  return (
    <div className="space-y-5" data-vista="lista-vacantes">
      <ResumenFranja cifra={data.vacancies.length} etiqueta={<>Vacantes<br />en total</>} segmentos={segmentos}>
        <button
          type="button"
          onClick={() => patch({ status: "all" })}
          aria-pressed={status === "all"}
          className={`inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors ${
            status === "all" ? "text-brand shadow-[0_1.5px_0_0_#2563eb]" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          Todas <b className="font-bold tabular-nums text-gray-900">{data.vacancies.length}</b>
        </button>
      </ResumenFranja>
      <div role="search" aria-label="Filtros de vacantes" className={FILA_FILTROS}>
        <Buscador
          label="Buscar en todas las vacantes"
          placeholder="Buscar puesto, sucursal o modalidad…"
          value={query}
          onChange={(value) => patch({ query: value })}
        />
        <FiltroSelect
          label="Filtrar por modalidad"
          value={modality}
          activo={modality !== "all"}
          onChange={(value) => patch({ modality: value })}
          opciones={[
            { id: "all", texto: "Todas las modalidades" },
            ...data.modalities.map((item) => ({ id: item.id, texto: item.name })),
          ]}
        />
        <Button variant="ghost" onClick={limpiar} disabled={!hayFiltro} className={BOTON_LIMPIAR}>
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>
      <section className={TARJETA_TABLA} aria-label="Vacantes">
        <BarraTabla
          page={currentPage}
          limit={limit}
          total={filtered.length}
          onPageChange={(value) => patch({ page: value })}
          onLimitChange={setLimit}
          izquierda={
            <Button variant="outline" onClick={exportRows} disabled={!filtered.length} className={BOTON_BARRA}>
              <FileSpreadsheet className="mr-2 h-4 w-4" aria-hidden="true" /> Exportar
            </Button>
          }
        />
        {!filtered.length ? (
          vacio
        ) : (
          <>
            <div className={`hidden md:block ${DESPLAZA_TABLA}`}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Vacante</th>
                    <th scope="col" className={TH}>Estado</th>
                    <th scope="col" className={TH}>Sucursal</th>
                    <th scope="col" className={TH}>Modalidad</th>
                    <th scope="col" className={TH}>Jornada</th>
                    <th scope="col" className={TH}>Lugares</th>
                    <th scope="col" className={TH}>Candidatos</th>
                    <th scope="col" className={TH}>Cierre</th>
                    <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((vacancy) => {
                    const d = info(vacancy);
                    return (
                      <tr
                        key={vacancy.id}
                        data-vacante={vacancy.id}
                        className={FILA_CLIC}
                        onClick={(event) => {
                          if (!event.target.closest("button, a, [role=menuitem]")) onOpen(vacancy.id);
                        }}
                      >
                        <td className={CELDA_NOMBRE}>
                          <button type="button" className="text-left hover:text-[#2563eb]" onClick={() => onOpen(vacancy.id)}>
                            {vacancy.title}
                          </button>
                        </td>
                        <td><Badge status={vacancyStatus(vacancy)} /></td>
                        <td>{branchName(vacancy) || <span className={SECUNDARIO}>Sin sucursal · remoto</span>}</td>
                        <td>{modalityName(vacancy) || <span className={SECUNDARIO}>Sin modalidad</span>}</td>
                        <td>{vacancy.employmentType}</td>
                        <td>{d.lugares}</td>
                        <td>
                          <button
                            type="button"
                            className="font-semibold text-[#2563eb] hover:underline"
                            onClick={() => onOpen(vacancy.id, "candidates")}
                          >
                            {d.total} candidatos
                          </button>
                          {d.nuevos > 0 && (
                            <span className={`ml-2 ${etiqueta("info")}`}>
                              {d.nuevos} {d.nuevos === 1 ? "nuevo" : "nuevos"}
                            </span>
                          )}
                        </td>
                        <td>{vacancy.closesOn ? formatDate(vacancy.closesOn) : <span className={SECUNDARIO}>Sin fecha límite</span>}</td>
                        <td className={CELDA_ACCIONES}>
                          <AccionesFila acciones={accionesVacante(vacancy, onAction, onOpen)} max={4} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <ul className="m-0 flex list-none flex-col p-0 md:hidden" aria-label="Vacantes">
              {rows.map((vacancy) => {
                const d = info(vacancy);
                return (
                  <li key={vacancy.id} data-vacante-movil={vacancy.id} className="flex flex-col gap-1.5 border-t border-gray-100 px-4 py-3 text-[13px] text-slate-700 first:border-t-0">
                    <div className="flex items-start justify-between gap-3">
                      <button type="button" className="min-w-0 text-left font-semibold text-slate-800" onClick={() => onOpen(vacancy.id)}>
                        {vacancy.title}
                      </button>
                      <Badge status={vacancyStatus(vacancy)} />
                    </div>
                    <div className={SECUNDARIO}>
                      {branchName(vacancy) || "Sin sucursal · remoto"} · {modalityName(vacancy) || "Sin modalidad"} · {vacancy.employmentType}
                    </div>
                    <div className="tabular-nums text-slate-500">
                      {d.lugares} · {vacancy.closesOn ? `Cierra ${formatDate(vacancy.closesOn)}` : "Sin fecha límite"}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button type="button" className="font-semibold text-[#2563eb]" onClick={() => onOpen(vacancy.id, "candidates")}>
                        {d.total} candidatos{d.nuevos > 0 ? ` · ${d.nuevos} ${d.nuevos === 1 ? "nuevo" : "nuevos"}` : ""}
                      </button>
                      <AccionesFila acciones={accionesVacante(vacancy, onAction, onOpen)} max={4} className="-mr-1.5" />
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
