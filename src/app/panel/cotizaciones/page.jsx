"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Plus, RotateCcw, Search } from "lucide-react";
import { EncabezadoPagina } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, FILA_FILTROS,
  SIN_DATOS, TARJETA_TABLA, TH, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";

// Cotizaciones (admin), ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina → buscador
// en una fila sin tarjeta → TARJETA_TABLA con BarraTabla arriba (antes TablePagination abajo, dentro de una Card).
// Sin acciones por fila (no había). Celular: las tarjetas de siempre.

function formatCurrencyMXN(value) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("es-MX");
}

export default function CotizacionesAdminPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10); // 10/50/100 del estándar (antes 20)
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const endpoint = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (search) params.set("search", search);
    return `/checador/contrataciones/cotizaciones/admin?${params.toString()}`;
  }, [page, limit, search]);

  const { data, isLoading } = useSWR(endpoint, fetcherWithToken, swr_config);
  const cotizaciones = data?.cotizaciones || [];
  const total = Number(data?.total || 0);

  const onSearch = () => {
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="space-y-5" data-vista="lista-cotizaciones" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Cotizaciones"
        descripcion="Seguimiento de personas interesadas en ADAMIA desde la landing."
        acciones={(
          <>
            <Link href="/dashboard/cotizaciones/configuracion" className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">Configuración</Link>
            <Link href="/dashboard/cotizaciones/nueva" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2563eb] px-4 text-[13px] font-semibold text-white hover:bg-[#1d4ed8]"><Plus className="h-4 w-4" />Nueva cotización</Link>
          </>
        )}
      />

      {/* Filtros (estándar de listas): buscador sin tarjeta; se busca con Enter o «Buscar» (el servidor filtra). */}
      <div role="search" aria-label="Buscar cotizaciones" className={FILA_FILTROS} data-filtros-cotizaciones>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar por nombre, empresa, correo o teléfono</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar por nombre, empresa, correo o teléfono..."
            className={BUSCADOR_CAMPO}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSearch();
            }}
          />
        </label>
        <Button onClick={onSearch} className="rounded-xl" data-accion="buscar">
          Buscar
        </Button>
        <Button
          variant="ghost"
          onClick={() => { setSearchInput(""); setSearch(""); setPage(1); }}
          disabled={!search && !searchInput}
          className={BOTON_LIMPIAR}
          data-accion="limpiar"
        >
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>

      <section className={TARJETA_TABLA} aria-label="Cotizaciones" data-tabla-cotizaciones>
        <BarraTabla page={page} limit={limit} total={total} onPageChange={setPage} onLimitChange={setLimit} />

        {/* Celular: tarjetas de siempre. */}
        <div className="space-y-3 p-3 md:hidden">
          {isLoading ? (
            <div className={SIN_DATOS}>Cargando cotizaciones...</div>
          ) : cotizaciones.length === 0 ? (
            <div className={SIN_DATOS}>No hay cotizaciones registradas.</div>
          ) : (
            cotizaciones.map((row) => (
              <article
                key={row.id}
                className="rounded-xl border border-slate-200 bg-white p-3 text-[13px] text-slate-700"
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-800">#{row.id}</p>
                  <span className={etiqueta("neutro")}>{row.estado || "Pendiente"}</span>
                </div>
                <p className="mt-2 font-semibold text-slate-800">
                  {row.nombre_contacto || "—"}
                </p>
                <p className="text-slate-500">{row.empresa || "—"}</p>
                <div className="mt-2 space-y-1">
                  <p><span className="text-slate-500">Tel:</span> {row.telefono || "—"}</p>
                  <p><span className="text-slate-500">Correo:</span> {row.correo || "—"}</p>
                  <p>
                    <span className="text-slate-500">Plan:</span> {row.meses ?? "—"} meses •{" "}
                    {row.empleados ?? "—"} empleados
                  </p>
                  <p><span className="text-slate-500">Total:</span> {formatCurrencyMXN(row.monto_total)}</p>
                  <p><span className="text-slate-500">Fecha:</span> {formatDateTime(row.fecha_cotizacion)}</p>
                </div>
              </article>
            ))
          )}
        </div>

        <div className={`hidden md:block ${DESPLAZA_TABLA}`}>
          <table className="w-full border-collapse" data-tabla-cotizaciones-estandar>
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th scope="col" className={TH_NOMBRE}>Nombre</th>
                <th scope="col" className={TH}>ID</th>
                <th scope="col" className={TH}>Empresa</th>
                <th scope="col" className={TH}>Teléfono</th>
                <th scope="col" className={TH}>Correo</th>
                <th scope="col" className={`${TH} text-right`}>Empleados</th>
                <th scope="col" className={`${TH} text-right`}>Meses</th>
                <th scope="col" className={`${TH} text-right`}>Precio mensual</th>
                <th scope="col" className={`${TH} text-right`}>Total</th>
                <th scope="col" className={`${TH} text-right`}>Descuento</th>
                <th scope="col" className={TH}>Origen</th>
                <th scope="col" className={TH}>Estado</th>
                <th scope="col" className={TH}>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td className={SIN_DATOS} colSpan={13}>
                    Cargando cotizaciones...
                  </td>
                </tr>
              ) : cotizaciones.length === 0 ? (
                <tr>
                  <td className={SIN_DATOS} colSpan={13}>
                    No hay cotizaciones registradas.
                  </td>
                </tr>
              ) : (
                cotizaciones.map((row) => (
                  <tr key={row.id} className={FILA} data-cotizacion={row.id}>
                    <td className={CELDA_NOMBRE}>{row.nombre_contacto || <span className={VACIO}>—</span>}</td>
                    <td>{row.id}</td>
                    <td>{row.empresa || <span className={VACIO}>—</span>}</td>
                    <td>{row.telefono || <span className={VACIO}>—</span>}</td>
                    <td>{row.correo || <span className={VACIO}>—</span>}</td>
                    <td className="text-right">{row.empleados ?? <span className={VACIO}>—</span>}</td>
                    <td className="text-right">{row.meses ?? <span className={VACIO}>—</span>}</td>
                    <td className="text-right">{formatCurrencyMXN(row.precio_mensual)}</td>
                    <td className="text-right font-semibold text-slate-800">{formatCurrencyMXN(row.monto_total)}</td>
                    <td className="text-right">{Number(row.descuento_porcentaje || 0)}%</td>
                    <td><span className={etiqueta("info")}>{row.origen || "Web"}</span></td>
                    <td><span className={etiqueta("neutro")}>{row.estado || "Pendiente"}</span></td>
                    <td>{formatDateTime(row.fecha_cotizacion)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
