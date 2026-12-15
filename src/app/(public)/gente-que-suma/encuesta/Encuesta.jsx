"use client";

// Un clic en el correo = una respuesta: la página la guarda al abrir (idempotente en el backend: una por persona; si eligió
// otra opción, se actualiza) y muestra cómo van los resultados.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resultadoEncuesta, tokenEncuestaValido } from "@/lib/recursos/reglas.mjs";

const API = `${process.env.NEXT_PUBLIC_RUTA_BACKEND ?? ""}/checador/prospectos/publico/encuesta`;

export default function Encuesta() {
  const q = useSearchParams();
  const token = q.get("t") ?? "";
  const opcion = Number.parseInt(q.get("o") ?? "", 10);
  const valido = tokenEncuestaValido(token) && Number.isInteger(opcion) && opcion >= 0 && opcion <= 3;
  const [r, setR] = useState(valido ? null : resultadoEncuesta(400));
  const enviado = useRef(false);

  useEffect(() => {
    if (!valido || enviado.current) return;
    enviado.current = true;
    fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, opcion }) })
      .then(async (x) => setR(resultadoEncuesta(x.status, await x.json().catch(() => ({})))))
      .catch(() => setR(resultadoEncuesta(0)));
  }, [valido, token, opcion]);

  return (
    <section className="bg-[#F5F7FB] px-4 py-16 text-[#0B1033] sm:py-24">
      <div className="mx-auto grid w-full max-w-xl gap-4 rounded-3xl border border-[#D8DEEB] border-t-4 border-t-[#2C56E8] bg-white p-6 shadow-sm sm:p-10" aria-live="polite" data-encuesta={r?.tipo ?? "enviando"}>
        <p className="text-sm font-bold uppercase tracking-[.14em] text-[#1E40C4]">Gente que Suma · Pregunta rápida</p>
        {!r ? <h1 className="text-[1.75rem] font-bold leading-tight">Guardando tu respuesta…</h1> : r.tipo === "listo" ? (
          <>
            <h1 className="text-[1.75rem] font-bold leading-tight">¡Gracias! Respondiste: {r.elegida}</h1>
            <p className="text-[17px] text-[#374151]">{r.pregunta}</p>
            {r.resultados?.total ? (
              <ul className="grid gap-3" aria-label="Resultados hasta ahora">
                {r.resultados.opciones.map((o) => (
                  <li key={o.texto} className="grid gap-1">
                    <span className="flex justify-between text-[17px]"><span>{o.texto}</span><b>{o.porcentaje}%</b></span>
                    <span className="block h-3 overflow-hidden rounded-full bg-[#EEF2FF]"><span className="block h-3 rounded-full bg-[#2C56E8]" style={{ width: `${o.porcentaje}%` }} /></span>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="text-[15px] text-[#4B5563]">Compartimos los resultados finales en la próxima edición. Si te equivocaste, abre otra opción del correo: contamos solo tu última respuesta.</p>
          </>
        ) : (
          <>
            <h1 className="text-[1.75rem] font-bold leading-tight">{r.tipo === "invalido" ? "Esta pregunta ya no está disponible" : "No pudimos guardar tu respuesta"}</h1>
            <p className="text-[17px] text-[#374151]">{r.texto}</p>
          </>
        )}
        <Link href="/blog/recursos" className="inline-flex min-h-14 items-center justify-center rounded-2xl border-2 border-[#2C56E8] px-6 text-lg font-bold text-[#2C56E8] hover:bg-[#EEF2FF]">Ver Recursos RH gratis</Link>
      </div>
    </section>
  );
}
