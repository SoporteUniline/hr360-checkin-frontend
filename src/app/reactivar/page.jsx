"use client";

// «Reactiva ADAMIA» (18/01/2027, maqueta aprobada «cobranza», pestaña 2). Única pantalla que ve el dueño de una empresa
// suspendida: al iniciar sesión el servidor le da una llave de cobro (sessionStorage) que solo abre /api/cobranza/cliente/*.
// Muestra lo adeudado, el pago con Stripe (una factura por botón, la más antigua primero), la transferencia a la cuenta
// activa de «Cuentas bancarias», «Ya transferí» y WhatsApp. Al pagar, el webhook de Stripe reactiva la empresa: aquí se
// consulta cada 5 s tras abrir el pago (y al volver a esta pestaña) y, ya activa, se entra al panel con la sesión normal.
// Los empleados de la empresa suspendida siguen sin entrar (no reciben llave).
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Cookies from "js-cookie";
import { Building2, CreditCard, Loader2, MessageCircle, RefreshCw } from "lucide-react";
import YaTransferi from "@/components/cobranza/YaTransferi";
import { borrarLlaveCobro, leerLlaveCobro, pedir } from "@/lib/cobranza/api";
import { ESTADO_COMPROBANTE, dinero, fechaCorta } from "@/lib/cobranza/reglas.mjs";
import { etiqueta } from "@/components/tabla/estandar/estilos";

const CADA_MS = 5000;
const MAX_MS = 15 * 60 * 1000;
const BOTON = "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] [&_svg]:h-4 [&_svg]:w-4";

export default function Reactivar() {
  const [llave, setLlave] = useState(undefined);
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [esperando, setEsperando] = useState(false);
  const [activa, setActiva] = useState(false);
  const [transferi, setTransferi] = useState(false);
  const desde = useRef(0);

  const cargar = useCallback(async (token) => {
    try {
      setDatos(await pedir("/cobranza/cliente/detalle", { token }));
      setError(null);
    } catch (e) {
      setError(e.estado === 401 || e.estado === 403 ? "sesion" : e.message);
    }
  }, []);

  useEffect(() => {
    const t = leerLlaveCobro();
    setLlave(t);
    if (t) cargar(t);
  }, [cargar]);

  // ¿Ya se reactivó? → sesión normal y al panel.
  const revisar = useCallback(async () => {
    if (!llave || activa) return;
    try {
      const e = await pedir("/cobranza/cliente/estado", { token: llave });
      if (e.nivel === "suspendida") return;
      setActiva(true);
      const s = await pedir("/cobranza/cliente/reanudar", { token: llave, metodo: "POST" });
      Cookies.set("token", s.token, { expires: 365 });
      borrarLlaveCobro();
      window.location.assign("/panel");
    } catch (e) {
      if (e.estado === 401) setError("sesion");
      if (e.estado === 409) setActiva(false);
    }
  }, [llave, activa]);

  useEffect(() => {
    if (!esperando) return undefined;
    const id = window.setInterval(() => {
      if (Date.now() - desde.current > MAX_MS) { setEsperando(false); return; }
      if (document.visibilityState === "visible") revisar();
    }, CADA_MS);
    const alVolver = () => { if (document.visibilityState === "visible") revisar(); };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("focus", alVolver);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", alVolver); window.removeEventListener("focus", alVolver); };
  }, [esperando, revisar]);

  const pagar = () => { desde.current = Date.now(); setEsperando(true); };

  if (llave === undefined) return <Marco><p className="m-0 text-[14px] text-slate-600">Cargando…</p></Marco>;
  if (!llave || error === "sesion") {
    return (
      <Marco>
        <h1 className="m-0 text-[22px] font-bold text-slate-900">Vuelve a iniciar sesión</h1>
        <p className="mt-2 text-[14px] text-slate-700">Para pagar y reactivar tu cuenta, entra con tu correo y contraseña.</p>
        <Link href="/login" className={`${BOTON} mt-3 bg-[#2563eb] text-white hover:bg-[#1d4ed8]`}>Iniciar sesión</Link>
      </Marco>
    );
  }
  if (!datos) {
    return <Marco>{error ? <p role="alert" className="m-0 text-[14px] text-red-700">{error}</p> : <p className="m-0 text-[14px] text-slate-600">Cargando…</p>}</Marco>;
  }

  const facturas = datos.facturas ?? [];
  const masVieja = facturas.find((f) => f.hosted_invoice_url) ?? null;
  const cuenta = datos.cuenta;
  const wa = `https://wa.me/${datos.whatsapp}?text=${encodeURIComponent(`Hola, quiero reactivar la cuenta de ADAMIA de ${datos.empresa?.nombre ?? "mi empresa"}.`)}`;
  return (
    <Marco>
      <span className={etiqueta("error")} data-cuenta-suspendida>Cuenta suspendida</span>
      <h1 className="mb-1 mt-2 text-[24px] font-bold leading-tight tracking-tight text-slate-900 sm:text-[26px]">Reactiva ADAMIA de {datos.empresa?.nombre}</h1>
      <p className="m-0 text-[14px] text-slate-700">Tus datos están completos y seguros. Paga el saldo y todo vuelve a funcionar al instante, incluidos tus relojes.</p>

      <p className="mb-0 mt-4 text-[13px] text-slate-500">Total por pagar</p>
      <p className="m-0 text-[34px] font-bold tabular-nums text-slate-900" data-total-reactivar>{dinero(datos.saldo)}</p>
      <ul className="m-0 mt-2 list-none p-0" aria-label="Facturas por pagar">
        {facturas.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-2.5 text-[14px]" data-factura-reactivar={f.id}>
            <span className="text-slate-800">{f.periodo}<span className="text-slate-500">{f.fecha_vencimiento ? ` · venció ${fechaCorta(f.fecha_vencimiento)}` : ""}</span></span>
            <span className="flex items-center gap-2">
              <b className="tabular-nums text-slate-900">{dinero(f.total)}</b>
              {f.hosted_invoice_url && facturas.length > 1
                ? <a href={f.hosted_invoice_url} target="_blank" rel="noreferrer" onClick={pagar} className="text-[13px] font-semibold text-[#2563eb] hover:underline">Pagar</a>
                : null}
            </span>
          </li>
        ))}
      </ul>
      {facturas.length > 1 ? <p className="m-0 text-[13px] text-slate-600">Paga primero la más antigua. La cuenta se reactiva cuando quedan pagadas todas.</p> : null}

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {masVieja ? (
          <a href={masVieja.hosted_invoice_url} target="_blank" rel="noreferrer" onClick={pagar} data-pagar-stripe className={`${BOTON} bg-[#2563eb] text-white hover:bg-[#1d4ed8]`}>
            <CreditCard aria-hidden="true" />Pagar con tarjeta, SPEI u OXXO
          </a>
        ) : null}
        <button type="button" onClick={() => setTransferi(true)} data-ya-transferi className={`${BOTON} border border-slate-200 bg-white text-slate-800 hover:bg-slate-50`}>
          <Building2 aria-hidden="true" />Ya transferí: subir comprobante
        </button>
      </div>

      {esperando ? (
        <p role="status" className="mb-0 mt-3 flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-[13px] text-sky-900" data-esperando-pago>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {activa ? "¡Listo! Tu cuenta está activa. Entrando al panel…" : "Esperando la confirmación del pago. En cuanto llegue, entras al panel solo."}
        </p>
      ) : (
        <button type="button" onClick={() => { pagar(); revisar(); }} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563eb] hover:underline">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />Ya pagué: revisar
        </button>
      )}

      {datos.comprobantes?.length ? (
        <div className="mt-4">
          <p className="m-0 text-[13px] font-semibold text-slate-900">Comprobantes enviados</p>
          <ul className="m-0 list-none p-0">
            {datos.comprobantes.slice(0, 5).map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 border-t border-slate-100 py-2 text-[13px]" data-comprobante-cliente={c.estado}>
                <span className="text-slate-700">{fechaCorta(String(c.creado_en).slice(0, 10))}{c.monto != null ? ` · ${dinero(c.monto)}` : ""}</span>
                <span className={etiqueta(ESTADO_COMPROBANTE[c.estado]?.tono)}>{ESTADO_COMPROBANTE[c.estado]?.texto ?? c.estado}</span>
              </li>
            ))}
          </ul>
          {datos.comprobantes.some((c) => c.estado === "en_revision" || c.estado === "validado_ia") ? <p className="m-0 text-[13px] text-slate-700">Recibimos tu comprobante, lo estamos confirmando.</p> : null}
        </div>
      ) : null}

      <p className="mb-0 mt-4 text-[13px] text-slate-600" data-cuenta-transferencia>
        {cuenta ? <>Transferencia: {[cuenta.banco, cuenta.clabe ? `CLABE ${cuenta.clabe}` : null, cuenta.cuenta ? `cuenta ${cuenta.cuenta}` : null, cuenta.titular ? `a nombre de ${cuenta.titular}` : null].filter(Boolean).join(" · ")}. </> : null}
        ¿Dudas?{" "}
        <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-green-700 hover:underline" data-whatsapp-adamia>
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />WhatsApp ADAMIA
        </a>
      </p>
      {transferi ? <YaTransferi abierta={transferi} alCambiar={setTransferi} token={llave} facturas={facturas} saldo={datos.saldo} alListo={() => cargar(llave)} /> : null}
    </Marco>
  );
}

function Marco({ children }) {
  return (
    <main className="min-h-dvh bg-slate-100 px-4 py-8 sm:py-14" data-pagina="reactivar">
      <div className="mx-auto w-full max-w-[540px] rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">{children}</div>
      <p className="mx-auto mt-4 max-w-[540px] text-center text-[12px] text-slate-500">ADAMIA · Recursos Humanos</p>
    </main>
  );
}
