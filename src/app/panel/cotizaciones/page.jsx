"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Plus, RotateCcw, Search, CheckCircle2, Clock } from "lucide-react";
import { EncabezadoPagina } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, FILA_FILTROS,
  SIN_DATOS, TARJETA_TABLA, TH, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";

// Cotizaciones (admin). Dos pestañas: «Mis cotizaciones» (las creadas en el editor, cotizaciones_emitidas) y «Del sitio»
// (los leads del cotizador público). La última arriba (orden del servidor), cards compactas y filtro por fechas.

const money = (v) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: 2 }).format(Number(v || 0));
const fechaHora = (v) => { if (!v) return "—"; const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString("es-MX"); };
const fechaCorta = (v) => { if (!v) return "—"; const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }); };
const IN = "h-10 rounded-xl border border-slate-200 px-3 text-base sm:text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none";

export default function CotizacionesAdminPage() {
  const [tab, setTab] = useState("mias");
  return (
    <div className="space-y-5" data-vista="lista-cotizaciones" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Cotizaciones"
        descripcion="Crea cotizaciones y mándalas por correo, o revisa las solicitudes del sitio."
        acciones={(
          <>
            <Link href="/dashboard/cotizaciones/configuracion" className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">Configuración</Link>
            <Link href="/dashboard/cotizaciones/nueva" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2563eb] px-4 text-[13px] font-semibold text-white hover:bg-[#1d4ed8]"><Plus className="h-4 w-4" />Nueva cotización</Link>
          </>
        )}
      />

      <div className="flex gap-1 border-b border-slate-200">
        {[["mias", "Mis cotizaciones"], ["sitio", "Del sitio"]].map(([k, txt]) => (
          <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-3 pb-2.5 pt-1 text-[14px] font-semibold ${tab === k ? "border-[#2563eb] text-[#2563eb]" : "border-transparent text-slate-500 hover:text-slate-900"}`}>{txt}</button>
        ))}
      </div>

      {tab === "mias" ? <MisCotizaciones /> : <DelSitio />}
    </div>
  );
}

// ── Mis cotizaciones (cotizaciones_emitidas) ──
function MisCotizaciones() {
  const [buscar, setBuscar] = useState("");
  const [q, setQ] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const url = useMemo(() => {
    const p = new URLSearchParams({ por_pagina: "100" });
    if (q) p.set("buscar", q);
    if (desde) p.set("desde", desde);
    if (hasta) p.set("hasta", hasta);
    return `/checador/cotizaciones?${p.toString()}`;
  }, [q, desde, hasta]);

  const { data, isLoading } = useSWR(url, fetcherWithToken, swr_config);
  const filas = data?.filas || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <label className={`${BUSCADOR} min-w-[200px] flex-1`}>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input type="search" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar por cliente, empresa, folio..." className={BUSCADOR_CAMPO} onKeyDown={(e) => e.key === "Enter" && setQ(buscar.trim())} />
        </label>
        <div className="flex flex-col"><span className="mb-1 text-[11px] text-slate-500">Desde</span><input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={IN} /></div>
        <div className="flex flex-col"><span className="mb-1 text-[11px] text-slate-500">Hasta</span><input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={IN} /></div>
        <Button onClick={() => setQ(buscar.trim())} className="rounded-xl">Buscar</Button>
        {(q || desde || hasta || buscar) && (
          <Button variant="ghost" onClick={() => { setBuscar(""); setQ(""); setDesde(""); setHasta(""); }} className={BOTON_LIMPIAR}><RotateCcw className="mr-1.5 h-4 w-4" />Limpiar</Button>
        )}
      </div>

      {isLoading ? (
        <p className={SIN_DATOS}>Cargando…</p>
      ) : data?.sin_tabla ? (
        <p className={SIN_DATOS}>Aún no está lista la base de datos de cotizaciones. En cuanto se aplique la migración, aquí verás las que envíes.</p>
      ) : filas.length === 0 ? (
        <p className={SIN_DATOS}>Todavía no has creado cotizaciones. Dale a «Nueva cotización».</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filas.map((c) => (
            <Link key={c.id} href={`/dashboard/cotizaciones/nueva?id=${c.id}`}
              className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:border-[#2563eb] hover:shadow-sm">
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${c.estado === "enviada" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                {c.estado === "enviada" ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-slate-900">{c.cliente_empresa || c.cliente_nombre || "Sin cliente"}</p>
                <p className="truncate text-[12px] text-slate-500">{c.folio} · {fechaCorta(c.enviado_en || c.creado_en)}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[14px] font-bold text-slate-900 tabular-nums">{money(c.total)}</p>
                <span className={`text-[11px] font-semibold ${c.estado === "enviada" ? "text-green-700" : "text-amber-700"}`}>{c.estado === "enviada" ? "Enviada" : "Borrador"}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Del sitio (leads del cotizador público) ──
function DelSitio() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const endpoint = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set("search", search);
    return `/checador/contrataciones/cotizaciones/admin?${params.toString()}`;
  }, [page, limit, search]);

  const { data, isLoading } = useSWR(endpoint, fetcherWithToken, swr_config);
  const cotizaciones = data?.cotizaciones || [];
  const total = Number(data?.total || 0);
  const onSearch = () => { setPage(1); setSearch(searchInput.trim()); };

  return (
    <div className="space-y-4">
      <div role="search" aria-label="Buscar solicitudes" className={FILA_FILTROS}>
        <label className={BUSCADOR}>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Buscar por nombre, empresa, correo o teléfono..." className={BUSCADOR_CAMPO} onKeyDown={(e) => e.key === "Enter" && onSearch()} />
        </label>
        <Button onClick={onSearch} className="rounded-xl">Buscar</Button>
        <Button variant="ghost" onClick={() => { setSearchInput(""); setSearch(""); setPage(1); }} disabled={!search && !searchInput} className={BOTON_LIMPIAR}><RotateCcw className="mr-1.5 h-4 w-4" />Limpiar</Button>
      </div>

      <section className={TARJETA_TABLA} aria-label="Solicitudes del sitio">
        <BarraTabla page={page} limit={limit} total={total} onPageChange={setPage} onLimitChange={setLimit} />
        <div className="space-y-3 p-3 md:hidden">
          {isLoading ? <div className={SIN_DATOS}>Cargando…</div> : cotizaciones.length === 0 ? <div className={SIN_DATOS}>No hay solicitudes.</div> : cotizaciones.map((row) => (
            <article key={row.id} className="rounded-xl border border-slate-200 bg-white p-3 text-[13px] text-slate-700">
              <div className="flex items-center justify-between"><p className="font-semibold text-slate-800">#{row.id}</p><span className={etiqueta("neutro")}>{row.estado || "Pendiente"}</span></div>
              <p className="mt-2 font-semibold text-slate-800">{row.nombre_contacto || "—"}</p>
              <p className="text-slate-500">{row.empresa || "—"}</p>
              <div className="mt-2 space-y-1">
                <p><span className="text-slate-500">Tel:</span> {row.telefono || "—"}</p>
                <p><span className="text-slate-500">Correo:</span> {row.correo || "—"}</p>
                <p><span className="text-slate-500">Plan:</span> {row.meses ?? "—"} meses • {row.empleados ?? "—"} empleados</p>
                <p><span className="text-slate-500">Total:</span> {money(row.monto_total)}</p>
                <p><span className="text-slate-500">Fecha:</span> {fechaHora(row.fecha_cotizacion)}</p>
              </div>
            </article>
          ))}
        </div>
        <div className={`hidden md:block ${DESPLAZA_TABLA}`}>
          <table className="w-full border-collapse">
            <thead><tr className={FILA_ENCABEZADO}>
              <th scope="col" className={TH_NOMBRE}>Nombre</th><th scope="col" className={TH}>ID</th><th scope="col" className={TH}>Empresa</th>
              <th scope="col" className={TH}>Teléfono</th><th scope="col" className={TH}>Correo</th><th scope="col" className={`${TH} text-right`}>Empleados</th>
              <th scope="col" className={`${TH} text-right`}>Meses</th><th scope="col" className={`${TH} text-right`}>Total</th><th scope="col" className={TH}>Estado</th><th scope="col" className={TH}>Fecha</th>
            </tr></thead>
            <tbody>
              {isLoading ? <tr><td className={SIN_DATOS} colSpan={10}>Cargando…</td></tr> : cotizaciones.length === 0 ? <tr><td className={SIN_DATOS} colSpan={10}>No hay solicitudes.</td></tr> : cotizaciones.map((row) => (
                <tr key={row.id} className={FILA}>
                  <td className={CELDA_NOMBRE}>{row.nombre_contacto || <span className={VACIO}>—</span>}</td>
                  <td>{row.id}</td><td>{row.empresa || <span className={VACIO}>—</span>}</td>
                  <td>{row.telefono || <span className={VACIO}>—</span>}</td><td>{row.correo || <span className={VACIO}>—</span>}</td>
                  <td className="text-right">{row.empleados ?? <span className={VACIO}>—</span>}</td>
                  <td className="text-right">{row.meses ?? <span className={VACIO}>—</span>}</td>
                  <td className="text-right font-semibold text-slate-800">{money(row.monto_total)}</td>
                  <td><span className={etiqueta("neutro")}>{row.estado || "Pendiente"}</span></td>
                  <td>{fechaHora(row.fecha_cotizacion)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
