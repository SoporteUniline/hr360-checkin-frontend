"use client";

import React, { useMemo, useState } from "react";
import useSWR from "swr";
import { fetcherWithToken } from "@/lib/fetcher";
import {
  AlertTriangle,
  Ban,
  Building2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Download,
  FileText,
  Search,
  Wallet,
  X,
} from "lucide-react";
import {
  BUSCADOR,
  BUSCADOR_CAMPO,
  BUSCADOR_ICONO,
  DESPLAZA_TABLA,
  FILA,
  FILA_ENCABEZADO,
  SIN_DATOS,
  TARJETA_TABLA,
  TH,
  TH_ACCIONES,
  etiqueta,
} from "@/components/tabla/estandar/estilos";

const money = (v) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(Number(v || 0));

const fecha = (v) => {
  if (!v) return "—";
  const [f, h] = String(v).split(" ");
  const [y, m, d] = f.split("-");
  if (!y || !m || !d) return String(v);
  return `${d}/${m}/${y}${h ? ` ${h.slice(0, 5)}` : ""}`;
};

const ESTADOS = ["Pendiente", "Vencida", "Pagada Stripe", "Pagada Externa", "Cancelada"];
const TONO = {
  Pendiente: "aviso",
  Vencida: "error",
  "Pagada Stripe": "exito",
  "Pagada Externa": "info",
  Cancelada: "neutro",
};
const esPendiente = (e) => e === "Pendiente" || e === "Vencida";
const SELECT =
  "h-10 rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-[13px] font-semibold text-slate-700 focus:border-[#2563eb] focus:outline-none";

export default function FacturacionDashboardPage() {
  const { data, isLoading, error } = useSWR("/stripe/dashboard-financiero", fetcherWithToken);
  const { data: facturasData } = useSWR("/stripe/facturas-recientes?limit=100", fetcherWithToken);

  const resumen = data?.resumen || {};
  const facturas = useMemo(() => facturasData?.data || [], [facturasData]);

  const [buscar, setBuscar] = useState("");
  const [estado, setEstado] = useState("");
  const [agrupar, setAgrupar] = useState(true);
  const [cerrados, setCerrados] = useState(() => new Set());

  const filtradas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return facturas.filter((f) => {
      if (estado && f.estado !== estado) return false;
      if (!q) return true;
      return [f.nombre_empresa, f.cliente_nombre, f.cliente_email, f.numero_factura, f.stripe_invoice_id]
        .some((x) => String(x || "").toLowerCase().includes(q));
    });
  }, [facturas, buscar, estado]);

  const grupos = useMemo(() => {
    const m = new Map();
    for (const f of filtradas) {
      const nombre = f.nombre_empresa || f.cliente_nombre || f.cliente_email || "Sin empresa";
      const k = f.empresa_id ? `e${f.empresa_id}` : `n${nombre}`;
      if (!m.has(k)) m.set(k, { k, nombre, facturas: [], saldo: 0, pend: 0 });
      const g = m.get(k);
      g.facturas.push(f);
      if (esPendiente(f.estado)) {
        g.saldo += Number(f.total || 0);
        g.pend += 1;
      }
    }
    return [...m.values()].sort((a, b) => b.saldo - a.saldo || a.nombre.localeCompare(b.nombre));
  }, [filtradas]);

  const limpiar = () => { setBuscar(""); setEstado(""); };
  const toggle = (k) =>
    setCerrados((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });

  if (isLoading) return <p className="text-sm text-gray-500">Cargando facturación…</p>;
  if (error)
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Error al cargar la facturación.
      </div>
    );

  return (
    <div className="space-y-5" data-vista="facturacion" data-estilo="adamia">
      <div>
        <h1 className="text-xl font-semibold text-slate-800">Facturación Adamia</h1>
        <p className="text-sm text-slate-500">
          Facturas, pagos y adeudos. Filtra, agrupa por empresa y cobra desde aquí.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Metrica titulo="Total cobrado" valor={money(resumen.total_cobrado)} Icono={Wallet} />
        <Metrica titulo="Saldo pendiente" valor={money(resumen.saldo_pendiente)} Icono={AlertTriangle} tono="text-amber-600" />
        <Metrica titulo="Facturas" valor={resumen.total_facturas || 0} Icono={FileText} />
        <Metrica titulo="Pendientes" valor={resumen.facturas_pendientes || 0} Icono={FileText} />
        <Metrica titulo="Vencidas" valor={resumen.facturas_vencidas || 0} Icono={AlertTriangle} tono="text-red-600" />
        <Metrica titulo="Suspendidas" valor={resumen.empresas_suspendidas || 0} Icono={Ban} />
      </div>

      <div className={TARJETA_TABLA}>
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-800">Facturas</h2>
            <p className="text-[13px] text-slate-500">
              {filtradas.length} de {facturas.length} · {grupos.length} empresa{grupos.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className={BUSCADOR}>
              <Search className={BUSCADOR_ICONO} />
              <input
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
                placeholder="Buscar empresa, factura, correo…"
                className={`${BUSCADOR_CAMPO} h-10 w-full rounded-xl border border-slate-200 text-base sm:text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none`}
              />
            </div>
            <select value={estado} onChange={(e) => setEstado(e.target.value)} className={SELECT}>
              <option value="">Todos los estados</option>
              {ESTADOS.map((e) => (<option key={e} value={e}>{e}</option>))}
            </select>
            <button
              type="button"
              onClick={() => setAgrupar((v) => !v)}
              aria-pressed={agrupar}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-[13px] font-semibold ${agrupar ? "border-[#2563eb] bg-blue-50 text-[#1d4ed8]" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
            >
              <Building2 className="h-4 w-4" /> Agrupar
            </button>
            {(buscar || estado) ? (
              <button type="button" onClick={limpiar} className="inline-flex h-10 items-center gap-1 rounded-xl px-2.5 text-[13px] font-semibold text-slate-500 hover:text-slate-900">
                <X className="h-4 w-4" /> Limpiar
              </button>
            ) : null}
          </div>
        </div>

        {filtradas.length === 0 ? (
          <div className={SIN_DATOS}>No hay facturas con esos filtros.</div>
        ) : agrupar ? (
          <div className="divide-y divide-slate-100">
            {grupos.map((g) => {
              const abierto = !cerrados.has(g.k);
              return (
                <div key={g.k}>
                  <button
                    type="button"
                    onClick={() => toggle(g.k)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 sm:px-5"
                  >
                    {abierto ? <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" /> : <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
                    <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="flex-1 truncate font-semibold text-slate-800">{g.nombre}</span>
                    <span className="hidden text-[12px] text-slate-400 sm:inline">{g.facturas.length} factura{g.facturas.length === 1 ? "" : "s"}</span>
                    {g.pend > 0 ? (
                      <span className={etiqueta("error")}>{g.pend} por cobrar · {money(g.saldo)}</span>
                    ) : (
                      <span className={etiqueta("exito")}>Al corriente</span>
                    )}
                  </button>
                  {abierto ? (
                    <div className={DESPLAZA_TABLA}>
                      <Tabla filas={g.facturas} />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div className={DESPLAZA_TABLA}>
            <Tabla filas={filtradas} conEmpresa />
          </div>
        )}
      </div>
    </div>
  );
}

function Tabla({ filas, conEmpresa = false }) {
  return (
    <table className="w-full border-collapse text-[13px]">
      <thead>
        <tr className={FILA_ENCABEZADO}>
          <th className={TH}>Factura</th>
          {conEmpresa ? <th className={TH}>Empresa</th> : null}
          <th className={TH}>Periodo</th>
          <th className={`${TH} text-right`}>Total</th>
          <th className={TH}>Estado</th>
          <th className={TH}>Emisión</th>
          <th className={TH_ACCIONES}>Acciones</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((f) => (
          <tr key={f.id} className={FILA}>
            <td>
              <div className="font-semibold text-slate-800">{f.numero_factura || f.stripe_invoice_id || `#${f.id}`}</div>
              <div className="text-[11px] text-slate-400">{f.cliente_email}</div>
            </td>
            {conEmpresa ? <td>{f.nombre_empresa || f.cliente_nombre || "—"}</td> : null}
            <td>{fecha(f.periodo_inicio)} – {fecha(f.periodo_fin)}</td>
            <td className="text-right font-semibold text-slate-800">{money(f.total)}</td>
            <td><span className={etiqueta(TONO[f.estado] || "neutro")}>{f.estado || "—"}</span></td>
            <td>{fecha(f.fecha_emision)}</td>
            <td className="!py-1.5 text-right">
              <div className="flex items-center justify-end gap-2">
                {f.hosted_invoice_url && esPendiente(f.estado) ? (
                  <a href={f.hosted_invoice_url} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]">
                    <CreditCard className="h-3.5 w-3.5" /> Pagar
                  </a>
                ) : null}
                {f.invoice_pdf ? (
                  <a href={f.invoice_pdf} target="_blank" rel="noopener noreferrer" title="Descargar PDF"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                    <Download className="h-3.5 w-3.5" /> PDF
                  </a>
                ) : null}
                {!f.hosted_invoice_url && !f.invoice_pdf ? <span className="text-xs text-slate-300">—</span> : null}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Metrica({ titulo, valor, Icono, tono = "text-slate-800" }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between text-slate-400">
        <p className="text-[11px] font-semibold uppercase tracking-wide">{titulo}</p>
        <Icono className="h-4 w-4" />
      </div>
      <p className={`text-xl font-semibold tabular-nums ${tono}`}>{valor}</p>
    </div>
  );
}
