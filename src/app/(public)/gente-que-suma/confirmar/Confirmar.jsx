"use client";

// Se confirma con un botón (no al abrir la página): los revisores de enlaces de algunos correos abren las ligas solos y
// suscribirían a alguien sin que lo pidiera. Letra grande, botón de 56 px y sin degradados.
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resultadoConfirmar, tokenConfirmarValido } from "@/lib/recursos/reglas.mjs";

const API = `${process.env.NEXT_PUBLIC_RUTA_BACKEND ?? ""}/checador/prospectos/publico/confirmar`;
const BOTON = "min-h-14 rounded-2xl bg-[#2C56E8] px-6 text-lg font-bold text-white hover:bg-[#1F44C8] focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#0B1033] disabled:cursor-wait disabled:bg-[#6B7FD7]";

export default function Confirmar() {
  const token = useSearchParams().get("token") ?? "";
  const [estado, setEstado] = useState(tokenConfirmarValido(token) ? "pendiente" : "sin-token");
  const [resultado, setResultado] = useState(null);

  const confirmar = async () => {
    setEstado("enviando");
    try {
      const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) });
      setResultado(resultadoConfirmar(r.status, await r.json().catch(() => ({}))));
    } catch {
      setResultado(resultadoConfirmar(0));
    }
    setEstado("terminado");
  };
  const mostrar = estado === "sin-token" ? resultadoConfirmar(404) : resultado;

  return (
    <section className="bg-[#F5F7FB] px-4 py-16 text-[#0B1033] sm:py-24">
      <div className="mx-auto grid w-full max-w-xl gap-4 rounded-3xl border border-[#D8DEEB] border-t-4 border-t-[#2C56E8] bg-white p-6 shadow-sm sm:p-10" data-confirmar={mostrar?.tipo ?? "pendiente"}>
        {mostrar ? (
          <div aria-live="polite" className="grid gap-4">
            <h1 className="text-[1.75rem] font-bold leading-tight">{mostrar.titulo}</h1>
            <p className="text-[17px] leading-relaxed text-[#374151]">{mostrar.texto}</p>
            {mostrar.tipo === "error" ? <button type="button" onClick={confirmar} className={BOTON}>Intentar de nuevo</button> : (
              <Link href="/blog/recursos" className="inline-flex min-h-14 items-center justify-center rounded-2xl border-2 border-[#2C56E8] px-6 text-lg font-bold text-[#2C56E8] hover:bg-[#EEF2FF]">Ver Recursos RH gratis</Link>
            )}
          </div>
        ) : (
          <>
            <p className="text-sm font-bold uppercase tracking-[.14em] text-[#1E40C4]">ADAMIA · Gente que Suma</p>
            <h1 className="text-[1.75rem] font-bold leading-tight">¿Quieres recibir Gente que Suma?</h1>
            <p className="text-[17px] leading-relaxed text-[#374151]">Un correo al mes con lo nuevo en Recursos Humanos y la ley laboral en México, explicado para quien lo tiene que aplicar. Puedes darte de baja cuando quieras.</p>
            <button type="button" onClick={confirmar} disabled={estado === "enviando"} className={BOTON}>{estado === "enviando" ? "Confirmando…" : "Sí, quiero recibirlo"}</button>
            <Link href="/" className="inline-flex min-h-12 items-center justify-center rounded-2xl px-6 text-[17px] font-bold text-[#2C56E8] underline underline-offset-2">No, gracias</Link>
            <p className="text-[15px] text-[#4B5563]">Consulta nuestro <Link className="font-bold text-[#2C56E8] underline" href="/aviso-privacidad">Aviso de privacidad</Link>.</p>
          </>
        )}
      </div>
    </section>
  );
}
