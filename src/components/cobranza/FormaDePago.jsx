"use client";

// «Forma de pago» de Mi suscripción: cobro domiciliado OPCIONAL (19/01/2027, maqueta aprobada «Cobranza», pestaña 4).
// Componente autónomo (sin props obligatorias): pide su estado a GET /stripe/domiciliacion y solo lo ve el dueño de la
// cuenta (con 403, o si el servidor aún no tiene la migración, no se muestra nada).
//   - Sin tarjeta: invitación clara a activar el pago automático (el día 1 se cobra solo, sin enlaces ni transferencias).
//   - Activar o «Cambiar tarjeta»: elemento de tarjeta de Stripe (Stripe.js; ADAMIA nunca ve el número), casilla de
//     autorización OBLIGATORIA y «Guardar tarjeta y activar» → SetupIntent off_session → confirmCardSetup → /confirmar.
//   - Con tarjeta: «VISA •••• 4242 · vence 08/29», «Cambiar tarjeta» y «Pasar a enlace o transferencia» (con confirmación).
// Llave publicable: NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY o, sin ella, la que manda el servidor (STRIPE_PUBLISHABLE_KEY).
import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import Cookies from "js-cookie";
import { CalendarCheck, CreditCard, Landmark, Lock, MailCheck, ShieldCheck, Undo2 } from "lucide-react";
import axios from "@/lib/axios";
import { fetcherWithToken } from "@/lib/fetcher";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";

const RUTA = "/stripe/domiciliacion";
const MARCAS = { visa: "VISA", mastercard: "Mastercard", amex: "American Express", discover: "Discover", diners: "Diners", jcb: "JCB", unionpay: "UnionPay" };
const marca = (m) => MARCAS[String(m || "").toLowerCase()] || (m ? String(m).toUpperCase() : "Tarjeta");
const vence = (t) => (t?.vence_mes && t?.vence_anio ? `${String(t.vence_mes).padStart(2, "0")}/${String(t.vence_anio).slice(-2)}` : "");
export const textoTarjeta = (t) => (t?.ultimos4 ? `${marca(t.marca)} •••• ${t.ultimos4}` : "");

const conToken = () => ({ headers: { Authorization: `Bearer ${Cookies.get("token")}` } });
const mensajeDe = (e, porOmision) => e?.response?.data?.error || e?.response?.data?.message || e?.message || porOmision;

let stripePromesa = null;
let stripeLlave = null;
async function cargarStripe(llave) {
  if (!stripePromesa || stripeLlave !== llave) {
    stripeLlave = llave;
    stripePromesa = import("@stripe/stripe-js").then(({ loadStripe }) => loadStripe(llave, { locale: "es-419" }));
  }
  return stripePromesa;
}

function TarjetaGuardada({ tarjeta }) {
  return (
    <span className="inline-flex items-center gap-2" data-tarjeta-guardada>
      <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11.5px] font-bold tracking-wide text-[#1a1f71]">{marca(tarjeta.marca)}</span>
      <span className="tabular-nums text-slate-900">•••• {tarjeta.ultimos4}</span>
      {vence(tarjeta) ? <span className="text-slate-500">· vence {vence(tarjeta)}</span> : null}
    </span>
  );
}

// Opción tipo radio de la maqueta (la seleccionada con borde azul).
function Opcion({ activa, titulo, detalle, children, onElegir, dato }) {
  return (
    <div className={`rounded-xl border px-4 py-3 ${activa ? "border-[#2563eb] ring-1 ring-[#2563eb]" : "border-slate-200"}`} data-opcion={dato} data-activa={activa ? "1" : "0"}>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="radio" name="forma-de-pago" className="mt-1 h-4 w-4 accent-[#2563eb]" checked={activa} onChange={() => onElegir?.()} />
        <span className="min-w-0">
          <span className="block font-semibold text-slate-900">{titulo}</span>
          <span className="block text-slate-600">{detalle}</span>
        </span>
      </label>
      {children ? <div className="mt-3 pl-7">{children}</div> : null}
    </div>
  );
}

// Formulario seguro de Stripe: tarjeta + autorización obligatoria.
function FormularioTarjeta({ llave, autorizacion, cambiando, onListo, onCancelar }) {
  const contenedor = useRef(null);
  const tarjeta = useRef(null);
  const stripe = useRef(null);
  const [lista, setLista] = useState(false);
  const [completa, setCompleta] = useState(false);
  const [autorizo, setAutorizo] = useState(false);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let vivo = true;
    cargarStripe(llave).then((s) => {
      if (!vivo || !s || !contenedor.current) return;
      stripe.current = s;
      const el = s.elements({ locale: "es-419" }).create("card", {
        hidePostalCode: true,
        style: { base: { fontSize: "15px", color: "#0f172a", "::placeholder": { color: "#94a3b8" } }, invalid: { color: "#dc2626" } },
      });
      el.on("change", (e) => { setCompleta(Boolean(e.complete)); setError(e.error?.message || null); });
      el.mount(contenedor.current);
      tarjeta.current = el;
      setLista(true);
    }).catch(() => vivo && setError("No se pudo cargar el formulario seguro de Stripe. Revisa tu conexión e intenta de nuevo."));
    return () => { vivo = false; tarjeta.current?.destroy?.(); tarjeta.current = null; };
  }, [llave]);

  const guardar = async (e) => {
    e.preventDefault();
    if (!autorizo) { setError("Marca la casilla de autorización para activar el cobro automático."); return; }
    if (!stripe.current || !tarjeta.current) return;
    setGuardando(true);
    setError(null);
    try {
      const { data: si } = await axios.post(`${RUTA}/setup-intent`, {}, conToken());
      const r = await stripe.current.confirmCardSetup(si.client_secret, { payment_method: { card: tarjeta.current } });
      if (r.error) throw new Error(r.error.message || "Stripe no aceptó la tarjeta.");
      const { data } = await axios.post(`${RUTA}/confirmar`, { setup_intent_id: r.setupIntent.id, autorizo: true, version: autorizacion?.version }, conToken());
      onListo?.(data);
    } catch (err) {
      setError(mensajeDe(err, "No se pudo guardar la tarjeta. Intenta de nuevo."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={guardar} className="rounded-xl border border-slate-200 p-4" data-formulario-tarjeta>
      <h3 className="text-[14px] font-bold text-slate-900">{cambiando ? "Cambiar tarjeta" : "Activar cobro automático"}</h3>
      <p className="mt-0.5 flex items-center gap-1.5 text-slate-600"><Lock className="h-3.5 w-3.5" aria-hidden="true" />La tarjeta se guarda en Stripe: ADAMIA nunca ve el número completo.</p>
      <div className="mt-3 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-3 focus-within:border-[#2563eb] focus-within:ring-1 focus-within:ring-[#2563eb]" data-elemento-tarjeta aria-label="Datos de la tarjeta">
        <div ref={contenedor} />
        {!lista && !error ? <span className="text-slate-400">Cargando formulario seguro…</span> : null}
      </div>
      <label className="mt-3 flex cursor-pointer items-start gap-2 text-slate-700">
        <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#2563eb]" checked={autorizo} onChange={(e) => { setAutorizo(e.target.checked); if (e.target.checked) setError(null); }} data-autorizo required />
        <span>{autorizacion?.texto || "Autorizo a ADAMIA a cobrar mi mensualidad el día 1 de cada mes a esta tarjeta. Puedo cancelarlo cuando quiera."}</span>
      </label>
      {error ? <p role="alert" className="mt-2 font-semibold text-red-700" data-error-tarjeta>{error}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="submit" disabled={!lista || !completa || !autorizo || guardando} data-guardar-tarjeta
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#2563eb] px-4 text-[13px] font-semibold text-white hover:bg-[#1d4ed8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2 disabled:opacity-50">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />{guardando ? "Guardando…" : cambiando ? "Guardar nueva tarjeta" : "Guardar tarjeta y activar"}
        </button>
        <BotonTexto Icono={false} onClick={onCancelar} disabled={guardando} data-cancelar-tarjeta>Cancelar</BotonTexto>
      </div>
      <p className="mt-3 text-[12.5px] text-slate-500">Si un cargo no pasa, lo reintentamos el día 3 y el día 5, te avisamos por correo y siempre tienes el enlace para pagar de otra forma.</p>
    </form>
  );
}

export default function FormaDePago({ onCambio = null }) {
  const { data, error, mutate } = useSWR(RUTA, fetcherWithToken, { shouldRetryOnError: false, revalidateOnFocus: false });
  const [formulario, setFormulario] = useState(false);
  const [confirmarEnlace, setConfirmarEnlace] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [errorAccion, setErrorAccion] = useState(null);

  // Solo el dueño (403 para los demás) y con la migración del servidor: si no, no se muestra nada.
  if (error || !data || data.migrada === false) return null;
  const llave = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || data.publishable_key || null;
  const { activo, tarjeta } = data;

  const listo = async (nuevo) => {
    await mutate(nuevo, { revalidate: false });
    setFormulario(false);
    setAviso(`Listo: tu mensualidad se cobrará sola el día 1 a ${textoTarjeta(nuevo.tarjeta)}. Te mandaremos el recibo por correo.`);
    onCambio?.();
  };
  const pasarAEnlace = async () => {
    setOcupado(true);
    setErrorAccion(null);
    try {
      const { data: nuevo } = await axios.post(`${RUTA}/desactivar`, {}, conToken());
      await mutate(nuevo, { revalidate: false });
      setConfirmarEnlace(false);
      setAviso("Listo: desde el próximo mes te llega la factura con enlace de pago o para transferencia.");
      onCambio?.();
    } catch (e) {
      setErrorAccion(mensajeDe(e, "No se pudo cambiar la forma de pago."));
    } finally {
      setOcupado(false);
    }
  };

  const formularioTarjeta = formulario && llave
    ? <FormularioTarjeta llave={llave} autorizacion={data.autorizacion} cambiando={activo} onListo={listo} onCancelar={() => setFormulario(false)} />
    : null;
  const sinLlave = formulario && !llave
    ? <p role="alert" className="font-semibold text-red-700">El pago con tarjeta no está disponible por ahora. Escríbenos y lo activamos contigo.</p>
    : null;

  return (
    <section className="border-t border-slate-100 pt-5 text-[13px] text-slate-700" data-forma-pago data-estado={activo ? "activo" : "sin_tarjeta"} aria-labelledby="titulo-forma-pago">
      <h2 id="titulo-forma-pago" className="text-[15px] font-bold text-slate-900">Forma de pago</h2>
      {aviso ? <p role="status" className="mt-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 font-semibold text-green-800" data-aviso-forma-pago>{aviso}</p> : null}

      {!activo && !formulario ? (
        // Invitación (sin tarjeta): lo principal es el botón «Activar pago automático».
        <div className="mt-3 rounded-2xl border border-[#2563eb]/30 bg-white p-5 sm:p-6" data-invitacion-domiciliar>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue-50 text-[#2563eb]"><CreditCard className="h-6 w-6" aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[18px] font-bold leading-snug text-slate-900">Activa el pago automático</p>
              <p className="mt-1 text-[14px] text-slate-700">Tu mensualidad se cobra sola el día 1, sin enlaces ni transferencias.</p>
            </div>
            <button type="button" onClick={() => { setAviso(null); setFormulario(true); }} data-activar-pago
              className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2563eb] px-5 text-[14px] font-semibold text-white hover:bg-[#1d4ed8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2 sm:w-auto">
              <CreditCard className="h-4 w-4" aria-hidden="true" />Activar pago automático
            </button>
          </div>
          <ul className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-3">
            <li className="flex items-start gap-2"><CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2563eb]" aria-hidden="true" />Se cobra el día 1 de cada mes, el mismo monto de tu factura.</li>
            <li className="flex items-start gap-2"><MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2563eb]" aria-hidden="true" />Te llega el recibo por correo. No tienes que hacer nada.</li>
            <li className="flex items-start gap-2"><Undo2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563eb]" aria-hidden="true" />Lo quitas cuando quieras y vuelves a enlace o transferencia.</li>
          </ul>
          <p className="mt-3 text-[12.5px] text-slate-500">Hoy pagas con enlace o transferencia: te llega la factura el día 1 y tienes 7 días para pagar.</p>
        </div>
      ) : null}

      {!activo && formulario ? <div className="mt-3 max-w-xl">{formularioTarjeta}{sinLlave}</div> : null}

      {activo ? (
        <div className="mt-1">
          <p className="text-slate-600">Elige cómo pagar tu mensualidad.</p>
          {tarjeta?.vencida ? <p role="alert" className="mt-2 font-semibold text-red-700" data-tarjeta-vencida>Tu tarjeta está vencida: este mes te llega la factura con enlace. Cambia la tarjeta para volver al cobro automático.</p>
            : tarjeta?.por_vencer ? <p role="status" className="mt-2 font-semibold text-amber-800" data-tarjeta-por-vencer>Tu tarjeta vence pronto. Cámbiala para que el cobro del día 1 no falle.</p> : null}
          {data.ultimo_cargo_estado === "fallo" ? <p role="alert" className="mt-2 font-semibold text-red-700" data-ultimo-cargo-fallo>El último cargo no pasó{data.ultimo_error ? ` (${data.ultimo_error})` : ""}. Cambia tu tarjeta o paga la factura con su enlace.</p> : null}
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <div className="grid content-start gap-3">
              <Opcion activa={!confirmarEnlace} dato="automatico" titulo="Cobro automático con tarjeta" detalle="Se cobra el día 1 de cada mes. Te mandamos el recibo por correo." onElegir={() => setConfirmarEnlace(false)}>
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                  {tarjeta ? <TarjetaGuardada tarjeta={tarjeta} /> : null}
                  <BotonTexto className="ml-auto !h-8" Icono={CreditCard} onClick={() => { setAviso(null); setFormulario(true); }} data-cambiar-tarjeta>Cambiar tarjeta</BotonTexto>
                </div>
              </Opcion>
              <Opcion activa={confirmarEnlace} dato="enlace" titulo="Pagar cada mes con enlace o transferencia" detalle="Te llega la factura el día 1 y tienes 7 días para pagar." onElegir={() => { setFormulario(false); setConfirmarEnlace(true); }}>
                {confirmarEnlace ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-900" data-confirmar-enlace>
                    <p className="font-semibold">¿Pasar a enlace o transferencia?</p>
                    <p>Ya no se cobrará sola tu mensualidad y quitaremos la tarjeta de Stripe.</p>
                    {errorAccion ? <p role="alert" className="mt-1 font-semibold text-red-700">{errorAccion}</p> : null}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <BotonTexto variante="primario" Icono={Landmark} onClick={pasarAEnlace} disabled={ocupado} data-pasar-enlace>{ocupado ? "Cambiando…" : "Pasar a enlace o transferencia"}</BotonTexto>
                      <BotonTexto Icono={false} onClick={() => setConfirmarEnlace(false)} disabled={ocupado}>Seguir con tarjeta</BotonTexto>
                    </div>
                  </div>
                ) : null}
              </Opcion>
            </div>
            {formulario ? <div>{formularioTarjeta}{sinLlave}</div> : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
