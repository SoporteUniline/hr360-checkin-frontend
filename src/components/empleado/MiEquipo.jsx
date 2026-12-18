"use client";

// «Mi equipo» del jefe (18/12/2026, mockup aprobado «Mi equipo del jefe»): su gente con cómo va hoy y, al elegir a
// alguien, su ficha de SOLO LECTURA con Permisos (calendario/tabla), Asistencias y Vacaciones.
// - Lista: GET /checador/mi-equipo/miembros; estado de hoy: GET /checador/mi-equipo/hoy (mismo cálculo del Monitor).
// - Ficha: GET /checador/mi-equipo/:id/detalle (el backend valida que sea de su equipo y quita CURP, RFC, NSS,
//   dirección, teléfono, correos, contratos y sueldo).
// Reusa las pestañas del Panel de empleado de RH (src/app/panel/panel-empleado/components): mismas vistas y cálculos.
// Autorizar sigue en «Solicitudes de mi equipo»; corregir checadas es de RH.
import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ArrowLeft, Search, UsersRound } from "lucide-react";
import { fetcherWithToken } from "@/lib/fetcher";
import useMonitorEquipo from "@/hooks/useMonitorEquipo";
import { resultadosHoy } from "@/lib/asistencia/hoyEquipo.mjs";
import { describir } from "@/lib/asistencia/hoy.mjs";
import { DataState } from "@/components/empleado/shared";
import { kpisFicha, sinAcentos } from "@/lib/miEquipo/ficha.mjs";
import PanelEmpleadoPermisos from "@/app/panel/panel-empleado/components/PanelEmpleadoPermisos";
import PanelEmpleadoAsistencias from "@/app/panel/panel-empleado/components/PanelEmpleadoAsistencias";
import PanelEmpleadoVacaciones from "@/app/panel/panel-empleado/components/PanelEmpleadoVacaciones";

export const RUTA_MI_EQUIPO = "/empleado/panel/mi-equipo";
const CHIP = {
  rojo: "bg-red-100 text-red-800", naranja: "bg-orange-100 text-orange-800", amarillo: "bg-yellow-100 text-yellow-800",
  verde: "bg-green-100 text-green-800", azul: "bg-blue-100 text-blue-800", rosa: "bg-rose-100 text-rose-800",
  gris: "bg-slate-200 text-slate-700", neutro: "bg-slate-100 text-slate-600",
};
const PESTANAS = [["permisos", "Permisos"], ["asistencias", "Asistencias"], ["vacaciones", "Vacaciones"]];
const iniciales = (nombre) => String(nombre ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase() || "?";

function Avatar({ nombre, grande = false }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-blue-50 font-bold text-blue-800 ${grande ? "size-14 text-lg" : "size-10 text-[13px]"}`}>
      {iniciales(nombre)}
    </span>
  );
}

function Lista({ miembros, hoy, elegido, onElegir }) {
  const [busqueda, setBusqueda] = useState("");
  const visibles = useMemo(() => {
    const q = sinAcentos(busqueda.trim());
    return q ? miembros.filter((m) => sinAcentos(m.nombre_completo).includes(q)) : miembros;
  }, [miembros, busqueda]);
  return (
    <section aria-label="Mi gente" className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4" data-lista-equipo>
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar en mi equipo…" aria-label="Buscar en mi equipo"
          className="h-11 w-full rounded-xl border border-slate-300 pl-9 pr-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:h-10 sm:text-sm" />
      </label>
      <ul className="flex flex-col gap-1.5">
        {visibles.map((m) => {
          const h = hoy.get(m.id_empleado);
          const activo = elegido === m.id_empleado;
          return (
            <li key={m.id_empleado}>
              <button type="button" onClick={() => onElegir(m.id_empleado)} aria-current={activo ? "true" : undefined} data-miembro={m.id_empleado}
                className={`flex w-full min-w-0 items-center gap-3 rounded-xl border-2 p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                  ${activo ? "border-blue-600 bg-blue-50" : "border-transparent hover:bg-slate-50"}`}>
                <Avatar nombre={m.nombre_completo} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <b className="truncate text-[15px] text-slate-900">{m.nombre_completo}</b>
                  <span className="truncate text-[13px] text-slate-500">{[m.puesto, m.sucursal].filter(Boolean).join(" · ") || "Sin puesto"}</span>
                </span>
                {h ? <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${CHIP[h.tono] ?? CHIP.neutro}`} data-hoy>{h.chip}</span> : null}
              </button>
            </li>
          );
        })}
        {!visibles.length ? <li className="p-4 text-center text-sm text-slate-500">Nadie coincide con «{busqueda}».</li> : null}
      </ul>
      <p className="rounded-xl bg-slate-50 p-3 text-[13px] leading-relaxed text-slate-600">
        Ves solo a quien te tiene como <b>jefe inmediato</b> o como <b>responsable de autorizar</b> sus permisos o vacaciones.
      </p>
    </section>
  );
}

function Ficha({ id, miembro, hoy, onVolver }) {
  const { data, error, isLoading, mutate } = useSWR(id ? `/checador/mi-equipo/${id}/detalle` : null, fetcherWithToken, { shouldRetryOnError: false });
  const [pestana, setPestana] = useState("permisos");
  const kpis = useMemo(() => kpisFicha(data), [data]);
  const general = data?.informacion_general ?? {};
  const nombre = general.nombre_completo?.trim() || miembro?.nombre_completo || "";
  return (
    <section aria-label={`Ficha de ${nombre}`} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6" data-ficha-equipo={id}>
      <button type="button" onClick={onVolver} className="flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-blue-700">
        <ArrowLeft className="size-4" aria-hidden="true" />Mi equipo
      </button>
      <header className="flex min-w-0 items-center gap-3">
        <Avatar nombre={nombre} grande />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">{nombre}</h2>
            {hoy ? <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${CHIP[hoy.tono] ?? CHIP.neutro}`}>Hoy: {hoy.chip}</span> : null}
          </div>
          <p className="text-sm text-slate-500">
            {[general.puesto || miembro?.puesto, general.unidad_negocio || miembro?.sucursal, general.antiguedad ? `${general.antiguedad} en la empresa` : null].filter(Boolean).join(" · ")}
          </p>
        </div>
        <span className="hidden shrink-0 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 sm:inline">Solo lectura</span>
      </header>
      <DataState loading={isLoading && !data} error={error} retry={mutate}>
        {data ? (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-kpis-equipo>
              {kpis.map((k) => (
                <div key={k.clave} className="rounded-xl bg-slate-50 px-3 py-2.5" data-kpi={k.clave}>
                  <p className="text-[13px] font-semibold text-slate-600">{k.etiqueta}</p>
                  <p className={`text-2xl font-bold tabular-nums ${k.tono}`}>{k.valor}</p>
                </div>
              ))}
            </div>
            <div role="tablist" aria-label="Información de la persona" className="-mx-1 flex gap-1 overflow-x-auto border-b border-slate-200 px-1">
              {PESTANAS.map(([clave, texto]) => (
                <button key={clave} type="button" role="tab" aria-selected={pestana === clave} onClick={() => setPestana(clave)} data-pestana={clave}
                  className={`min-h-11 shrink-0 border-b-[3px] px-3 text-sm font-semibold ${pestana === clave ? "border-blue-600 text-blue-700" : "border-transparent text-slate-600"}`}>
                  {texto}
                </button>
              ))}
            </div>
            <div role="tabpanel" className="min-w-0">
              {pestana === "permisos" ? <PanelEmpleadoPermisos datosEmpleado={data} /> : null}
              {pestana === "asistencias" ? <PanelEmpleadoAsistencias datosEmpleado={data} /> : null}
              {pestana === "vacaciones" ? <PanelEmpleadoVacaciones datosEmpleado={data} /> : null}
            </div>
            <p className="text-sm text-slate-600">
              Para autorizar lo pendiente ve a{" "}
              <Link href="/empleado/panel/solicitudes-equipo" className="font-semibold text-blue-700 underline-offset-2 hover:underline">Solicitudes de mi equipo</Link>.
              Las checadas las corrige Recursos Humanos.
            </p>
          </>
        ) : null}
      </DataState>
    </section>
  );
}

export default function MiEquipo() {
  const { data, error, isLoading, mutate } = useSWR("/checador/mi-equipo/miembros", fetcherWithToken, { shouldRetryOnError: false });
  const { data: dataHoy } = useMonitorEquipo();
  const miembros = useMemo(() => data?.miembros ?? [], [data]);
  const hoy = useMemo(() => {
    const zona = dataHoy?.zona_horaria || "America/Mexico_City";
    const mapa = new Map();
    for (const r of resultadosHoy(dataHoy?.registros ?? [], zona)) mapa.set(Number(r.dia.registro.id_empleado), describir(r));
    return mapa;
  }, [dataHoy]);
  // La app del empleado mide como máximo 768 px (EmployeeShell, max-w-3xl) también en computadora: a ese ancho las dos
  // columnas del mockup cortaban las tablas, así que en todos los tamaños va primero la lista y luego la ficha.
  const [elegido, setElegido] = useState(null);
  const miembro = miembros.find((m) => m.id_empleado === elegido) ?? null;

  return (
    <div className="space-y-4" data-pantalla="mi-equipo">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Mi equipo</h1>
        <p className="mt-1 text-sm text-slate-500">
          {data?.es_jefe ? `${miembros.length} ${miembros.length === 1 ? "persona te reporta" : "personas te reportan"} · sus permisos, asistencias y vacaciones` : "Las personas a tu cargo"}
        </p>
      </div>
      <DataState loading={isLoading && !data} error={error} retry={mutate}>
        {data && !data.es_jefe ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <UsersRound className="size-8 text-slate-400" aria-hidden="true" />
            <p className="font-semibold text-slate-900">No tienes personas a tu cargo</p>
            <p className="text-sm text-slate-500">Cuando Recursos Humanos te asigne un equipo, aquí verás a tu gente.</p>
          </div>
        ) : data ? (
          elegido != null
            ? <Ficha key={elegido} id={elegido} miembro={miembro} hoy={hoy.get(elegido)} onVolver={() => setElegido(null)} />
            : <Lista miembros={miembros} hoy={hoy} elegido={elegido} onElegir={setElegido} />
        ) : null}
      </DataState>
    </div>
  );
}
