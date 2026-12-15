"use client";

// «Para quién» de Correos y reuniones (15/12/2026, docs/correos-reuniones.md): chips con los destinatarios y un buscador
// de prospectos del CRM (nombre, empresa o correo) en el mismo renglón. También acepta cualquier correo válido (Enter,
// coma o al salir del campo; pegar varios a la vez). Un prospecto marcado «No contactar» aparece pero no se puede elegir.
import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { CampoFormulario, RENGLON_COMPLETO } from "@/components/formulario";
import { pedir } from "@/lib/ventas/api";
import { agregarDestinatario, correoValido, quitarDestinatario, textoDestinatario } from "@/lib/correosReuniones/reglas.mjs";
import { Etiqueta } from "../prospectos/piezas";

export default function Destinatarios({ lista, onCambiar, error, onError }) {
  const [texto, setTexto] = useState("");
  const [opciones, setOpciones] = useState([]);
  const [abierta, setAbierta] = useState(false);
  const [activa, setActiva] = useState(-1);
  const idLista = useId();
  const consulta = useRef(0);

  // Buscar prospectos mientras escribe (250 ms después de la última tecla).
  useEffect(() => {
    const t = texto.trim();
    if (t.length < 2) { setOpciones([]); return undefined; }
    const n = ++consulta.current;
    const id = window.setTimeout(async () => {
      try {
        const r = await pedir(`/checador/correos-reuniones/prospectos?buscar=${encodeURIComponent(t)}`);
        if (n !== consulta.current) return;
        setOpciones(r.prospectos ?? []);
        setActiva(-1);
        setAbierta(true);
      } catch { /* la búsqueda es una ayuda: siempre se puede escribir el correo */ }
    }, 250);
    return () => window.clearTimeout(id);
  }, [texto]);

  const agregar = (d) => {
    let actual = lista;
    let falla = null;
    for (const x of [].concat(d)) {
      const r = agregarDestinatario(actual, x);
      if (r.error) falla = r.error;
      actual = r.lista;
    }
    onError(falla);
    if (actual !== lista) onCambiar(actual);
    if (!falla) { setTexto(""); setOpciones([]); setAbierta(false); }
  };
  const agregarTexto = () => {
    const partes = texto.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
    if (partes.length) agregar(partes.map((correo) => ({ correo })));
  };
  const teclas = (e) => {
    if (e.key === "ArrowDown" && opciones.length) { e.preventDefault(); setAbierta(true); setActiva((i) => Math.min(opciones.length - 1, i + 1)); return; }
    if (e.key === "ArrowUp" && opciones.length) { e.preventDefault(); setActiva((i) => Math.max(0, i - 1)); return; }
    if (e.key === "Escape") { setAbierta(false); return; }
    if (e.key === "Backspace" && !texto && lista.length) { onCambiar(lista.slice(0, -1)); return; }
    if (e.key === "Enter" || e.key === "," || e.key === ";") {
      e.preventDefault();
      if (abierta && activa >= 0 && opciones[activa]) agregar(opciones[activa]);
      else if (texto.trim()) agregarTexto();
    }
  };
  const alSalir = () => {
    window.setTimeout(() => setAbierta(false), 150);
    if (correoValido(texto.trim())) agregarTexto();
  };
  const alPegar = (e) => {
    const pegado = e.clipboardData?.getData("text") ?? "";
    if (/[\s,;]/.test(pegado.trim())) {
      e.preventDefault();
      agregar(pegado.split(/[\s,;]+/).filter(Boolean).map((correo) => ({ correo })));
    }
  };

  return (
    <CampoFormulario id="cr-destinatarios" etiqueta="Destinatarios" obligatorio error={error || null} className={RENGLON_COMPLETO}
      ayuda="Busca un prospecto por nombre, empresa o correo, o escribe cualquier correo y presiona Enter.">
      {(c) => (
        <div className="relative" data-destinatarios>
          <div className={`flex flex-wrap items-center gap-1.5 border-b py-1 focus-within:border-brand focus-within:shadow-[inset_0_-1px_0_0_var(--adamia-blue)] ${error ? "border-peligro" : "border-[var(--adamia-linea-campo,#cbd5e1)]"}`}>
            {lista.map((d) => (
              <button key={d.correo} type="button" onClick={() => onCambiar(quitarDestinatario(lista, d.correo))} aria-label={`Quitar a ${textoDestinatario(d)}`} title="Quitar"
                data-destinatario={d.correo}
                className="inline-flex h-9 max-w-full items-center gap-1.5 rounded-full bg-brand/10 pl-3 pr-2 text-[13px] font-semibold text-[#1e40af] hover:bg-brand/20">
                <span className="min-w-0 truncate">{textoDestinatario(d)}</span>
                <X className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              </button>
            ))}
            <input id={c.id} aria-describedby={c["aria-describedby"]} aria-invalid={c["aria-invalid"]} aria-required={c["aria-required"]}
              role="combobox" aria-expanded={abierta && opciones.length > 0} aria-controls={idLista} aria-autocomplete="list"
              aria-activedescendant={activa >= 0 ? `${idLista}-${activa}` : undefined}
              value={texto} onChange={(e) => { setTexto(e.target.value); onError(null); }} onKeyDown={teclas} onBlur={alSalir} onPaste={alPegar}
              onFocus={() => opciones.length && setAbierta(true)}
              type="text" inputMode="email" autoComplete="off" spellCheck={false}
              placeholder={lista.length ? "Agregar otro…" : "Busca un prospecto o escribe un correo…"}
              className="h-9 min-w-[12rem] flex-1 border-0 bg-transparent px-0.5 text-[16px] text-slate-900 placeholder:text-slate-500 focus:outline-none lg:text-[13px]" />
          </div>
          {abierta && opciones.length ? (
            <ul id={idLista} role="listbox" aria-label="Prospectos" className="absolute left-0 right-0 z-30 mt-1 max-h-72 overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
              {opciones.map((o, i) => (
                <li key={o.id} id={`${idLista}-${i}`} role="option" aria-selected={i === activa} aria-disabled={o.no_contactar || undefined}
                  onMouseDown={(e) => { e.preventDefault(); agregar({ ...o, prospecto_id: o.id }); }}
                  className={`flex min-h-10 cursor-pointer items-center justify-between gap-3 px-3 py-2 text-[13px] ${i === activa ? "bg-slate-100" : "hover:bg-slate-50"} ${o.no_contactar ? "cursor-not-allowed" : ""}`}>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-slate-900">{o.empresa || o.nombre || o.correo}</span>
                    <span className="block truncate text-slate-700">{[o.empresa ? o.nombre : null, o.correo].filter(Boolean).join(" · ")}</span>
                  </span>
                  {o.no_contactar ? <Etiqueta tono="error">No contactar</Etiqueta> : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </CampoFormulario>
  );
}
