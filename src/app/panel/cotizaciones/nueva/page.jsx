"use client";

// (12/12/2026) Editor de cotizaciones de ADAMIA. Armas cliente + conceptos, eliges estilo de correo, adjuntas archivos y
// envías por Gmail (sistema@adamia.com.mx) con el PDF corporativo. El total lo recalcula el backend; aquí es solo preview.
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { ArrowLeft, Paperclip, Plus, Send, FileText, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { pedir, lector } from "@/lib/ventas/api";
import { calcularTotales, dinero, ESTILOS_CORREO } from "@/lib/cotizaciones/totales.mjs";
import { generarPdfCotizacion } from "@/lib/cotizaciones/pdf.mjs";

const IN = "h-10 w-full rounded-xl border border-slate-200 px-3 text-base sm:text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none";
const LBL = "block text-[12px] font-semibold text-slate-600 mb-1.5 mt-3";
const CARD = "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";
const CT = "text-[12px] font-bold uppercase tracking-wide text-slate-500 mb-3 flex items-center gap-2";
const num = "numeric";

const conceptoVacio = () => ({ concepto: "", descripcion: "", cantidad: 1, precio: 0, descuento: 0 });

export default function NuevaCotizacionPage() {
  // useSearchParams requiere un límite de Suspense en Next 15.
  return (
    <Suspense fallback={<div className="p-6 text-slate-500">Cargando…</div>}>
      <EditorCotizacion />
    </Suspense>
  );
}

function EditorCotizacion() {
  const { dataUser } = useAuth();
  const { data: emisor } = useSWR("/checador/cotizaciones/config", lector, { revalidateOnFocus: false });
  const params = useSearchParams();
  const idAbrir = params.get("id");
  // Si viene ?id= abre una cotización existente para verla/reenviarla.
  const { data: previa } = useSWR(idAbrir ? `/checador/cotizaciones/${idAbrir}` : null, lector, { revalidateOnFocus: false });

  const [cliente, setCliente] = useState({ nombre: "", empresa: "", correo: "", telefono: "" });
  const [conceptos, setConceptos] = useState([conceptoVacio()]);
  const [estilo, setEstilo] = useState("moderna");
  const [asunto, setAsunto] = useState("");
  const [mensaje, setMensaje] = useState("Hola, gracias por tu interés. Te comparto la cotización de ADAMIA con el detalle de lo que incluye. Quedo al pendiente para activarlo cuando gustes.");
  const [boton, setBoton] = useState({ texto: "Aceptar y contratar", url: "https://adamia.com.mx/contratar-plan" });
  const [vence, setVence] = useState("");
  const [conIva, setConIva] = useState(true);
  const [descGeneral, setDescGeneral] = useState("");
  const [adjuntos, setAdjuntos] = useState([]);
  const [subiendo, setSubiendo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const fileRef = useRef(null);

  const t = useMemo(() => calcularTotales(conceptos, { conIva, descuentoGeneral: Number(descGeneral) || 0 }), [conceptos, conIva, descGeneral]);

  // Cargar una cotización existente (al abrir desde el listado).
  const [cargada, setCargada] = useState(false);
  useEffect(() => {
    const c = previa?.cotizacion;
    if (!c || cargada) return;
    setCargada(true);
    setCliente({ nombre: c.cliente_nombre || "", empresa: c.cliente_empresa || "", correo: c.cliente_correo || "", telefono: c.cliente_telefono || "" });
    const items = (Array.isArray(c.conceptos) ? c.conceptos : []).map((x) => ({ concepto: x.concepto || "", descripcion: x.descripcion || "", cantidad: x.cantidad ?? 1, precio: x.precio ?? 0, descuento: x.descuento ?? 0 }));
    setConceptos(items.length ? items : [conceptoVacio()]);
    setEstilo(c.estilo_correo || "moderna");
    setAsunto(c.asunto || "");
    setMensaje(c.mensaje || "");
    setBoton({ texto: c.boton_texto || "", url: c.boton_url || "" });
    setVence(c.vence ? String(c.vence).slice(0, 10) : "");
    setConIva(Number(c.iva) > 0);
    const descLineas = items.reduce((s, x) => s + (Number(x.descuento) || 0), 0);
    setDescGeneral(String(Math.max(0, Math.round((Number(c.descuento) - descLineas) * 100) / 100) || ""));
    setAdjuntos(Array.isArray(c.adjuntos) ? c.adjuntos : []);
  }, [previa, cargada]);

  const setC = (i, campo, val) => setConceptos((cs) => cs.map((c, j) => (j === i ? { ...c, [campo]: val } : c)));
  const quitar = (i) => setConceptos((cs) => (cs.length > 1 ? cs.filter((_, j) => j !== i) : cs));

  const subirArchivo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { enqueueSnackbar("El archivo supera 10 MB.", { variant: "warning" }); return; }
    setSubiendo(true);
    try {
      const fd = new FormData();
      fd.append("archivo", file);
      const r = await pedir("/checador/cotizaciones/adjuntos", { metodo: "POST", formulario: fd });
      setAdjuntos((a) => [...a, { key: r.key, filename: r.filename, size: r.size }]);
    } catch (err) { enqueueSnackbar(err.message || "No se pudo subir el archivo.", { variant: "error" }); }
    finally { setSubiendo(false); if (fileRef.current) fileRef.current.value = ""; }
  };

  // Arma el cuerpo que espera el backend (con el PDF ya generado).
  const construirCuerpo = async () => {
    const cot = {
      folio: "", fecha: new Date().toISOString(), vence: vence || null,
      pago_titulo: "Cotización", asesor: dataUser?.nombre || "",
      cliente, conceptos: t.items, subtotal: t.subtotal, descuento: t.descuento, iva: t.iva, total: t.total, moneda: emisor?.banco?.moneda || "MXN",
    };
    const pdfDataUri = await generarPdfCotizacion({ emisor: emisor || {}, cotizacion: cot });
    const cuerpo = {
      cliente, conceptos: t.items, estilo_correo: estilo, asunto, mensaje, boton, vence: vence || null,
      moneda: cot.moneda, asesor: dataUser?.nombre || "", adjuntos, con_iva: conIva, descuento_general: Number(descGeneral) || 0,
    };
    return { cuerpo, pdfDataUri };
  };

  // El PDF va como archivo (multipart) y el resto en el campo "datos", para no rebasar el límite de JSON del servidor.
  const enviarFormData = async (ruta, cuerpo, pdfDataUri) => {
    const fd = new FormData();
    fd.append("datos", JSON.stringify(cuerpo));
    const blob = await (await fetch(pdfDataUri)).blob();
    fd.append("pdf", blob, "cotizacion.pdf");
    return pedir(ruta, { metodo: "POST", formulario: fd });
  };

  const verPdf = async () => {
    try {
      const uri = await generarPdfCotizacion({ emisor: emisor || {}, cotizacion: {
        fecha: new Date().toISOString(), vence: vence || null, pago_titulo: "Cotización", asesor: dataUser?.nombre || "",
        cliente, conceptos: t.items, subtotal: t.subtotal, descuento: t.descuento, iva: t.iva, total: t.total, moneda: emisor?.banco?.moneda || "MXN",
      } });
      const w = window.open();
      if (w) w.document.write(`<iframe src="${uri}" style="border:0;width:100%;height:100%"></iframe>`);
    } catch (e) { enqueueSnackbar("No se pudo generar el PDF.", { variant: "error" }); }
  };

  const validar = () => {
    if (!t.items.length) { enqueueSnackbar("Agrega al menos un concepto.", { variant: "warning" }); return false; }
    return true;
  };

  const enviarPrueba = async () => {
    if (!validar()) return;
    setEnviando(true);
    try {
      const { cuerpo, pdfDataUri } = await construirCuerpo();
      const r = await enviarFormData("/checador/cotizaciones/prueba", { ...cuerpo, correo: dataUser?.correo }, pdfDataUri);
      enqueueSnackbar(`Prueba enviada a ${r.correo} desde ${r.remitente || "Gmail"}. Revisa tu bandeja.`, { variant: "success" });
    } catch (e) { enqueueSnackbar(e.message || "No se pudo enviar la prueba.", { variant: "error" }); }
    finally { setEnviando(false); }
  };

  const enviarCliente = async () => {
    if (!validar()) return;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cliente.correo)) { enqueueSnackbar("Escribe el correo del cliente.", { variant: "warning" }); return; }
    if (!window.confirm(`Enviar la cotización a ${cliente.correo} por ${t.total ? dinero(t.total) : "—"}?`)) return;
    setEnviando(true);
    try {
      const { cuerpo, pdfDataUri } = await construirCuerpo();
      const r = await enviarFormData("/checador/cotizaciones/enviar", cuerpo, pdfDataUri);
      enqueueSnackbar(`Cotización enviada a ${r.correo} (folio ${r.folio}).`, { variant: "success" });
    } catch (e) { enqueueSnackbar(e.message || "No se pudo enviar.", { variant: "error" }); }
    finally { setEnviando(false); }
  };

  const guardarBorrador = async () => {
    try {
      const r = await pedir("/checador/cotizaciones", { metodo: "POST", cuerpo: { cliente, conceptos: t.items, estilo_correo: estilo, asunto, mensaje, boton, vence: vence || null, adjuntos, asesor: dataUser?.nombre } });
      enqueueSnackbar(`Borrador guardado (folio ${r.folio}).`, { variant: "success" });
    } catch (e) { enqueueSnackbar(e.message || "No se pudo guardar.", { variant: "error" }); }
  };

  return (
    <div className="space-y-5 p-1 text-[13px] text-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/cotizaciones" className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"><ArrowLeft className="h-4 w-4" /></Link>
          <div>
            <h1 className="m-0 text-[22px] font-bold text-slate-900">{previa?.cotizacion?.folio ? `Cotización ${previa.cotizacion.folio}` : "Nueva cotización"}</h1>
            <p className="m-0 text-[13px] text-slate-500">Se envía por Gmail desde {emisor?.correo || "sistema@adamia.com.mx"}.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={guardarBorrador} className="h-9 rounded-xl border border-slate-200 px-3 font-semibold text-slate-700 hover:bg-slate-50">Guardar borrador</button>
          <button onClick={verPdf} className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-3 font-semibold text-slate-700 hover:bg-slate-50"><FileText className="h-4 w-4" />Ver PDF</button>
          <button onClick={enviarPrueba} disabled={enviando} className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Enviar prueba a mí</button>
          <button onClick={enviarCliente} disabled={enviando} className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#2563eb] px-4 font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60">{enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Enviar al cliente</button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* ── Editor ── */}
        <div className="space-y-4">
          <div className={CARD}>
            <p className={CT}><span className="grid h-5 w-5 place-items-center rounded-full bg-blue-50 text-[11px] text-[#2563eb]">1</span> Cliente</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div><label className={LBL}>Nombre de contacto</label><input className={IN} value={cliente.nombre} onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })} /></div>
              <div><label className={LBL}>Empresa</label><input className={IN} value={cliente.empresa} onChange={(e) => setCliente({ ...cliente, empresa: e.target.value })} /></div>
              <div><label className={LBL}>Correo del cliente</label><input className={IN} type="email" value={cliente.correo} onChange={(e) => setCliente({ ...cliente, correo: e.target.value })} /></div>
              <div><label className={LBL}>Teléfono (opcional)</label><input className={IN} value={cliente.telefono} onChange={(e) => setCliente({ ...cliente, telefono: e.target.value })} /></div>
            </div>
          </div>

          <div className={CARD}>
            <p className={CT}><span className="grid h-5 w-5 place-items-center rounded-full bg-blue-50 text-[11px] text-[#2563eb]">2</span> Conceptos</p>
            <div className="space-y-2">
              {conceptos.map((c, i) => (
                <div key={i} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex gap-2">
                    <input className={IN + " flex-1"} placeholder="Concepto" value={c.concepto} onChange={(e) => setC(i, "concepto", e.target.value)} />
                    <button onClick={() => quitar(i)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-slate-50"><X className="h-4 w-4" /></button>
                  </div>
                  <input className={IN + " mt-2"} placeholder="Descripción (opcional)" value={c.descripcion} onChange={(e) => setC(i, "descripcion", e.target.value)} />
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div><label className="text-[11px] text-slate-500">Cant.</label><input className={IN} inputMode={num} value={c.cantidad} onChange={(e) => setC(i, "cantidad", e.target.value)} /></div>
                    <div><label className="text-[11px] text-slate-500">P. unit.</label><input className={IN} inputMode={num} value={c.precio} onChange={(e) => setC(i, "precio", e.target.value)} /></div>
                    <div><label className="text-[11px] text-slate-500">Desc.</label><input className={IN} inputMode={num} value={c.descuento} onChange={(e) => setC(i, "descuento", e.target.value)} /></div>
                    <div><label className="text-[11px] text-slate-500">Importe</label><div className="flex h-10 items-center justify-end rounded-xl bg-slate-50 px-3 font-semibold text-slate-900 tabular-nums">{dinero(t.items[i]?.importe)}</div></div>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => setConceptos((cs) => [...cs, conceptoVacio()])} className="mt-3 inline-flex items-center gap-1.5 font-semibold text-[#2563eb]"><Plus className="h-4 w-4" />Agregar concepto</button>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div><label className={LBL}>Descuento general ($)</label><input className={IN} inputMode={num} placeholder="0" value={descGeneral} onChange={(e) => setDescGeneral(e.target.value)} /></div>
              <div><label className={LBL}>Vigencia (fecha)</label><input className={IN} type="date" value={vence} onChange={(e) => setVence(e.target.value)} /></div>
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={conIva} onChange={(e) => setConIva(e.target.checked)} />
              Cobrar IVA (16%)
            </label>

            <div className="mt-4 w-full space-y-1 border-t border-slate-100 pt-3 sm:ml-auto sm:max-w-[280px] sm:border-t-0 sm:pt-0">
              <div className="flex justify-between text-slate-600"><span>Subtotal</span><span className="tabular-nums">{dinero(t.subtotal)}</span></div>
              {t.descuento > 0 && <div className="flex justify-between text-green-700"><span>Descuento</span><span className="tabular-nums">-{dinero(t.descuento)}</span></div>}
              {conIva && <div className="flex justify-between text-slate-600"><span>IVA 16%</span><span className="tabular-nums">{dinero(t.iva)}</span></div>}
              <div className="flex justify-between border-t-2 border-slate-900 pt-2 text-[15px] font-bold text-slate-900"><span>Total</span><span className="tabular-nums">{dinero(t.total)}</span></div>
            </div>
          </div>

          <div className={CARD}>
            <p className={CT}><span className="grid h-5 w-5 place-items-center rounded-full bg-blue-50 text-[11px] text-[#2563eb]">3</span> Correo</p>
            <label className={LBL}>Estilo</label>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {ESTILOS_CORREO.map((e) => (
                <button key={e.id} onClick={() => setEstilo(e.id)} className={`rounded-xl border-2 p-2 text-center text-[11px] font-semibold ${estilo === e.id ? "border-[#2563eb] bg-blue-50 text-[#2563eb]" : "border-slate-200 text-slate-600"}`}>{e.nombre}</button>
              ))}
            </div>
            <label className={LBL}>Asunto</label>
            <input className={IN} placeholder={`Cotización ADAMIA para ${cliente.empresa || "tu empresa"}`} value={asunto} onChange={(e) => setAsunto(e.target.value)} />
            <label className={LBL}>Mensaje (lo que escribes en el correo)</label>
            <textarea className={IN + " h-auto min-h-[140px] py-2"} value={mensaje} onChange={(e) => setMensaje(e.target.value)} placeholder="Escribe tu correo como en Gmail. La cotización va adjunta en PDF, abajo." />
          </div>

          <div className={CARD}>
            <p className={CT}><span className="grid h-5 w-5 place-items-center rounded-full bg-blue-50 text-[11px] text-[#2563eb]">4</span> Adjuntos</p>
            <input ref={fileRef} type="file" onChange={subirArchivo} className="hidden" />
            <button onClick={() => fileRef.current?.click()} disabled={subiendo} className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-60">
              {subiendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />} Agregar archivo (PDF, imágenes, Excel · máx 10 MB)
            </button>
            <div className="mt-2 space-y-2">
              {adjuntos.map((a, i) => (
                <div key={a.key} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                  <Paperclip className="h-4 w-4 text-slate-400" /><span className="truncate">{a.filename}</span>
                  <button onClick={() => setAdjuntos((xs) => xs.filter((_, j) => j !== i))} className="ml-auto text-slate-400 hover:text-slate-700"><X className="h-4 w-4" /></button>
                </div>
              ))}
              <p className="text-[12px] text-slate-500">La cotización en PDF se adjunta automáticamente.</p>
            </div>
          </div>
        </div>

        {/* ── Preview ── */}
        <div className="lg:sticky lg:top-4 lg:self-start">
          <p className="mb-2 text-[12px] text-slate-500">Vista previa del correo</p>
          <div className="overflow-hidden rounded-2xl border border-slate-200">
            <div className="border-b border-slate-200 bg-white px-4 py-2 text-[12px] text-slate-500">
              <b className="text-slate-900">De:</b> {emisor?.nombre || "ADAMIA"} &lt;{emisor?.correo || "sistema@adamia.com.mx"}&gt;<br />
              <b className="text-slate-900">Para:</b> {cliente.correo || "cliente@correo.com"}<br />
              <b className="text-slate-900">Asunto:</b> {asunto || `Cotización ADAMIA para ${cliente.empresa || "tu empresa"}`}
            </div>
            <div className="bg-slate-100 p-5">
              <div className="mx-auto max-w-[520px] overflow-hidden rounded-xl bg-white shadow-sm">
                <div className="h-2" style={{ background: estilo === "oscura" ? "#0f172a" : "#2563eb" }} />
                <div className="p-6">
                  <div className="flex items-center gap-2 text-[15px] font-bold text-slate-900"><span className="h-6 w-6 rounded-md bg-[#2563eb]" />{emisor?.nombre || "ADAMIA"}</div>
                  <p className="mb-1 mt-4 text-[18px] font-bold text-slate-900">{cliente.empresa ? `Cotización para ${cliente.empresa}` : "Tu cotización"}</p>
                  {cliente.nombre ? <p className="mb-0 text-[13px] text-slate-700">Hola {cliente.nombre},</p> : null}
                  <p className="m-0 mt-2 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">{mensaje}</p>
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <table className="w-full text-[13px]">
                      <tbody>
                        {t.items.filter((c) => c.concepto).slice(0, 12).map((c, i) => (
                          <tr key={i} className="border-b border-slate-100"><td className="py-2 text-slate-900">{c.concepto}{c.cantidad ? <span className="text-slate-400"> × {c.cantidad}</span> : null}</td><td className="py-2 text-right tabular-nums text-slate-900">{dinero(c.importe)}</td></tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="mt-2 space-y-0.5 border-t-2 pt-2" style={{ borderColor: "#2563eb" }}>
                      <div className="flex justify-between text-[12px] text-slate-500"><span>Subtotal</span><span className="tabular-nums">{dinero(t.subtotal)}</span></div>
                      {t.descuento > 0 && <div className="flex justify-between text-[12px] text-green-700"><span>Descuento</span><span className="tabular-nums">−{dinero(t.descuento)}</span></div>}
                      {conIva && <div className="flex justify-between text-[12px] text-slate-500"><span>IVA 16%</span><span className="tabular-nums">{dinero(t.iva)}</span></div>}
                      <div className="flex justify-between pt-1 text-[15px] font-bold text-slate-900"><span>Total</span><span className="tabular-nums text-[#2563eb]">{dinero(t.total)}</span></div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 text-[12px] text-slate-600">
                    <span className="rounded-full border border-slate-200 px-3 py-1">📎 Cotización.pdf</span>
                    {adjuntos.map((a) => <span key={a.key} className="rounded-full border border-slate-200 px-3 py-1">📎 {a.filename}</span>)}
                  </div>
                </div>
                <div className="bg-slate-50 px-6 py-4 text-center text-[12px] text-slate-500">{emisor?.nombre || "ADAMIA"} · {emisor?.correo || "sistema@adamia.com.mx"}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
