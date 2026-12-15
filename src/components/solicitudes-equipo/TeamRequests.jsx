"use client";

import { rutaDeInstancia } from "@/lib/demo-base-path.mjs";
import { demoCompartida } from "@/lib/demo-compartida.mjs";
import { useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  History,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  csvText,
  formatRange,
  isApproved,
  isPending,
  isVacation,
  normalize,
  overlaps,
} from "@/lib/solicitudes-equipo/model.mjs";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_FILTRO, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC,
  FILA_ENCABEZADO, FILA_FILTROS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import RequestDetail from "./RequestDetail";
import TeamCalendar from "./TeamCalendar";
import {
  Empty,
  Loading,
  requestedDays,
  selectClass,
  Status,
  teamFetcher,
} from "./shared";
import { ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";

const rutaSolicitudes = "/internal/solicitudes-equipo";
// Select nativo con la forma de SELECT_FILTRO (36 px, 13 px) para el panel de RH.
const SELECT_ESTANDAR =
  "h-9 min-w-[170px] cursor-pointer rounded-xl border border-gray-200 bg-white px-3 text-[13px] font-semibold text-gray-700 outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
const tonoEstado = (row) =>
  isPending(row) ? "aviso" : isApproved(row) ? "info" : normalize(row.estado) === "rechazado" ? "error" : "neutro";
const solicitudesApi = demoCompartida ? rutaDeInstancia(rutaSolicitudes) : rutaSolicitudes;

// (01/12/2026) `estandar`: en el panel de RH (/panel/solicitudes-equipo) se pinta con el estándar de listas
// (docs/homologacion.md): EncabezadoPagina, ResumenFranja, una fila de filtros y, en escritorio, una tabla estándar con
// BarraTabla arriba. En el panel del empleado (/empleado/panel/solicitudes-equipo) se queda como estaba.
export default function TeamRequests({ estandar = false }) {
  const { dataUser, isAuthChecked, isLoggedIn } = useAuth();
  if (!isAuthChecked) return <Loading />;
  if (!isLoggedIn || !dataUser)
    return (
      <Empty title="Inicia sesión">
        Vuelve a ingresar a ADAMIA para consultar tu equipo.
      </Empty>
    );
  const identity = `${dataUser.id_usuario}:${dataUser.id_empleado}:${dataUser.id_empresa || dataUser.empresas?.[0] || dataUser.empresas_detalle?.[0]?.id_empresa}`;
  return <TeamRequestsContent key={identity} identity={identity} estandar={estandar} />;
}

function TeamRequestsContent({ identity, estandar = false }) {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    [solicitudesApi, identity],
    teamFetcher,
    { shouldRetryOnError: false, refreshInterval: 60000 },
  );
  const [tab, setTab] = useState("pending");
  const [query, setQuery] = useState("");
  const [employee, setEmployee] = useState("all");
  const [status, setStatus] = useState("all");
  const [year, setYear] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [wide, setWide] = useState(false);
  const [escritorio, setEscritorio] = useState(false);
  const [porPagina, setPorPagina] = useState(10);
  const restoreFocus = useRef(null);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1280px)");
    const update = () => setWide(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setEscritorio(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  // Tabla estándar (panel de RH en escritorio): 10/50/100 por página; las tarjetas siguen de 8 en 8.
  const tabla = estandar && escritorio;
  const requests = useMemo(() => data?.requests || [], [data]);
  const today = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: data?.timezone || "America/Mexico_City",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, [data]);
  const pending = requests.filter(isPending);
  const history = requests.filter((row) => !isPending(row));
  const calendar = {
    holidays: data?.holidays || [],
    holidaysAvailable: data?.holidaysAvailable || false,
  };
  const filtered = useMemo(() => {
    const source =
      tab === "pending"
        ? requests.filter(isPending)
        : tab === "history"
          ? requests.filter((row) => !isPending(row))
          : requests;
    return source.filter(
      (row) =>
        (employee === "all" || String(row.id_empleado) === employee) &&
        (!query ||
          normalize(
            `${row.empleado_nombre} ${row.tipo_permiso_nombre} ${row.puesto} ${row.id}`,
          ).includes(normalize(query))) &&
        (tab !== "history" ||
          ((status === "all" || normalize(row.estado) === status) &&
            (year === "all" ||
              overlaps(row, `${year}-01-01`, `${year}-12-31`)))),
    );
  }, [requests, tab, employee, query, status, year]);
  const tamano = tabla ? porPagina : 8;
  const pages = Math.max(1, Math.ceil(filtered.length / tamano));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * tamano, currentPage * tamano);
  const selected =
    requests.find((row) => String(row.id) === String(selectedId)) || null;
  const years = [
    ...new Set(
      history
        .flatMap((row) => [
          row.fecha_inicio?.slice(0, 4),
          row.fecha_fin?.slice(0, 4),
        ])
        .filter(Boolean),
    ),
  ]
    .sort()
    .reverse();

  function changeTab(value) {
    setTab(value);
    setPage(1);
    setSelectedId(null);
    setMobileOpen(false);
  }
  function openRequest(row) {
    restoreFocus.current = document.activeElement;
    setSelectedId(row.id);
    setMobileOpen(true);
  }
  function showHistory(id) {
    setTab("history");
    setEmployee(String(id));
    setQuery("");
    setStatus("all");
    setYear("all");
    setPage(1);
    setSelectedId(null);
    setMobileOpen(false);
  }
  function exportHistory() {
    const rows = [
      ["Colaborador", "Tipo", "Inicio", "Fin", "Días", "Estado"],
      ...filtered.map((row) => [
        row.empleado_nombre,
        row.tipo_permiso_nombre,
        row.fecha_inicio,
        row.fecha_fin,
        requestedDays(row, calendar) ?? "Por confirmar",
        row.estado,
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob([csvText(rows)], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `historial-equipo-${today}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const detail = selected ? (
    <RequestDetail
      key={selected.id}
      selected={selected}
      identity={identity}
      calendar={calendar}
      requests={requests}
      today={today}
      onResolved={mutate}
      onHistory={showHistory}
    />
  ) : null;
  const stats = [
    {
      label: "Por autorizar",
      value: pending.length,
      icon: ClipboardCheck,
      color: "text-amber-600 bg-amber-50",
      action: () => changeTab("pending"),
    },
    {
      label: "De vacaciones hoy",
      value: new Set(
        requests
          .filter(
            (row) =>
              isVacation(row) && isApproved(row) && overlaps(row, today, today),
          )
          .map((row) => row.id_empleado),
      ).size,
      icon: CalendarDays,
      color: "text-blue-600 bg-blue-50",
      action: () => changeTab("calendar"),
    },
    {
      label: "Colaboradores a tu cargo",
      value: data?.team.length || 0,
      icon: Users,
      color: "text-gray-600 bg-gray-100",
    },
  ];

  return (
    <main className={estandar ? "w-full min-w-0 space-y-5 text-slate-700" : "mx-auto w-full min-w-0 max-w-[1600px] space-y-6 text-gray-900"}>
      {estandar ? (
        <EncabezadoPagina
          titulo="Solicitudes de mi equipo"
          descripcion="Revisa solicitudes, consulta su historial y organiza las vacaciones de tu equipo."
          acciones={
            <BotonTexto Icono={RefreshCw} aria-label="Actualizar solicitudes" title="Actualizar" disabled={isValidating} onClick={() => mutate()}
              className={isValidating ? "[&_svg]:animate-spin" : ""}>
              Actualizar
            </BotonTexto>
          }
        />
      ) : (
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-gray-400">Mi equipo</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Solicitudes de mi equipo
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
            Revisa solicitudes, consulta su historial y organiza las vacaciones
            de tu equipo.
          </p>
        </div>
        <Button
          aria-label="Actualizar solicitudes"
          title="Actualizar"
          variant="outline"
          size="icon"
          className="shrink-0"
          disabled={isValidating}
          onClick={() => mutate()}
        >
          <RefreshCw
            className={`size-4 ${isValidating ? "animate-spin" : ""}`}
          />
        </Button>
      </header>
      )}
      {isLoading ? (
        <Loading />
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-100 bg-red-50 p-6"
        >
          <h2 className="font-medium text-red-800">
            No pudimos cargar tu equipo
          </h2>
          <p className="mt-2 text-sm text-red-700">{error.message}</p>
          <Button className="mt-4" variant="outline" onClick={() => mutate()}>
            Volver a intentar
          </Button>
        </div>
      ) : (
        data && (
          <>
            {estandar ? (
              <ResumenFranja
                cifra={pending.length}
                etiqueta={<>Por<br />autorizar</>}
                segmentos={[
                  { id: "pendientes", label: "Por autorizar", n: stats[0].value, color: "#f59e0b", activo: tab === "pending", onClick: stats[0].action },
                  { id: "vacaciones", label: "De vacaciones hoy", n: stats[1].value, color: "#2563eb", activo: tab === "calendar", onClick: stats[1].action },
                  { id: "equipo", label: "Colaboradores a tu cargo", n: stats[2].value, color: "#94a3b8", enBarra: false },
                ]}
              />
            ) : (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {stats.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-3 sm:p-4"
                >
                  <div>
                    <p className="min-h-8 text-[10px] leading-4 text-gray-500 sm:min-h-0 sm:text-xs">
                      {item.label}
                    </p>
                    {item.action ? (
                      <button
                        type="button"
                        onClick={item.action}
                        aria-label={`${item.value} ${item.label}`}
                        className="mt-1 text-2xl font-semibold hover:text-blue-600"
                      >
                        {item.value}
                      </button>
                    ) : (
                      <p className="mt-1 text-2xl font-semibold">
                        {item.value}
                      </p>
                    )}
                  </div>
                  <span
                    className={`hidden rounded-xl p-2.5 sm:block ${item.color}`}
                  >
                    <item.icon className="size-5" />
                  </span>
                </div>
              ))}
            </div>
            )}
            <Tabs value={tab} onValueChange={changeTab}>
              <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b border-gray-200 bg-transparent p-0 pb-0.5">
                <TabsTrigger
                  value="pending"
                  className="flex-1 gap-2 rounded-none border-0 border-b-2 border-transparent px-2 py-3 sm:flex-none text-xs shadow-none data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 data-[state=active]:shadow-none sm:px-4 sm:text-sm"
                >
                  <ClipboardCheck className="hidden size-4 sm:block" />
                  Por autorizar{" "}
                  <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600">
                    {pending.length}
                  </span>
                </TabsTrigger>
                <TabsTrigger
                  value="history"
                  className="flex-1 gap-2 rounded-none border-0 border-b-2 border-transparent px-2 py-3 sm:flex-none text-xs data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 data-[state=active]:shadow-none sm:px-4 sm:text-sm"
                >
                  <History className="hidden size-4 sm:block" />
                  Historial
                </TabsTrigger>
                <TabsTrigger
                  value="calendar"
                  className="flex-1 gap-2 rounded-none border-0 border-b-2 border-transparent px-2 py-3 sm:flex-none text-xs data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 data-[state=active]:shadow-none sm:px-4 sm:text-sm"
                >
                  <CalendarDays className="hidden size-4 sm:block" />
                  Calendario
                </TabsTrigger>
              </TabsList>
              <TabsContent value={tab} className="mt-4">
                {!data.team.length ? (
                  <Empty title="Aún no tienes colaboradores asignados">
                    RH puede asignarte como responsable de autorizar vacaciones
                    o permisos en el registro de cada colaborador.
                  </Empty>
                ) : (
                  <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
                    <section
                      className="min-w-0 space-y-4"
                      aria-label={
                        tab === "pending"
                          ? "Solicitudes pendientes"
                          : tab === "history"
                            ? "Historial de solicitudes"
                            : "Calendario de vacaciones"
                      }
                    >
                      <div className={estandar ? FILA_FILTROS : "flex flex-wrap gap-2"}>
                        <div className={estandar ? BUSCADOR : "relative min-w-40 flex-1"}>
                          <Search className={estandar ? BUSCADOR_ICONO : "absolute left-3 top-3 size-4 text-gray-400"} />
                          <Input
                            aria-label="Buscar solicitudes"
                            placeholder="Buscar colaborador o solicitud…"
                            className={estandar ? BUSCADOR_CAMPO : "h-10 rounded-lg border-gray-200 pl-9"}
                            value={query}
                            onChange={(e) => {
                              setQuery(e.target.value);
                              setPage(1);
                            }}
                          />
                        </div>
                        <select
                          aria-label="Colaborador"
                          className={`${estandar ? SELECT_ESTANDAR : selectClass} max-w-full`}
                          value={employee}
                          onChange={(e) => {
                            setEmployee(e.target.value);
                            setPage(1);
                          }}
                        >
                          <option value="all">Todo mi equipo</option>
                          {ordenarEmpleados(data.team, (p) => p.name).map((person) => (
                            <option key={person.id} value={person.id}>
                              {person.name}
                            </option>
                          ))}
                        </select>
                        {tab === "history" && (
                          <>
                            <select
                              aria-label="Estado"
                              className={estandar ? SELECT_ESTANDAR : selectClass}
                              value={status}
                              onChange={(e) => {
                                setStatus(e.target.value);
                                setPage(1);
                              }}
                            >
                              <option value="all">Todos los estados</option>
                              <option value="aprobado">Aprobadas</option>
                              <option value="rechazado">Rechazadas</option>
                              <option value="cancelado">Canceladas</option>
                            </select>
                            <select
                              aria-label="Año del historial"
                              className={estandar ? SELECT_ESTANDAR : selectClass}
                              value={year}
                              onChange={(e) => {
                                setYear(e.target.value);
                                setPage(1);
                              }}
                            >
                              <option value="all">Todos los años</option>
                              {years.map((value) => (
                                <option key={value}>{value}</option>
                              ))}
                            </select>
                            <Button
                              variant="outline"
                              className={estandar ? BOTON_FILTRO : "h-10"}
                              disabled={!filtered.length}
                              onClick={exportHistory}
                            >
                              <Download className="size-4" />
                              Exportar
                            </Button>
                          </>
                        )}
                      </div>
                      {tab === "calendar" ? (
                        <TeamCalendar
                          requests={filtered}
                          today={today}
                          calendar={calendar}
                          onSelect={openRequest}
                          selectedId={selectedId}
                        />
                      ) : (
                        <>
                          {tabla ? null : (
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span>
                              {filtered.length}{" "}
                              {filtered.length === 1
                                ? "solicitud"
                                : "solicitudes"}
                              {tab === "pending"
                                ? " por revisar"
                                : " en el historial"}
                            </span>
                            <span>
                              {tab === "pending"
                                ? "Más recientes primero"
                                : "Aprobadas, rechazadas y canceladas"}
                            </span>
                          </div>
                          )}
                          {!filtered.length ? (
                            <Empty
                              title={
                                query ||
                                employee !== "all" ||
                                status !== "all" ||
                                year !== "all"
                                  ? "Sin coincidencias"
                                  : tab === "pending"
                                    ? "Todo al día"
                                    : "Aún no hay solicitudes resueltas"
                              }
                            >
                              {tab === "pending" && !query && employee === "all"
                                ? "No tienes solicitudes pendientes. Puedes consultar el historial y el calendario en cualquier momento."
                                : "Prueba con otro colaborador o cambia los filtros."}
                            </Empty>
                          ) : tabla ? (
                            <div className={TARJETA_TABLA}>
                              <BarraTabla
                                page={currentPage}
                                limit={porPagina}
                                total={filtered.length}
                                onPageChange={setPage}
                                onLimitChange={(n) => { setPorPagina(n); setPage(1); }}
                                izquierda={
                                  <span className="text-[13px] text-slate-500">
                                    {tab === "pending" ? "Más recientes primero" : "Aprobadas, rechazadas y canceladas"}
                                  </span>
                                }
                              />
                              <div className={DESPLAZA_TABLA}>
                                <table className="w-full border-collapse">
                                  <thead>
                                    <tr className={FILA_ENCABEZADO}>
                                      <th className={TH_NOMBRE}>Colaborador</th>
                                      <th className={TH}>Tipo</th>
                                      <th className={TH}>Días</th>
                                      <th className={TH}>Fechas</th>
                                      <th className={TH}>Estado</th>
                                      <th className={TH_ACCIONES}>Acciones</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {visible.map((row) => {
                                      const activa = String(selectedId) === String(row.id);
                                      return (
                                        <tr key={row.id} className={`${FILA_CLIC} ${activa ? "bg-blue-50/60" : ""}`} aria-selected={activa}
                                          onClick={() => openRequest(row)}>
                                          <td className={CELDA_NOMBRE}>{row.empleado_nombre}</td>
                                          <td>{row.tipo_permiso_nombre || "Permiso"}</td>
                                          <td>{requestedDays(row, calendar) ?? "—"}</td>
                                          <td>{formatRange(row)}</td>
                                          <td><span className={etiqueta(tonoEstado(row))}>{row.estado || "Sin estado"}</span></td>
                                          <td className={CELDA_ACCIONES}>
                                            <AccionesFila acciones={[{ accion: "ver", etiqueta: `Revisar solicitud de ${row.empleado_nombre}`, onClick: () => openRequest(row) }]} />
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {visible.map((row) => (
                                <button
                                  type="button"
                                  key={row.id}
                                  onClick={() => openRequest(row)}
                                  aria-pressed={
                                    String(selectedId) === String(row.id)
                                  }
                                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${String(selectedId) === String(row.id) ? "border-blue-400 bg-blue-50/40 ring-1 ring-blue-100" : "border-gray-200 bg-white hover:border-blue-200 hover:bg-gray-50/50"}`}
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-gray-900">
                                      {row.empleado_nombre}
                                    </p>
                                    <p className="mt-1 text-xs text-gray-500">
                                      {row.tipo_permiso_nombre || "Permiso"} ·{" "}
                                      {requestedDays(row, calendar) ?? "—"} días
                                    </p>
                                    <p className="mt-2 text-xs leading-5 text-gray-600">
                                      {formatRange(row)}
                                    </p>
                                  </div>
                                  <div className="flex shrink-0 flex-col items-end gap-2">
                                    <Status row={row} />
                                    <span className="inline-flex items-center text-[11px] font-medium text-blue-600">
                                      Revisar
                                      <ChevronRight className="size-3" />
                                    </span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                          {!tabla && pages > 1 && (
                            <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500">
                              <span>
                                Página {currentPage} de {pages}
                              </span>
                              <div className="flex gap-2">
                                <Button
                                  size="icon"
                                  variant="outline"
                                  aria-label="Página anterior"
                                  disabled={currentPage === 1}
                                  onClick={() => setPage(currentPage - 1)}
                                >
                                  <ChevronLeft className="size-4" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="outline"
                                  aria-label="Página siguiente"
                                  disabled={currentPage === pages}
                                  onClick={() => setPage(currentPage + 1)}
                                >
                                  <ChevronRight className="size-4" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </section>
                    {wide && (
                      <aside
                        aria-label="Detalle de solicitud"
                        className="sticky top-5 max-h-[calc(100dvh-6rem)] overflow-hidden rounded-xl border border-gray-200 bg-white"
                      >
                        {detail ? (
                          <div className="h-[clamp(24rem,calc(100dvh-25rem),48rem)]">
                            {detail}
                          </div>
                        ) : (
                          <div className="px-7 py-20 text-center">
                            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                              <ClipboardCheck className="size-6" />
                            </span>
                            <h2 className="mt-4 text-sm font-semibold">
                              Selecciona una solicitud
                            </h2>
                            <p className="mt-2 text-sm leading-6 text-gray-500">
                              Aquí verás las fechas, el saldo de vacaciones y el
                              historial del colaborador.
                            </p>
                          </div>
                        )}
                      </aside>
                    )}
                  </div>
                )}
              </TabsContent>
            </Tabs>
            {!wide && (
              <Dialog
                open={mobileOpen && !!selected}
                onOpenChange={setMobileOpen}
              >
                <DialogContent
                  style={{ top: 0, left: 0, transform: "none" }}
                  className="inset-0 flex h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:max-w-none"
                  onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    restoreFocus.current?.focus?.();
                  }}
                >
                  <div className="border-b border-gray-100 px-5 py-4 pr-12">
                    <DialogTitle className="text-base">
                      Detalle de solicitud
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                      Fechas, saldo, historial y acciones de autorización.
                    </DialogDescription>
                  </div>
                  <div className="min-h-0 flex-1">{detail}</div>
                </DialogContent>
              </Dialog>
            )}
          </>
        )
      )}
    </main>
  );
}
