"use client";

import React, { useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { enqueueSnackbar } from "notistack";
import { fetcherWithToken } from "@/lib/fetcher";
import { pedir } from "@/lib/cobranza/api";
import {
  AlertTriangle,
  Ban,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Download,
  FileText,
  RefreshCw,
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

const ESTADOS = ["Pendiente", "Vencida", "Pagada Stripe", "Pagada Externa", "Cancelada", "Compensada", "Reembolsada"];
const TONO = {
  Pendiente: "aviso",
  Vencida: "error",
  "Pagada Stripe": "exito",
  "Pagada Externa": "info",
  Cancelada: "neutro",
  // (17/12/2026, docs/cupones-y-stripe.md del backend) Ni deuda ni pago: saldo a favor y dinero devuelto.
  Compensada: "info",
  Reembolsada: "neutro",
};
const esPendiente = (e) => e === "Pendiente" || e === "Vencida";
function mensajeRecalc(r, nombre) {
  if (!r) return "Recalculado.";
  if (r.ok === false) return `${nombre}: ${r.reason || "sin cambios"}`;
  if (r.action === "sin_cobro") return `${nombre}: ya estaba al corriente, sin cobro.`;
  if (r.action === "incluido_en_factura_mensual") return `${nombre}: los nuevos entran en la factura mensual.`;
  return `${nombre}: facturación recalculada ✓`;
}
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
      if (!m.has(k)) m.set(k, { k, nombre, empresaId: f.empresa_id || null, facturas: [], saldo: 0, pend: 0 });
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

  const { mutate } = useSWRConfig();
  const refrescar = () => { mutate("/stripe/facturas-recientes?limit=100"); mutate("/stripe/dashboard-financiero"); };

  const [pago, setPago] = useState(null);
  const [pagoForm, setPagoForm] = useState({ metodo_pago: "Transferencia", referencia_pago: "", notas: "" });
  const [pagando, setPagando] = useState(false);
  const abrirPago = (f) => { setPago(f); setPagoForm({ metodo_pago: "Transferencia", referencia_pago: "", notas: "" }); };
  const confirmarPago = async (e) => {
    e.preventDefault();
    if (!pago?.id) return;
    setPagando(true);
    try {
      await pedir(`/stripe/facturas/${pago.id}/pago-externo`, {
        metodo: "POST",
        cuerpo: {
          metodo_pago: pagoForm.metodo_pago || "Transferencia",
          referencia_pago: pagoForm.referencia_pago?.trim() || `MANUAL-${Date.now()}`,
          reflect_in_stripe: true,
          extender_periodo: true,
          notas: pagoForm.notas?.trim() || "Pago externo registrado desde Facturación",
        },
      });
      enqueueSnackbar("Factura marcada como pagada externa.", { variant: "success" });
      setPago(null);
      refrescar();
    } catch {
      enqueueSnackbar("No se pudo marcar la factura.", { variant: "error" });
    } finally {
      setPagando(false);
    }
  };

  const [recalc, setRecalc] = useState(null);
  const recalcular = async (empresaId, nombre) => {
    if (!empresaId || recalc) return;
    setRecalc(empresaId);
    try {
      const r = await pedir(`/stripe/recalcular-empleados/${empresaId}`, { metodo: "POST" });
      enqueueSnackbar(mensajeRecalc(r, nombre), { variant: r?.ok === false ? "warning" : "success" });
      mutate("/stripe/facturas-recientes?limit=100");
      mutate("/stripe/dashboard-financiero");
    } catch {
      enqueueSnackbar("No se pudo recalcular la facturación.", { variant: "error" });
    } finally {
      setRecalc(null);
    }
  };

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
                  <div className="flex w-full items-center gap-2 px-4 py-3 hover:bg-slate-50 sm:px-5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => toggle(g.k)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left sm:gap-3"
                    >
                      {abierto ? <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" /> : <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
                      <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="truncate font-semibold text-slate-800">{g.nombre}</span>
                      <span className="hidden text-[12px] text-slate-400 sm:inline">{g.facturas.length} factura{g.facturas.length === 1 ? "" : "s"}</span>
                    </button>
                    {g.pend > 0 ? (
                      <span className={etiqueta("error")}>{g.pend} por cobrar · {money(g.saldo)}</span>
                    ) : (
                      <span className={etiqueta("exito")}>Al corriente</span>
                    )}
                    {g.empresaId ? (
                      <button
                        type="button"
                        onClick={() => recalcular(g.empresaId, g.nombre)}
                        disabled={recalc === g.empresaId}
                        title="Recalcular empleados facturados y generar el ajuste del mes"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${recalc === g.empresaId ? "animate-spin" : ""}`} />
                        <span className="hidden sm:inline">Recalcular</span>
                      </button>
                    ) : null}
                  </div>
                  {abierto ? (
                    <div className={DESPLAZA_TABLA}>
                      <Tabla filas={g.facturas} onPagar={abrirPago} />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div className={DESPLAZA_TABLA}>
            <Tabla filas={filtradas} conEmpresa onPagar={abrirPago} />
          </div>
        )}
      </div>

      {pago ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={() => !pagando && setPago(null)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={confirmarPago} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3">
              <h3 className="text-base font-semibold text-slate-800">Marcar factura como pagada</h3>
              <p className="text-[13px] text-slate-500">Confirma el pago externo de esta factura.</p>
            </div>
            <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-[13px]">
              <div><div className="text-[11px] text-slate-400">Factura</div><div className="font-semibold text-slate-800">{pago.numero_factura || pago.stripe_invoice_id || `#${pago.id}`}</div></div>
              <div><div className="text-[11px] text-slate-400">Monto</div><div className="font-semibold text-slate-800">{money(pago.total)}</div></div>
              <div className="col-span-2"><div className="text-[11px] text-slate-400">Empresa</div><div className="text-slate-700">{pago.nombre_empresa || pago.cliente_nombre || "—"}</div></div>
            </div>
            <label className="mb-1 block text-[12px] font-semibold text-slate-600">Método de pago</label>
            <select value={pagoForm.metodo_pago} onChange={(e) => setPagoForm((p) => ({ ...p, metodo_pago: e.target.value }))} className={`mb-3 w-full ${SELECT}`}>
              <option value="Transferencia">Transferencia</option>
              <option value="Efectivo">Efectivo</option>
              <option value="Cortesia">Cortesía</option>
              <option value="Otro">Otro</option>
            </select>
            <label className="mb-1 block text-[12px] font-semibold text-slate-600">Referencia</label>
            <input value={pagoForm.referencia_pago} onChange={(e) => setPagoForm((p) => ({ ...p, referencia_pago: e.target.value }))} placeholder="Ej. SPEI-12345, comprobante, folio…" className="mb-3 h-10 w-full rounded-xl border border-slate-200 px-3 text-base sm:text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none" />
            <label className="mb-1 block text-[12px] font-semibold text-slate-600">Notas</label>
            <textarea value={pagoForm.notas} onChange={(e) => setPagoForm((p) => ({ ...p, notas: e.target.value }))} placeholder="Observaciones del pago…" className="mb-3 min-h-20 w-full rounded-xl border border-slate-200 px-3 py-2 text-base sm:text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none" />
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-800">
              Al confirmar, la factura se marcará como <b>Pagada Externa</b>, se reflejará en Stripe como pago externo y se registrará en el historial de pagos.
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPago(null)} disabled={pagando} className="h-10 rounded-xl border border-slate-200 px-4 text-[13px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Cancelar</button>
              <button type="submit" disabled={pagando} className="h-10 rounded-xl bg-green-600 px-4 text-[13px] font-semibold text-white hover:bg-green-700 disabled:opacity-50">{pagando ? "Registrando…" : "Confirmar pago"}</button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function Tabla({ filas, conEmpresa = false, onPagar }) {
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
                {onPagar && esPendiente(f.estado) ? (
                  <button type="button" onClick={() => onPagar(f)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Marcar pagada
                  </button>
                ) : null}
                {f.invoice_pdf ? (
                  <a href={f.invoice_pdf} target="_blank" rel="noopener noreferrer" title="Descargar PDF"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                    <Download className="h-3.5 w-3.5" /> PDF
                  </a>
                ) : null}
                {!f.hosted_invoice_url && !f.invoice_pdf && !(onPagar && esPendiente(f.estado)) ? <span className="text-xs text-slate-300">—</span> : null}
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
