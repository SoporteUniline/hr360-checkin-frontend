"use client";

// «Documentos adjuntos» de Correos y reuniones (15/12/2026, docs/correos-reuniones.md): lista con nombre y tamaño y
// «Quitar», y la zona para arrastrar o elegir del equipo. PDF, imágenes, Office, texto y .zip; hasta 10 archivos y 20 MB
// en total (lo vuelve a revisar el servidor, también el tipo REAL por el contenido).
// (15/12/2026) La «Propuesta ADAMIA» la reutiliza con otro id, otra etiqueta y su propio tope (`tope`, `ayudaVacia`).
// (15/12/2026, maqueta «PropuestaCelular») `renglon`: en celular, un renglón corto «Otros documentos · Opcional · hasta
// 20 MB   Agregar» (abre el selector del teléfono) y debajo los elegidos con «Quitar». Mismas reglas y mismo tope.
import { useRef, useState } from "react";
import { CampoFormulario, RENGLON_COMPLETO } from "@/components/formulario";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { ACEPTA, quitarArchivo, sumarArchivos, tamanoLegible, totalBytes } from "@/lib/correosReuniones/reglas.mjs";

export default function Adjuntos({ archivos, onCambiar, error, id = "cr-adjuntos", etiqueta = "Documentos adjuntos", tope, ayudaVacia = "PDF, imágenes, Word, Excel, PowerPoint, texto o .zip.", renglon = false }) {
  const entrada = useRef(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [rechazados, setRechazados] = useState([]);

  const sumar = (lista) => {
    const r = sumarArchivos(archivos, [...(lista ?? [])], tope ? { tope } : undefined);
    setRechazados(r.rechazados);
    onCambiar(r.archivos);
  };
  const aviso = rechazados.length ? rechazados.map((x) => `«${x.nombre}»: ${x.motivo}.`).join(" ") : null;
  const ayuda = archivos.length ? `${archivos.length} ${archivos.length === 1 ? "archivo" : "archivos"} · ${tamanoLegible(totalBytes(archivos))} de 20 MB` : ayudaVacia;
  const quitar = (i) => { onCambiar(quitarArchivo(archivos, i)); setRechazados([]); };
  const selector = (
    <input ref={entrada} id={id} type="file" multiple accept={ACEPTA} className="sr-only" tabIndex={-1}
      onChange={(e) => { sumar(e.target.files); e.target.value = ""; }} />
  );

  if (renglon) {
    const problema = error || aviso;
    return (
      <div className="flex flex-col border-b border-slate-200" data-adjuntos>
        <div className="flex min-h-14 items-center justify-between gap-3 py-2">
          <div className="min-w-0">
            <p className="m-0 text-[15px] font-semibold text-slate-900">{etiqueta}</p>
            <p className="m-0 text-[13px] text-slate-700" id={`${id}-ayuda`}>{ayuda}</p>
          </div>
          <button type="button" onClick={() => entrada.current?.click()} aria-label={`Agregar ${etiqueta.toLowerCase()}`}
            aria-describedby={problema ? `${id}-error` : `${id}-ayuda`} data-accion="agregar-documento"
            className="-mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg px-2 text-[15px] font-semibold text-[#1d4ed8] active:bg-slate-100">Agregar</button>
        </div>
        {archivos.length ? (
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0 pb-2" aria-label="Archivos adjuntos">
            {archivos.map((a, i) => (
              <li key={`${a.name}-${a.size}`} data-adjunto={a.name} className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-slate-200 pl-3 pr-1 text-[14px]">
                <span className="min-w-0 truncate"><b className="font-semibold text-slate-900">{a.name}</b> <span className="text-slate-700">· {tamanoLegible(a.size)}</span></span>
                <button type="button" onClick={() => quitar(i)} aria-label={`Quitar ${a.name}`}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-[15px] font-semibold text-red-700 active:bg-red-50">Quitar</button>
              </li>
            ))}
          </ul>
        ) : null}
        {problema ? <p id={`${id}-error`} role="alert" className="m-0 pb-2 text-[14px] font-medium text-red-600">{problema}</p> : null}
        {selector}
      </div>
    );
  }

  return (
    <CampoFormulario id={id} etiqueta={etiqueta} error={error || aviso} className={RENGLON_COMPLETO} ayuda={ayuda}>
      {(c) => (
        <div className="flex flex-col gap-2" data-adjuntos>
          {archivos.length ? (
            <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label="Archivos adjuntos">
              {archivos.map((a, i) => (
                <li key={`${a.name}-${a.size}`} data-adjunto={a.name} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 py-1 pl-3.5 pr-1">
                  <span className="min-w-0 truncate"><b className="font-semibold text-slate-900">{a.name}</b> <span className="text-slate-700">· {tamanoLegible(a.size)}</span></span>
                  <BotonTexto variante="secundario" Icono={false} onClick={() => quitar(i)} aria-label={`Quitar ${a.name}`}
                    className="shrink-0 border-0 text-red-700 shadow-none hover:bg-red-50">Quitar</BotonTexto>
                </li>
              ))}
            </ul>
          ) : null}
          <div data-arrastre onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }} onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => { e.preventDefault(); setArrastrando(false); sumar(e.dataTransfer?.files); }}
            className={`flex flex-wrap items-center justify-center gap-x-1 rounded-xl border-[1.5px] border-dashed px-4 py-2 text-center text-slate-700 ${arrastrando ? "border-brand bg-slate-50" : "border-slate-300"}`}>
            <span>Arrastra archivos aquí o</span>
            <button type="button" onClick={() => entrada.current?.click()} aria-describedby={c["aria-describedby"]}
              className="inline-flex h-9 items-center rounded-lg px-1 font-semibold text-brand underline-offset-2 hover:underline">elige del equipo</button>
            <span>· hasta 20 MB en total</span>
          </div>
          {selector}
        </div>
      )}
    </CampoFormulario>
  );
}
