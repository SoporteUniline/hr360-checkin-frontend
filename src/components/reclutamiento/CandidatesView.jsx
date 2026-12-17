"use client";

// Candidatos y Contrataciones (y la pestaña Candidatos del detalle de una vacante) con el estándar de listas ADAMIA
// (docs/estandar-listas.md, 01/12/2026): ResumenFranja por etapa (filtra), fila de filtros, TARJETA_TABLA con
// BarraTabla (Exportar, 10/50/100 y paginación arriba) y AccionesFila. En celular (<768 px) queda la lista de tarjetas.
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FileSpreadsheet, RotateCcw, Users } from "lucide-react";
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
} from "@/components/tabla/estandar/estilos";
import { STAGES, matches, formatDate, downloadCsv } from "@/lib/reclutamiento/model";
import { consultaFiltros, leerFiltros } from "@/lib/reclutamiento/regreso.mjs";
import { Badge, Buscador, COLOR_ETAPA, EmptyState, FiltroSelect, Person } from "./RecruitmentUI";
import { recordarFila, useRegresoLista } from "./useRegresoLista";

export default function CandidatesView({ data, vacancyId, onOpen, hiring = false }) {
  const tab = hiring ? "hiring" : "profile";
  // Regla 1: búsqueda, filtros, orden, página y tamaño viven en la dirección (se conservan al volver, recargar o
  // compartir el enlace). Los demás parámetros (p. ej. ?seccion= de la vacante) se respetan.
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const consultaActual = params.toString();
  const [filters, setFilters] = useState(() => leerFiltros(params));
  const escrita = useRef(consultaActual);
  // Si la dirección cambia desde fuera (menú, Dashboard, Atrás), la lista la sigue.
  useEffect(() => {
    if (consultaActual === escrita.current) return;
    escrita.current = consultaActual;
    setFilters(leerFiltros(new URLSearchParams(consultaActual)));
  }, [consultaActual]);
  useEffect(() => {
    const q = consultaFiltros(filters, escrita.current);
    if (q === escrita.current) return;
    escrita.current = q;
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  }, [filters, pathname, router]);
  const { search, stage, vacancy, page, sort, days, limit } = filters;
  const setField = (key) => (value) => setFilters((current) => ({ ...current, [key]: value }));
  const setPage = setField("page");
  const setLimit = (value) => setFilters((current) => ({ ...current, limit: value, page: 1 }));
  // Cambiar un filtro regresa a la página 1 (en un solo cambio, para no perder ninguno).
  const resetFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  const marcada = useRegresoLista(data.vacancies.length > 0 || data.candidates.length > 0);
  const abrir = (id) => {
    recordarFila(id);
    onOpen(id, tab);
  };
  const since = new Date();
  since.setDate(since.getDate() - Number(days) + 1);
  since.setHours(0, 0, 0, 0);
  const vacancyById = useMemo(
    () => new Map(data.vacancies.map((item) => [item.id, item])),
    [data.vacancies]
  );
  // Candidatos incluye a quienes llegaron por WhatsApp (solo lectura; su proceso sigue en la bandeja).
  const people = hiring ? data.candidates : [...data.candidates, ...(data.whatsappCandidates || [])];
  const all = people.filter(
    (candidate) =>
      (!vacancyId || candidate.vacancyId === vacancyId) &&
      (!hiring || ["offer", "hired"].includes(candidate.stage)) &&
      (days === "all" ||
        new Date(
          hiring ? candidate.hiring.completedAt || candidate.submittedAt : candidate.submittedAt
        ) >= since)
  );
  const filtered = all
    .filter(
      (candidate) =>
        (stage === "all" || candidate.stage === stage) &&
        (vacancy === "all" || candidate.vacancyId === vacancy) &&
        matches(
          `${candidate.name} ${candidate.email} ${candidate.phone} ${
            vacancyById.get(candidate.vacancyId)?.title
          }`,
          search
        )
    )
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name, "es")
        : sort === "oldest"
        ? a.submittedAt.localeCompare(b.submittedAt)
        : b.submittedAt.localeCompare(a.submittedAt)
    );
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / limit)));
  const rows = filtered.slice((currentPage - 1) * limit, currentPage * limit);
  const stages = hiring ? STAGES.filter((item) => ["offer", "hired"].includes(item.id)) : STAGES;
  const filtrando = Boolean(search) || stage !== "all" || vacancy !== "all";
  const limpiar = () =>
    setFilters((current) => ({ ...current, search: "", stage: "all", vacancy: "all", days: "all", sort: "recent", page: 1 }));
  const exportRows = () =>
    downloadCsv(
      hiring ? "contrataciones.csv" : "candidatos.csv",
      ["Nombre", "Correo", "Teléfono", "Vacante", "Origen", "Etapa", "Postulación", "Ingreso"],
      filtered.map((candidate) => [
        candidate.name,
        candidate.email,
        candidate.phone,
        vacancyById.get(candidate.vacancyId)?.title,
        candidate.source,
        STAGES.find((item) => item.id === candidate.stage)?.singular,
        formatDate(candidate.submittedAt),
        candidate.hiring.startDate || "",
      ])
    );
  const segmentos = stages.map((item) => ({
    id: item.id,
    label: item.label,
    n: all.filter((candidate) => candidate.stage === item.id).length,
    color: COLOR_ETAPA[item.id],
    activo: stage === item.id,
    onClick: () => resetFilter("stage", stage === item.id ? "all" : item.id),
  }));
  const origen = (candidate) =>
    candidate.origin === "whatsapp"
      ? `WhatsApp · ${candidate.whatsapp?.ratingLabel || candidate.ratingLabel || ""}`.replace(/ · $/, "")
      : candidate.source;
  const fecha = (candidate) =>
    hiring
      ? candidate.hiring.startDate
        ? formatDate(candidate.hiring.startDate)
        : "Por definir"
      : formatDate(candidate.submittedAt);
  return (
    <div className="space-y-5" data-vista={hiring ? "lista-contrataciones" : "lista-candidatos"}>
      <ResumenFranja
        cifra={all.length}
        etiqueta={hiring ? <>Ofertas e<br />incorporaciones</> : <>Expedientes<br />y respuestas</>}
        segmentos={segmentos}
      >
        <button
          type="button"
          onClick={() => resetFilter("stage", "all")}
          aria-pressed={stage === "all"}
          className={`inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors ${
            stage === "all" ? "text-brand shadow-[0_1.5px_0_0_#2563eb]" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          Todos <b className="font-bold tabular-nums text-gray-900">{all.length}</b>
        </button>
      </ResumenFranja>
      {hiring && (
        <p className="m-0 text-[13px] text-slate-500">
          <strong className="font-semibold text-slate-700">De la oferta al primer día.</strong> Aquí aparecen las
          personas en Oferta y las contrataciones completadas. Abre un perfil para revisar los requisitos de ingreso.
        </p>
      )}
      <div role="search" aria-label={hiring ? "Filtros de contrataciones" : "Filtros de candidatos"} className={FILA_FILTROS}>
        <Buscador
          value={search}
          onChange={(value) => resetFilter("search", value)}
          label="Buscar en todos los candidatos"
          placeholder="Buscar nombre, correo o vacante…"
        />
        <FiltroSelect
          label="Periodo de candidatos"
          value={days}
          activo={days !== "all"}
          onChange={(value) => resetFilter("days", value)}
          opciones={[
            { id: "all", texto: "Todas las fechas" },
            { id: "7", texto: "Últimos 7 días" },
            { id: "30", texto: "Últimos 30 días" },
            { id: "90", texto: "Últimos 90 días" },
          ]}
        />
        {!vacancyId && (
          <FiltroSelect
            label="Filtrar por vacante"
            value={vacancy}
            activo={vacancy !== "all"}
            onChange={(value) => resetFilter("vacancy", value)}
            opciones={[
              { id: "all", texto: "Todas las vacantes" },
              ...data.vacancies.map((item) => ({ id: item.id, texto: item.title })),
            ]}
          />
        )}
        <FiltroSelect
          label="Orden de candidatos"
          value={sort}
          onChange={(value) => resetFilter("sort", value)}
          opciones={[
            { id: "recent", texto: "Más recientes" },
            { id: "oldest", texto: "Más antiguos" },
            { id: "name", texto: "Nombre A–Z" },
          ]}
        />
        <Button
          variant="ghost"
          onClick={limpiar}
          disabled={!filtrando && days === "all" && sort === "recent"}
          className={BOTON_LIMPIAR}
        >
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>
      <section className={TARJETA_TABLA} aria-label={hiring ? "Contrataciones" : "Candidatos"}>
        <BarraTabla
          page={currentPage}
          limit={limit}
          total={filtered.length}
          onPageChange={setPage}
          onLimitChange={setLimit}
          izquierda={
            <Button variant="outline" onClick={exportRows} disabled={!filtered.length} className={BOTON_BARRA}>
              <FileSpreadsheet className="mr-2 h-4 w-4" aria-hidden="true" /> Exportar
            </Button>
          }
        />
        {!filtered.length ? (
          <EmptyState
            icon={Users}
            title={
              filtrando
                ? "Sin resultados con estos filtros"
                : hiring
                ? "Tus próximas contrataciones estarán aquí"
                : "Aquí comienza tu próximo equipo"
            }
            description={
              filtrando
                ? "Prueba con otro nombre o limpia los filtros para ver a todos."
                : hiring
                ? "Cuando avances a una persona a Oferta podrás preparar su ingreso."
                : "Publica una vacante y comparte su enlace: las postulaciones de la página y de WhatsApp aparecen aquí."
            }
          >
            {filtrando && (
              <Button
                variant="outline"
                className="rounded-xl"
                onClick={limpiar}
              >
                Limpiar filtros
              </Button>
            )}
          </EmptyState>
        ) : (
          <>
            <div className={`hidden md:block ${DESPLAZA_TABLA}`}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Candidato</th>
                    <th scope="col" className={TH}>Contacto</th>
                    {!vacancyId && <th scope="col" className={TH}>Vacante</th>}
                    <th scope="col" className={TH}>Origen</th>
                    <th scope="col" className={TH}>Etapa</th>
                    <th scope="col" className={TH}>{hiring ? "Ingreso" : "Postulación"}</th>
                    <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((candidate) => (
                    <tr
                      key={candidate.id}
                      data-candidato={candidate.id}
                      data-ultimo={marcada === String(candidate.id) ? "" : undefined}
                      className={`${FILA_CLIC} ${marcada === String(candidate.id) ? "bg-blue-50/60" : ""}`}
                      onClick={(event) => {
                        if (!event.target.closest("button, a")) abrir(candidate.id);
                      }}
                    >
                      <td className={CELDA_NOMBRE}>
                        <button type="button" className="text-left hover:text-[#2563eb]" onClick={() => abrir(candidate.id)}>
                          {candidate.name}
                        </button>
                      </td>
                      <td>
                        {candidate.origin === "whatsapp"
                          ? candidate.phone
                          : candidate.email || candidate.phone || <span className={SECUNDARIO}>Sin contacto</span>}
                      </td>
                      {!vacancyId && (
                        <td>{vacancyById.get(candidate.vacancyId)?.title || <span className={SECUNDARIO}>Vacante sin acceso</span>}</td>
                      )}
                      <td>{origen(candidate)}</td>
                      <td><Badge stage={candidate.stage} /></td>
                      <td>{fecha(candidate)}</td>
                      <td className={CELDA_ACCIONES}>
                        <AccionesFila
                          acciones={[
                            {
                              accion: "ver",
                              etiqueta: `Abrir expediente de ${candidate.name}`,
                              onClick: () => abrir(candidate.id),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="m-0 flex list-none flex-col p-0 md:hidden" aria-label={hiring ? "Contrataciones" : "Candidatos"}>
              {rows.map((candidate) => (
                <li
                  key={candidate.id}
                  data-candidato={candidate.id}
                  className={`border-t border-gray-100 first:border-t-0 ${marcada === String(candidate.id) ? "bg-blue-50/60" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => abrir(candidate.id)}
                    className="flex w-full flex-col gap-1.5 px-4 py-3 text-left text-[13px] text-slate-700"
                  >
                    <Person candidate={candidate} />
                    <span className={SECUNDARIO}>{vacancyById.get(candidate.vacancyId)?.title}</span>
                    <span className="flex w-full items-center justify-between gap-2">
                      <Badge stage={candidate.stage} />
                      <span className="tabular-nums text-slate-500">
                        {hiring && candidate.hiring.startDate
                          ? `Ingreso ${formatDate(candidate.hiring.startDate)}`
                          : formatDate(candidate.submittedAt)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
