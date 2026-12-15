"use client";

// Franja de cobro arriba de todas las pantallas del panel (18/01/2027, maqueta aprobada «cobranza», pestaña 1).
// Solo la ve el DUEÑO de la cuenta (facturación es solo del dueño; ni usuarios con acceso ni empleados).
//   ámbar: saldo por vencer · roja: factura vencida, con la fecha estimada de suspensión (regla real de 2 meses)
//   azul: «Recibimos tu comprobante, lo estamos confirmando»
// Botones: «Pagar» (el enlace de Stripe si hay UNA factura; con varias, Mi suscripción), «Ver detalle» y «Ya transferí».
// En la app nativa «Mi suscripción» está oculta: ahí la franja solo muestra el texto (sin Pagar ni enlaces).
// Se puede cerrar por hoy (localStorage, con try/catch); vuelve al día siguiente mientras haya saldo.
// Datos: GET /cobranza/cliente/estado (ligero, caché de 30 s en el servidor).
import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { AlertTriangle, CheckCircle2, ReceiptText, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { isNativeClient } from "@/lib/native-app";
import { lector } from "@/lib/cobranza/api";
import { cerradaHoy, cerrarPorHoy, dineroCorto, franja, veFranja } from "@/lib/cobranza/reglas.mjs";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import YaTransferi from "./YaTransferi";

const TONOS = {
  ambar: { caja: "border-amber-200 bg-amber-50", icono: "text-amber-600", Icono: ReceiptText },
  roja: { caja: "border-red-200 bg-red-50", icono: "text-red-600", Icono: AlertTriangle },
  info: { caja: "border-sky-200 bg-sky-50", icono: "text-sky-700", Icono: CheckCircle2 },
};
const SUSCRIPCION = "/panel/mi-suscripcion";

export default function FranjaCobro() {
  const { dataUser } = useAuth();
  const [nativa, setNativa] = useState(false);
  const [cerrada, setCerrada] = useState(true);
  const [transferi, setTransferi] = useState(false);
  const mostrar = veFranja(dataUser);
  const { data, mutate } = useSWR(mostrar ? "/cobranza/cliente/estado" : null, lector, { refreshInterval: 5 * 60 * 1000, shouldRetryOnError: false, revalidateOnFocus: false });

  useEffect(() => {
    setNativa(isNativeClient());
    setCerrada(cerradaHoy(window.localStorage));
  }, []);

  const f = franja(data);
  if (!mostrar || !f || cerrada) return null;
  const t = TONOS[f.tono];
  const pagarHref = f.enlacePago || SUSCRIPCION;
  const externo = f.enlacePago ? { target: "_blank", rel: "noreferrer" } : {};
  return (
    <div data-franja-cobro={f.tono} role="status" className={`mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-2.5 text-[13px] text-slate-900 ${t.caja}`}>
      <t.Icono className={`h-5 w-5 shrink-0 ${t.icono}`} aria-hidden="true" />
      <div className="min-w-[200px] flex-1">
        <p className="m-0 font-semibold">{f.titulo}</p>
        {f.detalle ? <p className="m-0 text-slate-700">{f.detalle}</p> : null}
        {f.comprobante && f.tono !== "info" ? <p className="m-0 text-slate-700" data-franja-comprobante>Recibimos tu comprobante, lo estamos confirmando.</p> : null}
        {!nativa && f.tono !== "info" ? (
          <p className="m-0 text-slate-700">
            ¿Prefieres que se cobre solo? <Link href={`${SUSCRIPCION}#forma-de-pago`} className="font-semibold text-[#2563eb] hover:underline">Activa el pago automático</Link>
          </p>
        ) : null}
      </div>
      {!nativa ? (
        <div className="flex flex-wrap items-center gap-2">
          <BotonTexto variante="secundario" Icono={false} href={SUSCRIPCION}>Ver detalle</BotonTexto>
          {f.tono !== "info" && !f.comprobante ? <BotonTexto variante="secundario" Icono={false} onClick={() => setTransferi(true)} data-ya-transferi>Ya transferí</BotonTexto> : null}
          {f.montoPagar > 0 ? (
            f.enlacePago
              ? <a href={pagarHref} {...externo} data-franja-pagar className={`inline-flex h-9 items-center rounded-xl px-3.5 text-[13px] font-semibold text-white ${f.tono === "roja" ? "bg-red-600 hover:bg-red-700" : "bg-[#2563eb] hover:bg-[#1d4ed8]"}`}>{`Pagar ${dineroCorto(f.montoPagar)}`}</a>
              : <Link href={pagarHref} data-franja-pagar className={`inline-flex h-9 items-center rounded-xl px-3.5 text-[13px] font-semibold text-white ${f.tono === "roja" ? "bg-red-600 hover:bg-red-700" : "bg-[#2563eb] hover:bg-[#1d4ed8]"}`}>{`Pagar ${dineroCorto(f.montoPagar)}`}</Link>
          ) : null}
        </div>
      ) : null}
      <button type="button" aria-label="Cerrar por hoy" title="Cerrar por hoy" data-franja-cerrar
        onClick={() => { cerrarPorHoy(window.localStorage); setCerrada(true); }}
        className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-white/70 hover:text-slate-800">
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
      {transferi ? <YaTransferi abierta={transferi} alCambiar={setTransferi} saldo={f.montoPagar} alListo={() => mutate()} /> : null}
    </div>
  );
}
