"use client";

// «Así le llega» (15/12/2026, docs/correos-reuniones.md): el correo tal como lo arma el SERVIDOR con la misma función
// que el envío (POST /correos-reuniones/vista-previa con el mismo cuerpo que /enviar). Se pinta en un iframe aislado
// (sandbox sin scripts) y se actualiza 350 ms después del último cambio.
// (15/12/2026) También la usan Cotizaciones (cotización libre y «Propuesta ADAMIA»): `ruta` es el endpoint de vista
// previa de cada pantalla (por omisión, el de Correos y reuniones) y `vacio` el texto de «Para» sin destinatario.
import { useEffect, useRef, useState } from "react";
import { pedir } from "@/lib/ventas/api";

export default function VistaPrevia({ cuerpo, remitente, ruta = "/checador/correos-reuniones/vista-previa", vacio = "Elige a quién se lo mandas" }) {
  const [res, setRes] = useState(null);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [alto, setAlto] = useState(640);
  const marco = useRef(null);
  const turno = useRef(0);
  const clave = JSON.stringify(cuerpo);

  useEffect(() => {
    const n = ++turno.current;
    const id = window.setTimeout(async () => {
      setCargando(true);
      try {
        const r = await pedir(ruta, { metodo: "POST", cuerpo: JSON.parse(clave) });
        if (n === turno.current) { setRes(r); setError(null); }
      } catch (e) {
        if (n === turno.current) setError(e.message);
      } finally {
        if (n === turno.current) setCargando(false);
      }
    }, 350);
    return () => window.clearTimeout(id);
  }, [clave, ruta]);

  const ajustar = () => {
    try {
      const doc = marco.current?.contentDocument;
      if (doc) setAlto(Math.max(320, doc.documentElement.scrollHeight));
    } catch { /* sin acceso al documento: se queda el alto de antes */ }
  };

  return (
    <aside aria-label="Así le llega" className="flex min-w-0 flex-col gap-3" data-vista-previa>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[15px] font-bold text-slate-900">Así le llega</h2>
        <span className="text-[13px] text-slate-700" role="status" aria-live="polite">{cargando ? "Actualizando…" : "Vista previa"}</span>
      </div>
      <div className="rounded-2xl bg-slate-100 p-3 sm:p-4">
        <dl className="m-0 mb-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-[13px]" data-encabezados>
          <dt className="font-semibold text-slate-900">De</dt><dd className="m-0 truncate text-slate-700">{remitente || "Cuenta de Gmail del sistema"}</dd>
          <dt className="font-semibold text-slate-900">Para</dt>
          <dd className="m-0 truncate text-slate-700" data-para>{res?.para ? `${res.para.nombre ? `${res.para.nombre} · ` : ""}${res.para.correo}` : vacio}</dd>
          <dt className="font-semibold text-slate-900">Asunto</dt><dd className="m-0 truncate text-slate-900" data-asunto>{res?.asunto ?? "…"}</dd>
        </dl>
        {error ? <p className="m-0 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-[13px] text-red-700" role="alert">{error}</p> : null}
        {res?.html ? (
          <iframe ref={marco} title="Vista previa del correo" sandbox="allow-same-origin" srcDoc={res.html} onLoad={ajustar}
            className="block w-full rounded-xl border-0 bg-white" style={{ height: alto }} data-html-previa />
        ) : !error ? <p className="m-0 py-10 text-center text-[13px] text-slate-700">Preparando la vista previa…</p> : null}
      </div>
    </aside>
  );
}
