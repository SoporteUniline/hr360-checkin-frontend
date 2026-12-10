"use client";

// Super Admin › Empresas › Facturas: «Domiciliado · VISA •••• 4242» si la empresa tiene cobro domiciliado (19/01/2027).
// Pide GET /stripe/domiciliacion/admin?empresa_id=… (solo Admin). Si el último cargo falló, «Reintentar cargo» de esa
// factura (POST …/admin/facturas/:id/reintentar: revisa en Stripe y nunca cobra dos veces). Sin domiciliar: nada.
import { useState } from "react";
import useSWR from "swr";
import Cookies from "js-cookie";
import { RefreshCw } from "lucide-react";
import axios from "@/lib/axios";
import { fetcherWithToken } from "@/lib/fetcher";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { textoTarjeta } from "./FormaDePago";

export default function DomiciliadoEtiqueta({ empresaId, onReintento = null }) {
  const { data, mutate } = useSWR(empresaId ? `/stripe/domiciliacion/admin?empresa_id=${empresaId}` : null, fetcherWithToken, { shouldRetryOnError: false });
  const [ocupado, setOcupado] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const d = data?.domiciliados?.[0];
  if (!d?.activo) return null;
  const reintentar = async (f) => {
    setOcupado(f.factura_id);
    setMensaje(null);
    try {
      const { data: r } = await axios.post(`/stripe/domiciliacion/admin/facturas/${f.factura_id}/reintentar`, {}, { headers: { Authorization: `Bearer ${Cookies.get("token")}` } });
      setMensaje(r.ya_pagada ? "La factura ya estaba pagada." : r.pagada ? "Cargo aprobado." : `Stripe respondió: ${r.estado || "sin cobrar"}.`);
    } catch (e) {
      setMensaje(e?.response?.data?.reason || e?.response?.data?.error || "No se pudo reintentar el cargo.");
    } finally {
      setOcupado(null);
      mutate();
      onReintento?.();
    }
  };
  const fallo = d.ultimo_cargo?.estado === "fallo";
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px]" data-domiciliado-etiqueta>
      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-[#2563eb]" data-domiciliado>Domiciliado · {textoTarjeta(d.tarjeta)}</span>
      {d.tarjeta?.vencida ? <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-semibold text-red-700">Tarjeta vencida</span>
        : d.tarjeta?.por_vencer ? <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">Tarjeta por vencer</span> : null}
      {fallo ? <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-semibold text-red-700" title={d.ultimo_cargo.error || ""}>Último cargo falló</span> : null}
      {d.cargos_fallidos?.filter((f) => f.factura_id).map((f) => (
        <BotonTexto key={f.stripe_invoice_id} className="!h-8" Icono={RefreshCw} disabled={ocupado === f.factura_id} onClick={() => reintentar(f)} data-reintentar-cargo={f.factura_id}>
          {ocupado === f.factura_id ? "Reintentando…" : `Reintentar cargo${f.numero_factura ? ` ${f.numero_factura}` : ""}`}
        </BotonTexto>
      ))}
      {mensaje ? <span role="status" className="text-slate-700">{mensaje}</span> : null}
    </div>
  );
}
