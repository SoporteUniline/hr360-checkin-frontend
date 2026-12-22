"use client";

// (12/12/2026) Editor de cotizaciones de ADAMIA. Armas cliente + conceptos, eliges estilo de correo, adjuntas archivos y
// envías por Gmail (sistema@adamia.com.mx) con el PDF corporativo. El total lo recalcula el backend; aquí es solo preview.
// (15/12/2026, «Propuesta ADAMIA», docs/propuesta-adamia.md) Arriba, el selector «Cotización libre | Propuesta ADAMIA».
// Todos los correos de Cotizaciones usan la plantilla única de ADAMIA: ya no hay selector de estilo (el estilo que traía
// una cotización guardada se conserva solo como histórico) y la vista previa es la del SERVIDOR («Así le llega»).
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { ArrowLeft, Paperclip, Plus, Send, FileText, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { pedir, lector } from "@/lib/ventas/api";
import { calcularTotales, dinero } from "@/lib/cotizaciones/totales.mjs";
import { cuerpoCotizacion } from "@/lib/cotizaciones/cuerpo.mjs";
import { generarPdfCotizacion } from "@/lib/cotizaciones/pdf.mjs";
import VistaPrevia from "../../../dashboard/correos-reuniones/VistaPrevia";
import SelectorTipo from "../SelectorTipo";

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
  // Solo histórico (cotizaciones_emitidas.estilo_correo): el correo siempre sale con la plantilla única.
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
  // Borrador que se está editando: «Guardar» lo actualiza y «Enviar» lo convierte en enviada (INC-COTIZACION-002).
  // Una cotización ya enviada no se modifica: al reusarla se crea otra.
  const [idBorrador, setIdBorrador] = useState(null);
  useEffect(() => {
    const c = previa?.cotizacion;
    if (!c || cargada) return;
    setCargada(true);
    setIdBorrador(c.estado === "borrador" ? Number(c.id) : null);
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

  // Un solo cuerpo para borrador, «Así le llega» y envío (INC-016: el borrador perdía «Con IVA» y el descuento general).
  const moneda = emisor?.banco?.moneda || "MXN";
  const cuerpoPrevia = useMemo(() => cuerpoCotizacion({
    id: idBorrador, cliente, items: t.items, estilo, asunto, mensaje, boton, vence, moneda, asesor: dataUser?.nombre, adjuntos, conIva, descuentoGeneral: descGeneral,
  }), [cliente, t.items, estilo, asunto, mensaje, boton, vence, moneda, dataUser?.nombre, adjuntos, conIva, descGeneral, idBorrador]);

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
    return { cuerpo: cuerpoPrevia, pdfDataUri };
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
      // INC-COTIZACION-003: el correo salió pero no se pudo marcar «enviada»: queda como borrador con su folio y se avisa.
      if (r.registrado === false) {
        setIdBorrador(Number(r.id) || null);
        enqueueSnackbar(r.aviso || `La cotización se envió a ${r.correo}, pero no quedó marcada como enviada.`, { variant: "warning", autoHideDuration: 12000 });
        return;
      }
      setIdBorrador(null);
      enqueueSnackbar(r.folio ? `Cotización enviada a ${r.correo} (folio ${r.folio}).` : `Cotización enviada a ${r.correo}.`, { variant: "success" });
    } catch (e) {
      // Si no salió el correo pero el servidor ya guardó el borrador, reintentar usa ese mismo (no duplica).
      if (Number(e?.datos?.id) > 0) setIdBorrador(Number(e.datos.id));
      enqueueSnackbar(e.message || "No se pudo enviar.", { variant: "error" });
    }
    finally { setEnviando(false); }
  };

  const guardarBorrador = async () => {
    try {
      const r = await pedir("/checador/cotizaciones", { metodo: "POST", cuerpo: cuerpoPrevia });
      if (r.id) setIdBorrador(Number(r.id));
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
        <SelectorTipo valor="libre" />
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

        {/* ── Así le llega (el servidor arma el correo con la plantilla única) ── */}
        <div className="min-w-0 lg:sticky lg:top-4 lg:self-start">
          <VistaPrevia cuerpo={cuerpoPrevia} remitente={emisor?.correo ? `${emisor?.nombre || "ADAMIA"} <${emisor.correo}>` : null}
            ruta="/checador/cotizaciones/vista-previa" vacio="Escribe el correo del cliente" />
        </div>
      </div>
    </div>
  );
}
