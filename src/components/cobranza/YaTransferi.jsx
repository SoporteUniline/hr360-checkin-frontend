"use client";

// «Ya transferí» (18/01/2027, maqueta aprobada «cobranza»): el cliente sube su comprobante de transferencia (foto o PDF,
// hasta 8 MB) y, si quiere, monto, fecha y referencia. NO marca nada pagado: queda «en revisión», Adamia AI lo lee y el
// equipo de ADAMIA lo confirma en «Por cobrar». Sirve con la sesión normal (panel, Mi suscripción) y con la llave de cobro
// de una empresa suspendida (`token`).
import { useState } from "react";
import { enqueueSnackbar } from "notistack";
import VentanaChica from "@/components/formulario/VentanaChica";
import CampoFormulario from "@/components/formulario/CampoFormulario";
import { pedir } from "@/lib/cobranza/api";
import { dinero, hoyCDMX, revisarArchivo } from "@/lib/cobranza/reglas.mjs";

export default function YaTransferi({ abierta, alCambiar, token = null, facturas = [], saldo = null, alListo = null }) {
  const [archivo, setArchivo] = useState(null);
  const [monto, setMonto] = useState(saldo ? String(saldo) : "");
  const [fecha, setFecha] = useState(hoyCDMX());
  const [referencia, setReferencia] = useState("");
  const [factura, setFactura] = useState("");
  const [error, setError] = useState(null);
  const [errorArchivo, setErrorArchivo] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const elegir = (e) => {
    const f = e.target.files?.[0] ?? null;
    setArchivo(f);
    setErrorArchivo(f ? revisarArchivo(f) : null);
  };
  const enviar = async () => {
    const malo = revisarArchivo(archivo);
    if (malo) { setErrorArchivo(malo); return; }
    setGuardando(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("archivo", archivo, archivo.name || "comprobante");
      if (monto) form.append("monto", monto);
      if (fecha) form.append("fecha", fecha);
      if (referencia) form.append("referencia", referencia);
      if (factura) form.append("factura_id", factura);
      const r = await pedir("/cobranza/cliente/comprobantes", { token, metodo: "POST", form });
      enqueueSnackbar(r.mensaje || "Recibimos tu comprobante, lo estamos confirmando.", { variant: "success" });
      setArchivo(null);
      setReferencia("");
      alCambiar(false);
      alListo?.(r);
    } catch (e) {
      setError(e.message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <VentanaChica abierta={abierta} alCambiar={alCambiar} titulo="Ya transferí: subir comprobante" textoGuardar="Enviar comprobante" guardando={guardando} alGuardar={enviar}
      descripcion="Sube la foto o el PDF que te dio tu banco. Lo revisamos y te avisamos por correo; mientras, tu factura sigue pendiente.">
      <CampoFormulario id="comprobante-archivo" etiqueta="Comprobante (foto o PDF, hasta 8 MB)" obligatorio error={errorArchivo}>
        {(p) => <input {...p} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={elegir} data-comprobante-archivo />}
      </CampoFormulario>
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario id="comprobante-monto" etiqueta="Monto que transferiste" ayuda="Opcional">
          {(p) => <input {...p} inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="0.00" />}
        </CampoFormulario>
        <CampoFormulario id="comprobante-fecha" etiqueta="Fecha de la transferencia" ayuda="Opcional">
          {(p) => <input {...p} type="date" value={fecha} max={hoyCDMX()} onChange={(e) => setFecha(e.target.value)} />}
        </CampoFormulario>
      </div>
      <CampoFormulario id="comprobante-referencia" etiqueta="Referencia o clave de rastreo" ayuda="Opcional">
        {(p) => <input {...p} value={referencia} maxLength={80} onChange={(e) => setReferencia(e.target.value)} />}
      </CampoFormulario>
      {facturas.length > 1 ? (
        <CampoFormulario id="comprobante-factura" etiqueta="¿Qué pagaste?" ayuda="Opcional">
          {(p) => (
            <select {...p} value={factura} onChange={(e) => setFactura(e.target.value)}>
              <option value="">Todo lo pendiente</option>
              {facturas.map((f) => <option key={f.id} value={f.id}>{`${f.periodo} · ${dinero(f.total)}`}</option>)}
            </select>
          )}
        </CampoFormulario>
      ) : null}
      {error ? <p role="alert" className="m-0 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800">{error}</p> : null}
    </VentanaChica>
  );
}
