"use client";

// Ventanas de «Por cobrar» (18/01/2027). Todas registran el pago con los endpoints de SIEMPRE:
//   Revisar comprobante → «Está en el banco ✓»: POST /stripe/facturas/:id/pago-externo por cada factura elegida y luego
//                         POST /cobranza/admin/comprobantes/:id/confirmar. «Rechazar»: motivo que se avisa al cliente.
//   Registrar transferencia → POST /stripe/facturas/:id/pago-externo.
//   Pago parcial → POST /stripe/pago-parcial (anula la factura de Stripe y crea otra por el resto, como siempre).
//   Pausar recordatorios → PUT /cobranza/admin/empresas/:id/pausa.
import { useEffect, useState } from "react";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { ExternalLink } from "lucide-react";
import VentanaChica from "@/components/formulario/VentanaChica";
import CampoFormulario from "@/components/formulario/CampoFormulario";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { etiqueta } from "@/components/tabla/estandar/estilos";
import { lector, pedir } from "@/lib/cobranza/api";
import { dinero, fechaCorta, hoyCDMX } from "@/lib/cobranza/reglas.mjs";

const DICTAMEN = {
  coincide: { texto: "Coincide", tono: "exito" },
  revisar: { texto: "Revisar", tono: "aviso" },
  no_coincide: { texto: "No coincide", tono: "error" },
  sin_validar: { texto: "Sin validar por IA", tono: "neutro" },
};
const ESTADO = { en_revision: "En revisión", confirmado: "Confirmado", rechazado: "Rechazado" };
const pagoExterno = (facturaId, { referencia, fecha }) => pedir(`/stripe/facturas/${facturaId}/pago-externo`, {
  metodo: "POST", cuerpo: { metodo_pago: "Transferencia", referencia_pago: referencia || "", fecha_pago: fecha || null, notas: "Registrado desde Por cobrar" },
});

function Fila({ etiqueta: e, children }) {
  return (
    <div className="flex justify-between gap-3 border-t border-slate-100 py-1.5 text-[13px]">
      <span className="text-slate-500">{e}</span>
      <span className="min-w-0 text-right font-semibold text-slate-900">{children}</span>
    </div>
  );
}

export function RevisarComprobante({ id, alCerrar, alCambiar }) {
  const { data, error, mutate } = useSWR(`/cobranza/admin/comprobantes/${id}`, lector);
  const [elegidas, setElegidas] = useState([]);
  // INC-COBRANZA-001: facturas cuyo pago ya se registró en esta ventana. Si «confirmar» falla después, al reintentar no
  // se vuelven a pagar y siguen elegidas aunque ya no aparezcan como pendientes.
  const [pagadas, setPagadas] = useState([]);
  const [referencia, setReferencia] = useState("");
  const [fecha, setFecha] = useState(hoyCDMX());
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [falla, setFalla] = useState(null);
  const c = data?.comprobante;
  const d = c?.ia_datos ?? {};

  useEffect(() => {
    if (!data) return;
    const facturas = data.facturas ?? [];
    if (pagadas.length) { setElegidas((v) => [...new Set([...pagadas, ...v.filter((x) => facturas.some((f) => f.id === x))])]); return; }
    const monto = Number(d.monto ?? c.monto_declarado ?? 0);
    const saldo = facturas.reduce((t, f) => t + Number(f.total || 0), 0);
    const exacta = facturas.find((f) => Math.abs(Number(f.total) - monto) <= 1);
    setElegidas(c.factura_id ? [c.factura_id] : exacta && Math.abs(saldo - monto) > 1 ? [exacta.id] : facturas.map((f) => f.id));
    setReferencia(d.clave_rastreo || c.referencia_declarada || "");
    setFecha(d.fecha || c.fecha_declarada?.slice?.(0, 10) || hoyCDMX());
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const confirmar = async () => {
    if (!elegidas.length) { setFalla("Elige qué facturas cubre la transferencia."); return; }
    setOcupado(true);
    setFalla(null);
    try {
      const yaPagadas = new Set([...pagadas, ...(data?.facturas_pagadas ?? []).map((f) => f.id)]);
      for (const fid of elegidas) {
        if (yaPagadas.has(fid)) continue;
        await pagoExterno(fid, { referencia, fecha });
        setPagadas((v) => [...v, fid]);
      }
      await pedir(`/cobranza/admin/comprobantes/${id}/confirmar`, { metodo: "POST", cuerpo: { facturas: elegidas } });
      enqueueSnackbar("Pago registrado. Le llega el «pago recibido» al cliente.", { variant: "success" });
      alCambiar?.();
      alCerrar();
    } catch (e) {
      setFalla(e.message);
      mutate();
    } finally {
      setOcupado(false);
    }
  };
  const rechazar = async () => {
    setOcupado(true);
    setFalla(null);
    try {
      await pedir(`/cobranza/admin/comprobantes/${id}/rechazar`, { metodo: "POST", cuerpo: { motivo } });
      enqueueSnackbar("Comprobante rechazado. Se le avisó al cliente por correo.", { variant: "success" });
      alCambiar?.();
      alCerrar();
    } catch (e) {
      setFalla(e.message);
    } finally {
      setOcupado(false);
    }
  };

  const dictamen = DICTAMEN[c?.ia_estado] ?? DICTAMEN.sin_validar;
  const esImagen = /^image\//.test(c?.archivo_tipo ?? "");
  const pendiente = c?.estado === "en_revision";
  return (
    <Dialog open onOpenChange={(v) => { if (!v) alCerrar(); }}>
      <DialogContent className="sm:max-w-[720px]" data-ventana-comprobante>
        <DialogTitle>Comprobante de transferencia{data?.empresa?.nombre ? ` · ${data.empresa.nombre}` : ""}</DialogTitle>
        <DialogDescription>El comprobante no marca nada pagado. Confírmalo cuando lo veas en el banco.</DialogDescription>
        {error ? <p role="alert" className="m-0 text-[13px] text-red-700">{error.message}</p> : !c ? <p className="m-0 text-[13px] text-slate-500">Cargando…</p> : (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="min-w-0">
              {c.url_archivo ? (
                <>
                  {esImagen ? <img src={c.url_archivo} alt="Comprobante" className="max-h-[360px] w-full rounded-xl border border-slate-200 object-contain" /> : null}
                  <a href={c.url_archivo} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563eb] hover:underline" data-abrir-comprobante>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />Abrir comprobante{esImagen ? "" : " (PDF)"}
                  </a>
                </>
              ) : <p className="m-0 text-[13px] text-slate-500">No se pudo abrir el archivo.</p>}
              <Fila etiqueta="Subido">{fechaCorta(String(c.creado_en).slice(0, 10))}</Fila>
              <Fila etiqueta="Monto que escribió">{c.monto_declarado != null ? dinero(c.monto_declarado) : "—"}</Fila>
              <Fila etiqueta="Referencia que escribió">{c.referencia_declarada || "—"}</Fila>
              <Fila etiqueta="Estado">{ESTADO[c.estado] ?? c.estado}</Fila>
              {c.motivo_rechazo ? <Fila etiqueta="Motivo del rechazo">{c.motivo_rechazo}</Fila> : null}
            </div>
            <div className="min-w-0">
              <p className="m-0 flex items-center gap-2 text-[13px] font-semibold text-slate-900">Dictamen de Adamia AI <span className={etiqueta(dictamen.tono)} data-dictamen={c.ia_estado}>{dictamen.texto}</span></p>
              {c.ia_motivos?.length ? (
                <ul className="mb-2 mt-1 list-disc pl-5 text-[13px] text-slate-700">{c.ia_motivos.map((m) => <li key={m}>{m}</li>)}</ul>
              ) : <p className="mb-2 mt-1 text-[13px] text-slate-500">{c.ia_estado === "sin_validar" ? "Revísalo a mano: no hay IA configurada o no respondió." : "Sin observaciones."}</p>}
              <Fila etiqueta="Monto">{d.monto != null ? dinero(d.monto) : "—"}</Fila>
              <Fila etiqueta="Fecha y hora">{[d.fecha ? fechaCorta(d.fecha) : null, d.hora].filter(Boolean).join(" ") || "—"}</Fila>
              <Fila etiqueta="Banco emisor">{d.banco_emisor || "—"}</Fila>
              <Fila etiqueta="CLABE / cuenta destino">{d.clabe_destino || "—"}</Fila>
              <Fila etiqueta="Beneficiario">{d.beneficiario || "—"}</Fila>
              <Fila etiqueta="Clave de rastreo">{d.clave_rastreo || "—"}</Fila>
              <Fila etiqueta="Referencia">{d.referencia || "—"}</Fila>
              {d.clave_rastreo ? <a href={c.cep_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563eb] hover:underline" data-cep><ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />Consultar el CEP en Banxico</a> : null}
            </div>
            {pendiente ? (
              <div className="md:col-span-2">
                <p className="m-0 text-[13px] font-semibold text-slate-900">¿Qué facturas cubre?</p>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  {(data.facturas ?? []).map((f) => (
                    <label key={f.id} className="inline-flex items-center gap-2 text-[13px]">
                      <input type="checkbox" className="h-4 w-4 accent-brand" checked={elegidas.includes(f.id)}
                        onChange={(e) => setElegidas((v) => (e.target.checked ? [...v, f.id] : v.filter((x) => x !== f.id)))} />
                      {`${f.periodo} · ${dinero(f.total)}`}
                    </label>
                  ))}
                  {(data.facturas_pagadas ?? []).map((f) => (
                    <label key={`p${f.id}`} className="inline-flex items-center gap-2 text-[13px]" data-factura-pagada={f.id}>
                      <input type="checkbox" className="h-4 w-4 accent-brand" checked={elegidas.includes(f.id)}
                        onChange={(e) => setElegidas((v) => (e.target.checked ? [...v, f.id] : v.filter((x) => x !== f.id)))} />
                      {`${f.periodo} · ${dinero(f.total)} · ya registrada`}
                    </label>
                  ))}
                  {!(data.facturas ?? []).length && !(data.facturas_pagadas ?? []).length ? <span className="text-[13px] text-slate-500">La empresa ya no tiene facturas pendientes.</span> : null}
                </div>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <CampoFormulario id="conf-referencia" etiqueta="Referencia del pago" variante="linea">
                    {(p) => <input {...p} value={referencia} maxLength={80} onChange={(e) => setReferencia(e.target.value)} />}
                  </CampoFormulario>
                  <CampoFormulario id="conf-fecha" etiqueta="Fecha del pago" variante="linea">
                    {(p) => <input {...p} type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />}
                  </CampoFormulario>
                </div>
                {rechazando ? (
                  <div className="mt-3">
                    <CampoFormulario id="conf-motivo" etiqueta="Motivo del rechazo (se le manda al cliente)" variante="linea">
                      {(p) => <textarea {...p} rows={2} value={motivo} maxLength={300} onChange={(e) => setMotivo(e.target.value)} />}
                    </CampoFormulario>
                  </div>
                ) : null}
                {falla ? <p role="alert" className="mb-0 mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800">{falla}</p> : null}
                <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  {rechazando ? (
                    <>
                      <Button type="button" variant="outline" onClick={() => setRechazando(false)}>Volver</Button>
                      <Button type="button" variant="destructive" loading={ocupado} disabled={motivo.trim().length < 5} onClick={rechazar} data-accion="rechazar-confirmar">Rechazar y avisar</Button>
                    </>
                  ) : (
                    <>
                      <Button type="button" variant="outline" onClick={() => setRechazando(true)} data-accion="rechazar">Rechazar…</Button>
                      <Button type="button" loading={ocupado} disabled={!elegidas.length} onClick={confirmar} data-accion="confirmar">Está en el banco ✓ Confirmar pago</Button>
                    </>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ElegirFactura({ id, facturas, valor, alCambiar }) {
  return (
    <CampoFormulario id={id} etiqueta="Factura" obligatorio>
      {(p) => (
        <select {...p} value={valor} onChange={(e) => alCambiar(e.target.value)}>
          {facturas.map((f) => <option key={f.id} value={f.id}>{`${f.periodo} · ${dinero(f.total)}`}</option>)}
        </select>
      )}
    </CampoFormulario>
  );
}

export function RegistrarTransferencia({ fila, alCerrar, alCambiar }) {
  const [factura, setFactura] = useState(String(fila.facturas[0]?.id ?? ""));
  const [referencia, setReferencia] = useState("");
  const [fecha, setFecha] = useState(hoyCDMX());
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const guardar = async () => {
    setGuardando(true);
    setError(null);
    try {
      await pagoExterno(factura, { referencia, fecha });
      enqueueSnackbar("Transferencia registrada.", { variant: "success" });
      alCambiar?.();
      alCerrar();
    } catch (e) { setError(e.message); } finally { setGuardando(false); }
  };
  return (
    <VentanaChica abierta alCambiar={(v) => { if (!v) alCerrar(); }} titulo={`Registrar transferencia · ${fila.empresa}`} textoGuardar="Registrar pago" guardando={guardando} alGuardar={guardar}
      descripcion="Marca la factura como pagada por fuera de Stripe (pago externo). Si la empresa estaba suspendida y ya no debe nada, se reactiva.">
      <ElegirFactura id="tr-factura" facturas={fila.facturas} valor={factura} alCambiar={setFactura} />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario id="tr-referencia" etiqueta="Referencia">{(p) => <input {...p} value={referencia} maxLength={80} onChange={(e) => setReferencia(e.target.value)} />}</CampoFormulario>
        <CampoFormulario id="tr-fecha" etiqueta="Fecha del pago">{(p) => <input {...p} type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />}</CampoFormulario>
      </div>
      {error ? <p role="alert" className="m-0 text-[13px] text-red-700">{error}</p> : null}
    </VentanaChica>
  );
}

export function PagoParcial({ fila, alCerrar, alCambiar }) {
  const conStripe = fila.facturas.filter((f) => f.stripe_invoice_id);
  const [factura, setFactura] = useState(String(conStripe[0]?.id ?? ""));
  const [monto, setMonto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const f = conStripe.find((x) => String(x.id) === String(factura));
  const guardar = async () => {
    setGuardando(true);
    setError(null);
    try {
      const r = await pedir("/stripe/pago-parcial", { metodo: "POST", cuerpo: { stripe_invoice_id: f.stripe_invoice_id, monto_pagado: Number(String(monto).replace(/[$,\s]/g, "")), contratacion_id: f.contratacion_id } });
      enqueueSnackbar(r.message || "Pago parcial registrado.", { variant: "success" });
      alCambiar?.();
      alCerrar();
    } catch (e) { setError(e.message); } finally { setGuardando(false); }
  };
  return (
    <VentanaChica abierta alCambiar={(v) => { if (!v) alCerrar(); }} titulo={`Pago parcial · ${fila.empresa}`} textoGuardar="Registrar pago parcial" guardando={guardando} deshabilitado={!f || !Number(monto)} alGuardar={guardar}
      descripcion="Registra lo que pagó; Stripe anula la factura y crea otra por el resto (como siempre).">
      <ElegirFactura id="pp-factura" facturas={conStripe} valor={factura} alCambiar={setFactura} />
      <CampoFormulario id="pp-monto" etiqueta="Monto pagado" obligatorio ayuda={f ? `Debe ser menor a ${dinero(f.total)}` : null}>
        {(p) => <input {...p} inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="0.00" />}
      </CampoFormulario>
      {error ? <p role="alert" className="m-0 text-[13px] text-red-700">{error}</p> : null}
    </VentanaChica>
  );
}

export function Pausar({ fila, alCerrar, alCambiar }) {
  const [hasta, setHasta] = useState("");
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const guardar = async () => {
    setGuardando(true);
    setError(null);
    try {
      await pedir(`/cobranza/admin/empresas/${fila.empresa_id}/pausa`, { metodo: "PUT", cuerpo: { pausar: true, hasta: hasta || null, motivo } });
      enqueueSnackbar("Recordatorios en pausa.", { variant: "success" });
      alCambiar?.();
      alCerrar();
    } catch (e) { setError(e.message); } finally { setGuardando(false); }
  };
  return (
    <VentanaChica abierta alCambiar={(v) => { if (!v) alCerrar(); }} titulo={`Pausar recordatorios · ${fila.empresa}`} textoGuardar="Pausar" guardando={guardando} alGuardar={guardar}
      descripcion="No le llegan recordatorios automáticos por correo ni WhatsApp. Tus avisos y el resumen diario siguen.">
      <CampoFormulario id="pausa-hasta" etiqueta="Hasta" ayuda="Vacío: hasta que la quites">
        {(p) => <input {...p} type="date" value={hasta} min={hoyCDMX()} onChange={(e) => setHasta(e.target.value)} />}
      </CampoFormulario>
      <CampoFormulario id="pausa-motivo" etiqueta="Motivo" ayuda="Opcional, solo lo ves tú">
        {(p) => <input {...p} value={motivo} maxLength={200} onChange={(e) => setMotivo(e.target.value)} placeholder="Acordó pagar el día 15" />}
      </CampoFormulario>
      {error ? <p role="alert" className="m-0 text-[13px] text-red-700">{error}</p> : null}
    </VentanaChica>
  );
}
