"use client";
// Autenticador obligatorio del Super Admin en /login (14/01/2027, maqueta «Super Admin ordenado», pestañas 2 y 3).
// Llega después de la contraseña o de Face ID cuando el servidor responde { requiere_autenticador, configurar, reto }:
//   - configurar: true → Activar en 3 pasos: QR (con la clave para escribirla a mano), código y códigos de respaldo
//     (botón «Descargar e ir al panel», un .txt). La sesión ya existe al activar, pero solo se entra al panel después
//     de ver los códigos.
//   - configurar: false → «Verificación en dos pasos» con los 6 dígitos o «Usar un código de respaldo».
//   - Código incorrecto: cuadros rojos y «Te quedan N intentos; después se bloquea 15 minutos». 5 fallos → bloqueado.
//   - El reto vale 5 minutos: después hay que volver a escribir la contraseña.
// La lógica de la sesión (cookie, destino) sigue en LoginClient (onSesion).
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Download, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthSplitShell from "@/components/auth/AuthSplitShell";
import { qrComoDataUrl } from "@/lib/qrImagen.mjs";
import { activarAutenticador, configurarAutenticador, descargarTexto, verificarAutenticador } from "@/lib/autenticador/api";
import { formatoRespaldo, leerFalla, nombreArchivoCodigos, respaldoCompleto, textoCodigos } from "@/lib/autenticador/modelo.mjs";
import CodigoSeisDigitos from "./CodigoSeisDigitos";

const BOTON = "w-full h-12 rounded-xl text-base font-semibold cursor-pointer text-white bg-brand hover:opacity-95";
const BOTON_LIGERO = "w-full h-11 cursor-pointer text-sm font-semibold text-[var(--adamia-blue)] hover:bg-[var(--adamia-blue)]/5 rounded-xl";

function Pasos({ actual }) {
  return (
    <div className="mb-5 flex gap-1.5" aria-label={`Paso ${actual} de 3`} data-pasos={actual}>
      {[1, 2, 3].map((n) => <span key={n} className={`h-1 flex-1 rounded ${n <= actual ? "bg-[#2563eb]" : "bg-slate-200"}`} />)}
    </div>
  );
}

function Aviso({ falla }) {
  if (!falla) return null;
  const rojo = falla.tipo === "bloqueado";
  return (
    <p role="alert" data-falla={falla.tipo}
      className={`my-3 rounded-xl border px-3 py-2.5 text-sm ${rojo ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
      {falla.texto}
    </p>
  );
}

export default function PasoAutenticador({ nav, reto, configurar, onSesion, onVolver }) {
  // activar: qr → codigo → respaldos. entrar: verificar | respaldo.
  const [paso, setPaso] = useState(configurar ? "qr" : "verificar");
  const [qr, setQr] = useState(null);
  const [codigo, setCodigo] = useState("");
  const [respaldo, setRespaldo] = useState("");
  const [falla, setFalla] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [sesion, setSesion] = useState(null); // la de activar: se entra después de los códigos
  const pedido = useRef(false);

  useEffect(() => {
    if (!configurar || pedido.current) return;
    pedido.current = true;
    configurarAutenticador(reto)
      .then((d) => setQr({ ...d, imagen: qrComoDataUrl(d.otpauth, { celda: 5, margen: 2 }) }))
      .catch((e) => setFalla(leerFalla(e)));
  }, [configurar, reto]);

  const bloqueado = falla?.tipo === "bloqueado";
  const vencido = falla?.tipo === "reto";
  const errorCodigo = falla?.tipo === "codigo";

  const enviar = async (valor = codigo) => {
    if (enviando || bloqueado || vencido) return;
    setEnviando(true);
    setFalla(null);
    try {
      if (paso === "codigo") {
        const d = await activarAutenticador(reto, valor);
        setSesion(d);
        setPaso("respaldos");
      } else if (paso === "respaldo") {
        onSesion(await verificarAutenticador(reto, { codigoRespaldo: formatoRespaldo(respaldo) }));
        return;
      } else {
        onSesion(await verificarAutenticador(reto, { codigo: valor }));
        return;
      }
    } catch (e) {
      setFalla(leerFalla(e));
    }
    setEnviando(false);
  };

  const reintentar = () => {
    setFalla(null);
    setCodigo("");
    setRespaldo("");
  };

  const descargarYEntrar = () => {
    descargarTexto(nombreArchivoCodigos(), textoCodigos(sesion.codigos_respaldo, { cuenta: qr?.cuenta }));
    onSesion(sesion);
  };

  const pie = (vencido || bloqueado) ? (
    <Button type="button" variant="ghost" onClick={onVolver} className={BOTON_LIGERO} startIcon={<ArrowLeft className="size-4" />}>
      Volver a iniciar sesión
    </Button>
  ) : null;

  const formularioCodigo = (textoBoton) => (
    <form onSubmit={(e) => { e.preventDefault(); if (errorCodigo) reintentar(); else void enviar(); }} className="space-y-4">
      <CodigoSeisDigitos id="codigo-autenticador" valor={codigo} onCambio={(v) => { if (errorCodigo) setFalla(null); setCodigo(v); }}
        onCompleto={(v) => { if (!errorCodigo) void enviar(v); }} error={errorCodigo || bloqueado} deshabilitado={enviando || bloqueado || vencido} />
      <Aviso falla={falla} />
      {!bloqueado && !vencido ? (
        <Button type="submit" loading={enviando} disabled={!errorCodigo && codigo.length < 6} className={BOTON}>
          {errorCodigo ? "Intentar de nuevo" : textoBoton}
        </Button>
      ) : null}
    </form>
  );

  let titulo;
  let subtitulo;
  let contenido;
  if (paso === "qr") {
    titulo = "Protege tu cuenta";
    subtitulo = "Escanea este código con tu app de autenticador (Google Authenticator, Microsoft Authenticator o Authy)";
    contenido = (
      <div data-paso-autenticador="qr">
        <Pasos actual={1} />
        {qr ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- QR generado en el navegador (data URL) */}
            <img src={qr.imagen} alt="Código QR para tu app de autenticador" width={184} height={184}
              className="mx-auto block size-[184px] rounded-xl border border-slate-200 bg-white p-1 [image-rendering:pixelated]" data-qr-autenticador="" />
            <p className="mb-1.5 mt-4 text-center text-sm text-[var(--adamia-text-secondary)]">¿No puedes escanear? Escribe esta clave:</p>
            <p className="rounded-lg bg-slate-100 px-3 py-2 text-center font-mono text-sm font-semibold tracking-wider text-slate-900 [overflow-wrap:anywhere]" data-clave-autenticador="">{qr.clave}</p>
            <p className="mt-2 text-center text-xs text-slate-500">Cuenta: {qr.cuenta} · ADAMIA</p>
            <Button type="button" onClick={() => setPaso("codigo")} className={`${BOTON} mt-5`}>Siguiente</Button>
          </>
        ) : falla ? <Aviso falla={falla} /> : (
          <p role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"><Loader2 className="size-4 animate-spin" />Preparando tu código…</p>
        )}
        {pie}
      </div>
    );
  } else if (paso === "codigo") {
    titulo = errorCodigo ? "Código incorrecto" : bloqueado ? "Autenticador bloqueado" : "Escribe el código";
    subtitulo = "El número de 6 dígitos que muestra tu app";
    contenido = (
      <div data-paso-autenticador="codigo">
        <Pasos actual={2} />
        {formularioCodigo("Activar")}
        {!bloqueado && !vencido ? (
          <Button type="button" variant="ghost" onClick={() => { reintentar(); setPaso("qr"); }} className={BOTON_LIGERO} startIcon={<ArrowLeft className="size-4" />}>
            Ver el código QR otra vez
          </Button>
        ) : pie}
      </div>
    );
  } else if (paso === "respaldos") {
    titulo = "Guarda tus códigos de respaldo";
    subtitulo = "Si pierdes el celular, cada código sirve una sola vez para entrar";
    contenido = (
      <div data-paso-autenticador="respaldos">
        <Pasos actual={3} />
        <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 font-mono text-[15px] font-semibold text-slate-900" aria-label="Códigos de respaldo" data-codigos-respaldo="">
          {sesion.codigos_respaldo.map((c) => <li key={c} className="rounded-lg bg-slate-100 px-2 py-2 text-center">{c}</li>)}
        </ul>
        <p className="my-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
          Guárdalos fuera de este celular. No los volveremos a mostrar; si los pierdes, genera otros en Sistema › Seguridad.
        </p>
        <Button type="button" onClick={descargarYEntrar} className={BOTON} startIcon={<Download className="size-5" />}>Descargar e ir al panel</Button>
      </div>
    );
  } else if (paso === "respaldo") {
    titulo = bloqueado ? "Autenticador bloqueado" : errorCodigo ? "Código incorrecto" : "Usa un código de respaldo";
    subtitulo = "Escribe uno de los 8 códigos que guardaste (cada uno sirve una vez)";
    contenido = (
      <form data-paso-autenticador="respaldo" onSubmit={(e) => { e.preventDefault(); void enviar(); }} className="space-y-4">
        <label htmlFor="codigo-respaldo" className="block text-sm font-medium text-[var(--adamia-text-primary)]">Código de respaldo</label>
        <input id="codigo-respaldo" value={respaldo} onChange={(e) => { if (errorCodigo) setFalla(null); setRespaldo(formatoRespaldo(e.target.value)); }}
          autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXX-XXXX" disabled={bloqueado || vencido}
          aria-invalid={errorCodigo || undefined}
          className={`h-12 w-full rounded-xl border px-4 text-center font-mono text-lg font-semibold tracking-widest text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/30 ${errorCodigo ? "border-red-600" : "border-slate-200 focus-visible:border-[#2563eb]"}`} />
        <Aviso falla={falla} />
        {!bloqueado && !vencido ? (
          <Button type="submit" loading={enviando} disabled={!respaldoCompleto(respaldo)} className={BOTON}>Entrar</Button>
        ) : null}
        {!bloqueado && !vencido ? (
          <Button type="button" variant="ghost" onClick={() => { reintentar(); setPaso("verificar"); }} className={BOTON_LIGERO}>Usar el código de mi app</Button>
        ) : pie}
      </form>
    );
  } else {
    titulo = bloqueado ? "Autenticador bloqueado" : errorCodigo ? "Código incorrecto" : "Verificación en dos pasos";
    subtitulo = "Abre tu app de autenticador y escribe el código de ADAMIA";
    contenido = (
      <div data-paso-autenticador="verificar">
        {formularioCodigo("Entrar")}
        {!bloqueado && !vencido ? (
          <Button type="button" variant="ghost" onClick={() => { reintentar(); setPaso("respaldo"); }} className={`${BOTON_LIGERO} mt-2`} startIcon={<KeyRound className="size-4" />}>
            Usar un código de respaldo
          </Button>
        ) : pie}
      </div>
    );
  }

  return (
    <AuthSplitShell nav={nav} title={titulo} subtitle={subtitulo} securityText="Super Admin · verificación en dos pasos"
      headerExtra={<p className="mb-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-700"><ShieldCheck className="size-4" />Primer paso correcto</p>}>
      {contenido}
    </AuthSplitShell>
  );
}
