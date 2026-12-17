"use client";

// Candidatos (global y pestaña de la vacante) en el servidor (F1 · OT-003, mockup aprobado 17/12/2026). Absorbe
// «Selección» (vista Kanban) y «Contrataciones» (?etapa=offer,hired). Estándar de listas ADAMIA: ResumenFranja por etapa
// (filtra), fila de filtros, Tabla | Kanban, BarraTabla arriba (25/50/100). Todo vive en la dirección (Regla 1) y la
// página, filtros, orden y conteos los resuelve GET /reclutamiento/panel/postulaciones.
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Columns3, FileSpreadsheet, RotateCcw, Rows3, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { BOTON_BARRA, BOTON_LIMPIAR, FILA_FILTROS, TARJETA_TABLA } from "@/components/tabla/estandar/estilos";
import { useCandidatos } from "@/hooks/useReclutamiento";
import { STAGES, formatDate, downloadCsv } from "@/lib/reclutamiento/model";
import { KANBAN_POR_PAGINA, MAX_MOVER } from "@/lib/reclutamiento/candidatos.mjs";
import { TAMANOS, consultaFiltros, leerFiltros } from "@/lib/reclutamiento/regreso.mjs";
import { Buscador, COLOR_ETAPA, EmptyState, FiltroSelect } from "./RecruitmentUI";
import { useRecruitment } from "./RecruitmentContext";
import { DialogoDescartar } from "./ProcesoWhatsapp";
import { recordarFila, useRegresoLista } from "./useRegresoLista";
import TablaCandidatos from "./TablaCandidatos";
import KanbanCandidatos from "./KanbanCandidatos";
import MoverVarios from "./MoverVarios";

const ORDENES = [
  { id: "recent", texto: "Más recientes" },
  { id: "oldest", texto: "Más antiguos" },
  { id: "activity", texto: "Última actividad" },
  { id: "name", texto: "Nombre A–Z" },
  { id: "stage", texto: "Etapa" },
];

// Filtros en la dirección, conservando los parámetros ajenos (p. ej. ?seccion= de la vacante).
function useFiltrosEnDireccion() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const consultaActual = params.toString();
  const [filters, setFilters] = useState(() => leerFiltros(params));
  const escrita = useRef(consultaActual);
  // Si la dirección cambia desde fuera (menú, Resumen, Atrás), la lista la sigue.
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
  return [filters, setFilters];
}

export default function CandidatesView({ vacancy = null, onOpen }) {
  const { data, empresa, changeStage, success, failure, reload } = useRecruitment();
  const [filters, setFilters] = useFiltrosEnDireccion();
  const { search, stages, origin, vacancy: vacante, page, sort, days, limit, view } = filters;
  const kanban = view === "kanban";
  const { lista, error, isLoading } = useCandidatos(empresa, filters, { vacanteFija: vacancy?.id ?? null, kanban });
  const [texto, setTexto] = useState(search);
  const [seleccion, setSeleccion] = useState(() => new Map());
  const [descartar, setDescartar] = useState(null);
  // La búsqueda va al servidor 300 ms después de dejar de escribir (y regresa a la página 1).
  useEffect(() => setTexto(search), [search]);
  useEffect(() => {
    if (texto === search) return undefined;
    const t = setTimeout(() => setFilters((current) => ({ ...current, search: texto.slice(0, 80), page: 1 })), 300);
    return () => clearTimeout(t);
  }, [texto, search, setFilters]);
  // Cambiar filtros, página o vista quita la selección (lo seleccionado podría ya no estar a la vista).
  const claveLista = `${search}|${stages}|${origin}|${vacante}|${page}|${sort}|${days}|${limit}|${view}`;
  useEffect(() => setSeleccion(new Map()), [claveLista]);
  const cambiar = (key, value) => setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  const rows = useMemo(() => lista?.rows ?? [], [lista]);
  const counts = lista?.counts ?? {};
  const total = lista?.total ?? 0;
  const todos = Object.values(counts).reduce((a, n) => a + n, 0);
  const marcada = useRegresoLista(rows.length > 0, kanban ? "data-tarjeta" : "data-candidato");
  const abrir = (candidate, tab = "profile") => {
    recordarFila(candidate.id);
    onOpen(candidate.id, tab);
  };
  const filtrando = Boolean(search) || stages.length > 0 || origin !== "all" || vacante !== "all" || days !== "all";
  const limpiar = () =>
    setFilters((current) => ({ ...current, search: "", stages: [], origin: "all", vacancy: "all", days: "all", sort: "recent", page: 1 }));
  // Una etapa a la vez desde la franja; ?etapa=offer,hired (Contrataciones de antes) también se muestra como activa.
  const segmentos = STAGES.map((item) => ({
    id: item.id,
    label: item.label,
    n: counts[item.id] ?? 0,
    color: COLOR_ETAPA[item.id],
    activo: stages.includes(item.id),
    onClick: () => cambiar("stages", stages.length === 1 && stages[0] === item.id ? [] : [item.id]),
  }));
  const valorEtapa = stages.length ? stages.join(",") : "all";
  const opcionesEtapa = [
    { id: "all", texto: "Todas las etapas" },
    ...STAGES.map((item) => ({ id: item.id, texto: item.label })),
    ...(stages.length > 1 ? [{ id: valorEtapa, texto: stages.map((id) => STAGES.find((x) => x.id === id)?.label).join(" y ") }] : []),
  ];
  // Mover una (Kanban o tarjeta): a Contratado abre «Contratar»; a Descartado pide motivo (como en la ficha).
  const mover = async (candidate, stage) => {
    if (candidate.readOnly || candidate.stage === stage || candidate.stage === "hired") return;
    if (stage === "hired") return abrir(candidate, "hiring");
    if (stage === "rejected") return setDescartar(candidate);
    const label = STAGES.find((item) => item.id === stage)?.singular;
    if (label && (await changeStage(candidate.id, stage))) success(`${candidate.name}: ${label}.`);
    return undefined;
  };
  const confirmarDescarte = async (motivo) => {
    const ok = await changeStage(descartar.id, "rejected", { motivo });
    if (ok) success(`${descartar.name}: Descartado.`);
    return ok;
  };
  const alternar = (candidate) =>
    setSeleccion((current) => {
      const next = new Map(current);
      if (next.has(candidate.id)) next.delete(candidate.id);
      else if (next.size < MAX_MOVER) next.set(candidate.id, candidate);
      return next;
    });
  const alternarPagina = (marcar) =>
    setSeleccion((current) => {
      const next = new Map(current);
      for (const c of rows) {
        if (marcar && next.size < MAX_MOVER) next.set(c.id, c);
        else if (!marcar) next.delete(c.id);
      }
      return next;
    });
  const exportar = () =>
    downloadCsv(
      "candidatos.csv",
      ["Nombre", "Correo", "Teléfono", "Vacante", "Origen", "Etapa", "Postulación", "Última actividad"],
      rows.map((c) => [
        c.name, c.email, c.phone, c.vacancyTitle, c.source,
        STAGES.find((item) => item.id === c.stage)?.singular, formatDate(c.submittedAt), formatDate(c.lastActivity),
      ])
    );
  const lugares = vacancy && !vacancy.unlimited ? (
    <div className="text-right text-[13px] leading-tight text-slate-600" data-lugares-libres="">
      <b className="text-[18px] font-bold tabular-nums text-slate-900">{vacancy.remaining}</b> de {vacancy.openings}
      <br />lugares libres
    </div>
  ) : null;
  return (
    <div className="space-y-5" data-vista="lista-candidatos" data-modo={view}>
      <ResumenFranja cifra={todos} etiqueta={<>Candidatos<br />{vacancy ? "de la vacante" : "en tus vacantes"}</>} segmentos={segmentos} cargando={!lista}>
        <button
          type="button"
          onClick={() => cambiar("stages", [])}
          aria-pressed={!stages.length}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors md:min-h-0 ${
            !stages.length ? "text-brand shadow-[0_1.5px_0_0_#2563eb]" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          Todos <b className="font-bold tabular-nums text-gray-900">{todos}</b>
        </button>
        {lugares}
      </ResumenFranja>
      <div role="search" aria-label="Filtros de candidatos" className={FILA_FILTROS}>
        <Buscador value={texto} onChange={setTexto} label="Buscar candidato" placeholder="Buscar nombre, correo o teléfono…" />
        <FiltroSelect
          label="Etapa"
          value={valorEtapa}
          activo={stages.length > 0}
          onChange={(value) => cambiar("stages", value === "all" ? [] : value.split(","))}
          opciones={opcionesEtapa}
        />
        <FiltroSelect
          label="Origen"
          value={origin}
          activo={origin !== "all"}
          onChange={(value) => cambiar("origin", value)}
          opciones={[
            { id: "all", texto: "Todos los orígenes" },
            { id: "web", texto: "Página de empleo" },
            { id: "whatsapp", texto: "WhatsApp" },
          ]}
        />
        {!vacancy && (
          <FiltroSelect
            label="Vacante"
            value={vacante === "all" || data.vacancies.some((item) => item.id === vacante) ? vacante : "all"}
            activo={vacante !== "all"}
            onChange={(value) => cambiar("vacancy", value)}
            opciones={[{ id: "all", texto: "Todas las vacantes" }, ...data.vacancies.map((item) => ({ id: item.id, texto: item.title }))]}
          />
        )}
        <FiltroSelect
          label="Periodo"
          value={days}
          activo={days !== "all"}
          onChange={(value) => cambiar("days", value)}
          opciones={[
            { id: "all", texto: "Todas las fechas" },
            { id: "7", texto: "Últimos 7 días" },
            { id: "30", texto: "Últimos 30 días" },
            { id: "90", texto: "Últimos 90 días" },
          ]}
        />
        <FiltroSelect label="Orden" value={sort} onChange={(value) => cambiar("sort", value)} opciones={ORDENES} />
        <Button variant="ghost" onClick={limpiar} disabled={!filtrando && sort === "recent"} className={BOTON_LIMPIAR}>
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
        <div className="inline-flex rounded-[10px] bg-[#e8ebf3] p-1" role="group" aria-label="Vista de candidatos">
          {[
            { id: "tabla", texto: "Tabla", Icono: Rows3 },
            { id: "kanban", texto: "Kanban", Icono: Columns3 },
          ].map(({ id, texto: etiquetaVista, Icono }) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              data-modo-boton={id}
              onClick={() => setFilters((current) => ({ ...current, view: id }))}
              className={`inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold md:h-8 ${
                view === id ? "bg-white text-[#1d4ed8] shadow-[0_1px_2px_rgba(15,23,42,.08)]" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icono className="h-4 w-4" aria-hidden="true" /> {etiquetaVista}
            </button>
          ))}
        </div>
      </div>
      <MoverVarios seleccion={seleccion} onLimpiar={() => setSeleccion(new Map())} onTerminar={reload} failure={failure} />
      {error ? (
        <EmptyState icon={Users} title="No se pudo cargar la lista" description="Revisa tu conexión e intenta de nuevo.">
          <Button variant="outline" className="rounded-xl" onClick={() => reload()}>Volver a intentar</Button>
        </EmptyState>
      ) : kanban ? (
        <>
          {total > KANBAN_POR_PAGINA ? (
            <p className="m-0 text-[13px] text-slate-500" data-aviso-kanban="">
              Se muestran {KANBAN_POR_PAGINA} de {total.toLocaleString("es-MX")} en el tablero. Usa los filtros o la vista de tabla para ver el resto.
            </p>
          ) : null}
          <KanbanCandidatos rows={rows} counts={counts} stages={stages} global={!vacancy} onOpen={abrir} onMove={mover} marcada={marcada} />
        </>
      ) : (
        <section className={TARJETA_TABLA} aria-label="Candidatos" aria-busy={isLoading || undefined}>
          <BarraTabla
            page={page}
            limit={limit}
            total={total}
            tamanos={TAMANOS}
            onPageChange={(value) => setFilters((current) => ({ ...current, page: value }))}
            onLimitChange={(value) => setFilters((current) => ({ ...current, limit: value, page: 1 }))}
            izquierda={
              <Button variant="outline" onClick={exportar} disabled={!rows.length} className={BOTON_BARRA}>
                <FileSpreadsheet className="mr-2 h-4 w-4" aria-hidden="true" /> Exportar página
              </Button>
            }
          />
          {lista && !rows.length ? (
            <EmptyState
              icon={Users}
              title={filtrando ? "Sin resultados con estos filtros" : "Aquí comienza tu próximo equipo"}
              description={
                filtrando
                  ? "Prueba con otro nombre o limpia los filtros para ver a todos."
                  : "Publica una vacante y comparte su enlace: las postulaciones de la página y de WhatsApp aparecen aquí."
              }
            >
              {filtrando && <Button variant="outline" className="rounded-xl" onClick={limpiar}>Limpiar filtros</Button>}
            </EmptyState>
          ) : (
            <TablaCandidatos
              rows={rows}
              global={!vacancy}
              seleccion={seleccion}
              onAlternar={alternar}
              onAlternarPagina={alternarPagina}
              onAbrir={abrir}
              marcada={marcada}
            />
          )}
        </section>
      )}
      {descartar ? (
        <DialogoDescartar
          name={descartar.name}
          whatsapp={descartar.origin === "whatsapp"}
          onClose={() => setDescartar(null)}
          onConfirm={confirmarDescarte}
        />
      ) : null}
    </div>
  );
}
