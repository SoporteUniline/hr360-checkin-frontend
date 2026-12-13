"use client";

// (12/12/2026) Configuración del emisor de cotizaciones (sale en el PDF y el correo): datos fiscales, bancarios y políticas.
// RFC y bancarios en blanco a propósito: los llena el admin. Se guarda en ajustes_sistema vía /checador/cotizaciones/config.
import { useEffect, useState } from "react";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { ArrowLeft, Loader2, Plus, X } from "lucide-react";
import Link from "next/link";
import { pedir, lector } from "@/lib/ventas/api";

const IN = "h-10 w-full rounded-xl border border-slate-200 px-3 text-base sm:text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none";
const LBL = "block text-[12px] font-semibold text-slate-600 mb-1.5 mt-3";
const CARD = "rounded-2xl border border-slate-200 bg-white p-5";
const CT = "text-[12px] font-bold uppercase tracking-wide text-slate-500 mb-2";

export default function ConfigCotizacionesPage() {
  const { data } = useSWR("/checador/cotizaciones/config", lector, { revalidateOnFocus: false });
  const [f, setF] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (data && !f) setF({ ...data, banco: { ...(data.banco || {}) }, politicas: (data.politicas || []).map((p) => ({ titulo: p.titulo || "", texto: (p.puntos || []).join("\n") })) });
  }, [data, f]);

  if (!f) return <div className="flex h-60 items-center justify-center text-slate-500"><Loader2 className="mr-2 h-5 w-5 animate-spin" />Cargando…</div>;

  const set = (k, v) => setF({ ...f, [k]: v });
  const setB = (k, v) => setF({ ...f, banco: { ...f.banco, [k]: v } });
  const setPol = (i, k, v) => setF({ ...f, politicas: f.politicas.map((p, j) => (j === i ? { ...p, [k]: v } : p)) });

  const guardar = async () => {
    setGuardando(true);
    try {
      const politicas = f.politicas.map((p) => ({ titulo: p.titulo, puntos: String(p.texto || "").split("\n").map((s) => s.trim()).filter(Boolean) }));
      await pedir("/checador/cotizaciones/config", { metodo: "PUT", cuerpo: { ...f, politicas } });
      enqueueSnackbar("Configuración guardada.", { variant: "success" });
    } catch (e) { enqueueSnackbar(e.message || "No se pudo guardar.", { variant: "error" }); }
    finally { setGuardando(false); }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-1 text-[13px] text-slate-700">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/cotizaciones" className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"><ArrowLeft className="h-4 w-4" /></Link>
          <h1 className="m-0 text-[22px] font-bold text-slate-900">Configuración de cotizaciones</h1>
        </div>
        <button onClick={guardar} disabled={guardando} className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#2563eb] px-4 font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60">{guardando && <Loader2 className="h-4 w-4 animate-spin" />}Guardar</button>
      </div>

      <div className={CARD}>
        <p className={CT}>Datos del emisor</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><label className={LBL}>Nombre</label><input className={IN} value={f.nombre || ""} onChange={(e) => set("nombre", e.target.value)} /></div>
          <div><label className={LBL}>Descripción</label><input className={IN} value={f.descripcion || ""} onChange={(e) => set("descripcion", e.target.value)} /></div>
          <div><label className={LBL}>Teléfono</label><input className={IN} value={f.telefono || ""} onChange={(e) => set("telefono", e.target.value)} /></div>
          <div><label className={LBL}>Correo</label><input className={IN} value={f.correo || ""} onChange={(e) => set("correo", e.target.value)} /></div>
          <div><label className={LBL}>Sitio web</label><input className={IN} value={f.sitio || ""} onChange={(e) => set("sitio", e.target.value)} /></div>
          <div><label className={LBL}>RFC</label><input className={IN} value={f.rfc || ""} onChange={(e) => set("rfc", e.target.value)} placeholder="Llénalo con tu RFC" /></div>
          <div className="col-span-2"><label className={LBL}>Dirección</label><input className={IN} value={f.direccion || ""} onChange={(e) => set("direccion", e.target.value)} /></div>
          <div><label className={LBL}>Color de acento</label><input className={IN + " h-10"} type="color" value={f.color || "#2563eb"} onChange={(e) => set("color", e.target.value)} /></div>
        </div>
      </div>

      <div className={CARD}>
        <p className={CT}>Datos bancarios (salen en el PDF)</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><label className={LBL}>Banco</label><input className={IN} value={f.banco.banco || ""} onChange={(e) => setB("banco", e.target.value)} /></div>
          <div><label className={LBL}>Titular</label><input className={IN} value={f.banco.titular || ""} onChange={(e) => setB("titular", e.target.value)} /></div>
          <div><label className={LBL}>CLABE</label><input className={IN} value={f.banco.clabe || ""} onChange={(e) => setB("clabe", e.target.value)} /></div>
          <div><label className={LBL}>No. Cuenta</label><input className={IN} value={f.banco.cuenta || ""} onChange={(e) => setB("cuenta", e.target.value)} /></div>
          <div><label className={LBL}>Moneda</label><input className={IN} value={f.banco.moneda || "MXN"} onChange={(e) => setB("moneda", e.target.value)} /></div>
        </div>
      </div>

      <div className={CARD}>
        <div className="mb-2 flex items-center justify-between">
          <p className={CT + " mb-0"}>Políticas y términos (página 2 del PDF)</p>
          <button onClick={() => setF({ ...f, politicas: [...f.politicas, { titulo: "", texto: "" }] })} className="inline-flex items-center gap-1 font-semibold text-[#2563eb]"><Plus className="h-4 w-4" />Sección</button>
        </div>
        <div className="space-y-3">
          {f.politicas.map((p, i) => (
            <div key={i} className="rounded-xl border border-slate-200 p-3">
              <div className="flex gap-2">
                <input className={IN + " flex-1"} placeholder="Título de la sección" value={p.titulo} onChange={(e) => setPol(i, "titulo", e.target.value)} />
                <button onClick={() => setF({ ...f, politicas: f.politicas.filter((_, j) => j !== i) })} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-slate-50"><X className="h-4 w-4" /></button>
              </div>
              <textarea className={IN + " mt-2 h-auto min-h-[100px] py-2"} placeholder="Un punto por línea" value={p.texto} onChange={(e) => setPol(i, "texto", e.target.value)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
