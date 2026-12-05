"use client";

// Dashboard › Ventas › Prospectos (solo administradores de ADAMIA). Maqueta aprobada «prospectos-partners» (05/12/2026),
// docs/ventas-partners.md. Todos los que pueden comprar ADAMIA: los del pop-up, /contacto, la página de un partner, los
// recursos y los que das de alta a mano o importas. Tres vistas: Lista, Tablero (arrastrar cambia la etapa; «Mover a…»
// con teclado) y Hoy (vencidos y lo de hoy). Se conserva todo lo de antes: buscador, filtros de noticias y origen, CSV
// (por omisión solo quienes aceptan noticias), «Avisar por WhatsApp a» y el enlace al newsletter.
// Backend: /api/checador/ventas (sin la migración de ventas responde los prospectos de siempre con crm_disponible=false).
// Letra de 16 px o más, títulos en 700, botones de 48 px con texto y sin degradados.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import Cookies from "js-cookie";
import { enqueueSnackbar } from "notistack";
import { fetcherWithToken } from "@/lib/fetcher";
import { consultaProspectos, textoOrigen, valorOrigen } from "@/lib/prospectos/reglas.mjs";
import { CANALES, ETAPAS, NOMBRE_RANGO, consultaVentas, fechaRelativa, siguienteAccion, textoOrigenVenta } from "@/lib/ventas/reglas.mjs";
import { lector, pedir } from "@/lib/ventas/api";
import AvisosWhatsapp from "./AvisosWhatsapp";
import Tablero from "./Tablero";
import { useMoverEtapa } from "./useMoverEtapa";
import { BOTON, CAMPO, Etiqueta, EtiquetaEtapa, PRIMARIO, SECUNDARIO, TARJETA } from "./piezas";

const API = `${process.env.NEXT_PUBLIC_RUTA_BACKEND ?? ""}/checador/prospectos`;
const VISTAS = [["lista", "Lista"], ["tablero", "Tablero"], ["hoy", "Hoy"]];

function Kpis({ k, alElegir }) {
  const items = [
    ["Nuevos esta semana", k?.nuevos_semana, null],
    ["Sin contactar", k?.sin_contactar, () => alElegir({ etapa: "nuevo" })],
    ["Seguimientos vencidos", k?.vencidos, () => alElegir({ vista: "hoy" })],
    ["Por partners (mes)", k?.por_partners_mes, () => alElegir({ origen: "canal:partner" })],
  ];
  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumen">
      {items.map(([t, v, accion]) => {
        const cifra = <span className={`block text-[1.75rem] font-bold leading-tight ${t === "Seguimientos vencidos" && v > 0 ? "text-[#B91C1C]" : ""}`}>{v == null ? "—" : Number(v).toLocaleString("es-MX")}</span>;
        return accion ? (
          <button key={t} type="button" onClick={accion} className={`${TARJETA} grid min-h-12 gap-1 p-4 text-left hover:border-[#2C56E8] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2C56E8]/40`}>
            <span className="text-[#4B5563]">{t}</span>{cifra}
          </button>
        ) : (
          <div key={t} className={`${TARJETA} grid gap-1 p-4`}><span className="text-[#4B5563]">{t}</span>{cifra}</div>
        );
      })}
    </section>
  );
}

function Hoy({ crm }) {
  const { data, error, mutate } = useSWR(crm ? "/checador/ventas/hoy" : null, lector);
  const hecha = async (t) => {
    try {
      await pedir(`/checador/ventas/tareas/${t.tarea_id}/hecha`, { metodo: "POST" });
      enqueueSnackbar("Tarea hecha.", { variant: "success" });
      mutate();
    } catch (e) { enqueueSnackbar(e.message, { variant: "error" }); }
  };
  if (!crm) return null;
  if (error) return <p role="alert" className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 font-bold text-[#991B1B]">{error.message}</p>;
  if (!data) return <p className={`${TARJETA} p-6 text-[#4B5563]`} role="status">Cargando…</p>;
  if (!data.items.length) return <div className={`${TARJETA} border-dashed p-10 text-center`}><p className="font-bold">Nada pendiente para hoy.</p><p className="text-[#4B5563]">Aquí aparecen las siguientes acciones y los seguimientos vencidos o de hoy.</p></div>;
  return (
    <section aria-label="Pendientes de hoy" className="grid gap-3">
      <p className="text-[#374151]">{`${data.vencidos} vencidos · ${data.de_hoy} para hoy`}</p>
      <ul className="grid gap-3">
        {data.items.map((t) => (
          <li key={`${t.tipo}-${t.tarea_id ?? t.prospecto_id}`} className={`${TARJETA} grid gap-2 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center`}>
            <div className="grid gap-1">
              <p className="font-bold break-words">{t.empresa || t.nombre}</p>
              <p className="break-words">{t.titulo || "Siguiente acción"}</p>
              <p className={t.vencido ? "font-bold text-[#B91C1C]" : "text-[#374151]"}>{t.vencido ? `Venció: ${fechaRelativa(t.vence_en, data.ahora)}` : fechaRelativa(t.vence_en, data.ahora)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {t.tarea_id ? <button type="button" className={SECUNDARIO} onClick={() => hecha(t)}>Marcar hecha</button> : null}
              <Link href={`/dashboard/prospectos/${t.prospecto_id}`} className={PRIMARIO}>Abrir</Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ProspectosPage() {
  const [vista, setVista] = useState("lista");
  const [texto, setTexto] = useState("");
  const [buscar, setBuscar] = useState("");
  const [etapa, setEtapa] = useState("");
  const [noticias, setNoticias] = useState("");
  const [origen, setOrigen] = useState("");
  const [pagina, setPagina] = useState(1);
  const [incluirTodos, setIncluirTodos] = useState(false);
  const [descargando, setDescargando] = useState(false);

  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("vista");
    if (VISTAS.some(([k]) => k === v)) setVista(v);
  }, []);
  const cambiarVista = (v) => {
    setVista(v);
    const url = new URL(window.location.href);
    if (v === "lista") url.searchParams.delete("vista"); else url.searchParams.set("vista", v);
    window.history.replaceState(null, "", url);
  };
  // El buscador espera a que dejes de escribir (no consulta en cada letra).
  useEffect(() => {
    const t = window.setTimeout(() => { setBuscar(texto); setPagina(1); }, 350);
    return () => window.clearTimeout(t);
  }, [texto]);

  const tablero = vista === "tablero";
  const llave = `/checador/ventas/prospectos${consultaVentas({ buscar, etapa: tablero ? "" : etapa, origen, noticias, pagina: tablero ? 1 : pagina, porPagina: tablero ? 500 : 0 })}`;
  const { data: datosVentas, error: errorVentas, isLoading, mutate } = useSWR(llave, lector, { keepPreviousData: true });
  // Backend sin el módulo de ventas todavía (404): la lista de siempre.
  const sinVentas = errorVentas?.estado === 404 || (datosVentas && !Array.isArray(datosVentas.prospectos));
  const llaveVieja = sinVentas ? `/checador/prospectos${consultaProspectos({ buscar, noticias, origen: origen.startsWith("canal:") ? "" : origen, pagina })}` : null;
  const { data: datosViejos, error: errorViejo } = useSWR(llaveVieja, fetcherWithToken, { keepPreviousData: true });
  const data = sinVentas ? datosViejos : datosVentas;
  const error = sinVentas ? errorViejo : errorVentas;
  const crm = !sinVentas && data?.crm_disponible === true;
  const prospectos = useMemo(() => (data?.prospectos ?? []).map((p) => ({ ...p, etapa: p.etapa || "nuevo" })), [data]);
  const total = data?.total ?? 0;
  const paginas = Math.max(1, Math.ceil(total / (data?.por_pagina || 50)));
  const mensajeError = error?.response?.data?.error || error?.message;
  const ahora = data?.ahora;
  const { mover, ventana } = useMoverEtapa({ partners: data?.partners ?? [], alCambiar: () => mutate() });

  const elegir = ({ etapa: e = "", vista: v, origen: o }) => {
    if (v) { cambiarVista(v); return; }
    cambiarVista("lista");
    setEtapa(e);
    if (o !== undefined) setOrigen(o);
    setPagina(1);
  };

  const descargar = async () => {
    setDescargando(true);
    try {
      const r = await fetch(`${API}/csv${consultaProspectos({ buscar, noticias, origen: origen.startsWith("canal:") ? "" : origen, todos: incluirTodos }, { csv: true })}`, {
        headers: { Authorization: `Bearer ${Cookies.get("token")}` },
      });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "No se pudo descargar el archivo.");
      const nombre = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1] || "prospectos.csv";
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = nombre;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      enqueueSnackbar(e.message, { variant: "error" });
    } finally {
      setDescargando(false);
    }
  };
  const cambiar = (set) => (e) => { set(e.target.value); setPagina(1); };
  const hayFiltros = buscar || noticias || origen || etapa;

  return (
    <div data-pagina="prospectos" className="grid min-w-0 gap-6 text-base text-[#0B1033]">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-[1.75rem] font-bold leading-tight">Prospectos</h1>
          <p className="text-[#4B5563]">Dashboard › Ventas · todos los que pueden comprar ADAMIA.</p>
          <p><Link href="/dashboard/newsletter" className="inline-flex min-h-12 items-center font-bold text-[#1E40C4] underline underline-offset-4">Newsletter semanal y Guía 2027</Link></p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard/prospectos/importar" className={SECUNDARIO}>Importar Excel</Link>
          <Link href="/dashboard/partners" className={SECUNDARIO}>Partners</Link>
          <Link href="/dashboard/prospectos/nuevo" className={PRIMARIO}>+ Nuevo prospecto</Link>
        </div>
      </header>

      {data && !crm ? (
        <p role="status" className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 font-bold text-[#92400E]">
          {data.aviso || "Falta correr la migración 20270111_ventas_partners.sql."} Mientras tanto ves la lista de siempre; etapas, tablero, partners y alta a mano se activan al correrla.
        </p>
      ) : null}

      <Kpis k={data?.kpis ?? (data?.resumen ? { nuevos_semana: null, sin_contactar: data.resumen.total } : null)} alElegir={elegir} />

      <div role="tablist" aria-label="Vista" className="flex flex-wrap gap-2">
        {VISTAS.map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={vista === k} onClick={() => cambiarVista(k)} disabled={!crm && k !== "lista"}
            className={`${BOTON} ${vista === k ? "bg-[#0B1033] text-white" : "border-2 border-[#C7CEDD] bg-white text-[#0B1033]"}`}>{t}</button>
        ))}
      </div>

      {vista !== "hoy" ? (
        <section className="grid gap-4" aria-label="Buscar y filtrar">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <input type="search" aria-label="Buscar" className={CAMPO} placeholder="Buscar empresa, contacto o teléfono…" value={texto} maxLength={100} onChange={(e) => setTexto(e.target.value)} />
            <select aria-label="Origen" className={CAMPO} value={origen} onChange={cambiar(setOrigen)}>
              <option value="">Todos los orígenes</option>
              {crm ? (
                <optgroup label="Origen de venta">
                  {CANALES.map((c) => <option key={c.clave} value={`canal:${c.clave}`}>{c.nombre}</option>)}
                </optgroup>
              ) : null}
              <optgroup label="Formulario">
                {(data?.origenes ?? []).filter((o) => o.origen_tipo === "popup" || o.origen_tipo === "contacto").map((o) => (
                  <option key={valorOrigen(o)} value={valorOrigen(o)}>{`${textoOrigen(o)} (${o.total})`}</option>
                ))}
              </optgroup>
            </select>
            <select aria-label="Aceptó noticias" className={CAMPO} value={noticias} onChange={cambiar(setNoticias)}>
              <option value="">Noticias: todos</option>
              <option value="1">Sí aceptó noticias</option>
              <option value="0">No aceptó noticias</option>
            </select>
          </div>
          {crm && !tablero ? (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Etapa">
              {[{ clave: "", nombre: "Todas" }, ...ETAPAS].map((e) => (
                <button key={e.clave || "todas"} type="button" aria-pressed={etapa === e.clave} onClick={() => { setEtapa(e.clave); setPagina(1); }}
                  className={`${BOTON} rounded-full px-4 ${etapa === e.clave ? "bg-[#0B1033] text-white" : "border border-[#C7CEDD] bg-white text-[#0B1033]"}`}>{e.nombre}</button>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {vista === "hoy" ? <Hoy crm={crm} /> : isLoading && !data ? (
        <p className={`${TARJETA} p-6 text-[#4B5563]`} role="status">Cargando prospectos…</p>
      ) : error ? (
        <p role="alert" className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 font-bold text-[#991B1B]">{mensajeError || "No se pudieron cargar los prospectos."}</p>
      ) : tablero ? (
        <Tablero prospectos={prospectos} ahora={ahora} onMover={mover} />
      ) : prospectos.length === 0 ? (
        <div className={`${TARJETA} border-dashed p-10 text-center`}>
          <p className="font-bold">{hayFiltros ? "Nadie coincide con la búsqueda." : "Aún no hay prospectos."}</p>
          <p className="text-[#4B5563]">Aparecen aquí cuando alguien deja sus datos en la página, llega por un partner o lo das de alta.</p>
        </div>
      ) : (
        <>
          {/* Escritorio y tableta: tabla. Encabezados en 16 px con estilo en línea: globals.css los fija en 12.5 px fuera de @layer. */}
          <div className={`${TARJETA} hidden overflow-x-auto md:block`}>
            <table className="w-full text-left text-base">
              <thead className="bg-[#F5F7FB] text-[#374151]">
                <tr>
                  {["Empresa", "Contacto", "Empleados", "Origen", "Etapa", "Siguiente acción"].map((t) => (
                    <th key={t} scope="col" className="px-4 py-3 font-bold" style={{ fontSize: 16 }}>{t}</th>
                  ))}
                  <th scope="col" className="px-4 py-3" style={{ fontSize: 16 }}><span className="sr-only">Abrir</span></th>
                </tr>
              </thead>
              <tbody>
                {prospectos.map((p) => {
                  const sig = siguienteAccion(p, ahora);
                  return (
                    <tr key={p.id} className="border-t border-[#E5E9F2] align-middle">
                      <td className="px-4 py-3 font-bold break-words">{p.empresa || <span className="font-normal text-[#4B5563]">Sin empresa</span>}</td>
                      <td className="px-4 py-3 break-words">{p.nombre}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{NOMBRE_RANGO[p.empleados_rango] ?? "—"}</td>
                      <td className="px-4 py-3"><Etiqueta tono={p.canal === "partner" ? "partner" : "info"}>{textoOrigenVenta(p)}</Etiqueta></td>
                      <td className="px-4 py-3"><div className="flex flex-wrap gap-1"><EtiquetaEtapa etapa={p.etapa} />{p.no_contactar ? <Etiqueta tono="error">No contactar</Etiqueta> : null}</div></td>
                      <td className={`px-4 py-3 break-words ${sig.vencida ? "font-bold text-[#B91C1C]" : ""}`}>{sig.texto}</td>
                      <td className="px-4 py-3 text-right">{crm ? <Link href={`/dashboard/prospectos/${p.id}`} className={SECUNDARIO} aria-label={`Abrir ${p.empresa || p.nombre}`}>Abrir</Link> : null}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* Celular: una tarjeta por prospecto. */}
          <ul className="grid gap-3 md:hidden" aria-label="Prospectos">
            {prospectos.map((p) => {
              const sig = siguienteAccion(p, ahora);
              return (
                <li key={p.id} className={`${TARJETA} grid gap-2 p-4 text-[17px]`}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 font-bold break-words">{p.empresa || p.nombre}</p>
                    <EtiquetaEtapa etapa={p.etapa} />
                  </div>
                  {p.empresa ? <p className="break-words">{p.nombre}</p> : null}
                  <div><Etiqueta tono={p.canal === "partner" ? "partner" : "info"}>{textoOrigenVenta(p)}</Etiqueta></div>
                  <p className={sig.vencida ? "font-bold text-[#B91C1C]" : "text-[#374151]"}>{sig.texto}</p>
                  {crm ? <Link href={`/dashboard/prospectos/${p.id}`} className={SECUNDARIO}>Abrir</Link> : null}
                </li>
              );
            })}
          </ul>
          <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Páginas">
            <p className="text-[#374151]">{`${total.toLocaleString("es-MX")} en total · página ${pagina} de ${paginas}`}</p>
            <div className="flex gap-3">
              <button type="button" className={`${BOTON} border-2 border-[#2C56E8] bg-white text-[#2C56E8]`} disabled={pagina <= 1} onClick={() => setPagina((n) => n - 1)}>Anterior</button>
              <button type="button" className={`${BOTON} border-2 border-[#2C56E8] bg-white text-[#2C56E8]`} disabled={pagina >= paginas} onClick={() => setPagina((n) => n + 1)}>Siguiente</button>
            </div>
          </nav>
        </>
      )}

      <section className={`${TARJETA} flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between`} aria-label="Descargar">
        <label htmlFor="csv-todos" className="flex cursor-pointer items-start gap-3 text-[#374151]">
          <input id="csv-todos" type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#2C56E8]" checked={incluirTodos} onChange={(e) => setIncluirTodos(e.target.checked)} />
          <span>Incluir en el archivo a quienes no aceptaron noticias</span>
        </label>
        <button type="button" onClick={descargar} disabled={descargando} className={PRIMARIO}>
          {descargando ? "Descargando…" : incluirTodos ? "Descargar CSV (todos)" : "Descargar CSV (aceptan noticias)"}
        </button>
      </section>

      <AvisosWhatsapp />
      {ventana}
    </div>
  );
}
