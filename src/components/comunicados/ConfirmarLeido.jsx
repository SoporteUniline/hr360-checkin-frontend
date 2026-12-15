"use client";
// «Confirmar de leído» de Mi espacio: casilla «Leí el comunicado y estoy enterado» + botón. Se guarda nombre, fecha, hora,
// IP y dispositivo (POST /mi/:id/confirmar). Lo usan el detalle de la publicación (DetallePost.jsx) y, desde el
// 02/12/2026 (maqueta «Muro» aprobada), la ventana que abre el botón verde «Confirmar de leído» de la tarjeta del muro.
import { useState } from "react";
import { Capacitor } from "@capacitor/core";
import { CheckCircle2 } from "lucide-react";
import axios from "@/lib/axios";
import { API_MI, dispositivo, errorDe, fechaHora, porConfirmar } from "@/lib/comunicados/comunicados.mjs";

const esNativo = () => { try { return Capacitor.isNativePlatform() || navigator.userAgent.includes("AdamiaAppNative"); } catch { return false; } };

/** enVentana: sin el recuadro ámbar (ya va dentro de una ventana). alConfirmar(confirmado_en). */
export default function ConfirmarLeido({ it, tz, alConfirmar, enVentana = false }) {
  const [enterado, setEnterado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  if (it.confirmado_en) {
    return <p role="status" className="flex items-center gap-2 rounded-2xl border border-green-200 bg-green-50 p-4 text-[15px] font-semibold text-green-800" data-confirmado><CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />Confirmaste de leído el {fechaHora(it.confirmado_en, { tz })}.</p>;
  }
  if (!porConfirmar(it)) return null;
  const confirmar = async () => {
    setEnviando(true); setError(null);
    try { const r = await axios.post(`${API_MI}/${encodeURIComponent(it.id)}/confirmar`, { dispositivo: dispositivo(navigator.userAgent, esNativo()) }); await alConfirmar(r.data?.confirmado_en ?? new Date().toISOString()); }
    catch (e) { setError(errorDe(e, "No se pudo confirmar. Intenta de nuevo.")); }
    finally { setEnviando(false); }
  };
  const idCasilla = `enterado-${it.id}${enVentana ? "-ventana" : ""}`;
  return (
    <section aria-label="Confirmar de leído" className={enVentana ? "grid gap-3" : "grid gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4"} data-confirmar>
      <label htmlFor={idCasilla} className="flex min-h-11 cursor-pointer items-center gap-3">
        <input id={idCasilla} type="checkbox" className="size-6 accent-[#2563EB]" checked={enterado} onChange={(e) => setEnterado(e.target.checked)} />
        <span className="text-[15px] font-semibold text-slate-900">Leí el comunicado y estoy enterado</span>
      </label>
      {error ? <p role="alert" className="text-[13px] text-red-700">{error}</p> : null}
      <button type="button" disabled={!enterado || enviando} onClick={confirmar} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#2563EB] px-4 text-[16px] font-bold text-white disabled:opacity-50">{enviando ? "Confirmando…" : "Confirmar de leído"}</button>
      <p className="text-center text-[13px] text-slate-600">Se guarda tu nombre, la fecha y la hora.</p>
    </section>
  );
}
