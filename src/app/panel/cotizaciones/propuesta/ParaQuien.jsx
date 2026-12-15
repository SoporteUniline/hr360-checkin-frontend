"use client";

// «Para quién» de la Propuesta ADAMIA (15/12/2026, maqueta aprobada; docs/propuesta-adamia.md): Nombre, Empresa y Correo
// en un renglón (1 columna en celular). Al escribir el nombre (o la empresa) busca prospectos del CRM (la misma búsqueda
// de «Correos y reuniones»); al elegir uno se llenan los tres y el envío queda anotado en su ficha. Un prospecto
// «No contactar» aparece pero no se puede elegir. Si cambias el correo, se suelta el prospecto.
// (15/12/2026, maqueta «PropuestaCelular» aprobada) Con `celular`: la Empresa primero (ahí se busca en el CRM), luego Nombre
// y Correo, campos en línea de 48 px y letra de 16; la misma búsqueda, las mismas reglas.
import { useEffect, useId, useRef, useState } from "react";
import { CampoFormulario, RENGLON_COMPLETO } from "@/components/formulario";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { pedir } from "@/lib/ventas/api";
import { Etiqueta } from "../../../dashboard/prospectos/piezas";

function useBusqueda(texto) {
  const [opciones, setOpciones] = useState([]);
  const consulta = useRef(0);
  useEffect(() => {
    const t = texto.trim();
    if (t.length < 2) { setOpciones([]); return undefined; }
    const n = ++consulta.current;
    const id = window.setTimeout(async () => {
      try {
        const r = await pedir(`/checador/correos-reuniones/prospectos?buscar=${encodeURIComponent(t)}`);
        if (n === consulta.current) setOpciones(r.prospectos ?? []);
      } catch { /* la búsqueda es una ayuda: siempre se pueden escribir los datos */ }
    }, 250);
    return () => window.clearTimeout(id);
  }, [texto]);
  return opciones;
}

/** Campo con lista de prospectos (combobox). */
function CampoConCrm({ id, etiqueta, valor, onCambiar, onElegir, error, enlazado, claseCampo = null, ...resto }) {
  const [buscar, setBuscar] = useState("");
  const [abierta, setAbierta] = useState(false);
  const [activa, setActiva] = useState(-1);
  const opciones = useBusqueda(buscar);
  const idLista = useId();
  const visibles = abierta ? opciones : [];
  const elegir = (o) => {
    if (o.no_contactar) return;
    onElegir(o);
    setAbierta(false);
    setBuscar("");
  };
  const teclas = (ev) => {
    if (ev.key === "ArrowDown" && opciones.length) { ev.preventDefault(); setAbierta(true); setActiva((i) => Math.min(opciones.length - 1, i + 1)); }
    else if (ev.key === "ArrowUp" && opciones.length) { ev.preventDefault(); setActiva((i) => Math.max(0, i - 1)); }
    else if (ev.key === "Escape") setAbierta(false);
    else if (ev.key === "Enter" && abierta && activa >= 0 && opciones[activa]) { ev.preventDefault(); elegir(opciones[activa]); }
  };
  return (
    <CampoFormulario id={id} etiqueta={etiqueta} obligatorio error={error || null} {...resto}>
      {(c) => (
        <div className="relative">
          <input {...(claseCampo ? { ...c, className: `${c.className} ${claseCampo}` } : c)} value={valor} maxLength={150} autoComplete="off" spellCheck={false}
            role="combobox" aria-expanded={visibles.length > 0} aria-controls={idLista} aria-autocomplete="list"
            aria-activedescendant={activa >= 0 && visibles.length ? `${idLista}-${activa}` : undefined}
            onChange={(ev) => { onCambiar(ev.target.value); if (!enlazado) { setBuscar(ev.target.value); setAbierta(true); setActiva(-1); } }}
            onKeyDown={teclas} onBlur={() => window.setTimeout(() => setAbierta(false), 150)} />
          {visibles.length ? (
            <ul id={idLista} role="listbox" aria-label="Prospectos del CRM" data-opciones-crm
              className="absolute left-0 right-0 z-30 mt-1 max-h-72 min-w-[16rem] overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
              {visibles.map((o, i) => (
                <li key={o.id} id={`${idLista}-${i}`} role="option" aria-selected={i === activa} aria-disabled={o.no_contactar || undefined}
                  data-prospecto={o.id} onMouseDown={(ev) => { ev.preventDefault(); elegir(o); }}
                  className={`flex min-h-11 items-center justify-between gap-3 px-3 py-2 text-[13px] ${i === activa ? "bg-slate-100" : "hover:bg-slate-50"} ${o.no_contactar ? "cursor-not-allowed text-slate-500" : "cursor-pointer"}`}>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-slate-900">{o.nombre || o.correo}</span>
                    <span className="block truncate text-slate-700">{[o.empresa, o.correo].filter(Boolean).join(" · ")}</span>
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

// En celular: campos de 48 px y letra de 16 (la línea de abajo y el foco son los del estándar).
const CAMPO_CELULAR = "!h-12 !text-[16px]";

export default function ParaQuien({ e, errores, onCambiar, celular = false }) {
  const enlazado = Boolean(e.prospecto_id);
  const elegir = (o) => onCambiar({
    nombre: o.nombre || "", empresa: o.empresa || e.empresa, correo: o.correo || "", prospecto_id: o.id, prospecto: { id: o.id, correo: o.correo, empresa: o.empresa, nombre: o.nombre },
  });
  const nombre = (
    <CampoConCrm key="nombre" id="pa-nombre" etiqueta="Nombre" valor={e.nombre} error={errores.nombre} enlazado={enlazado} claseCampo={celular ? CAMPO_CELULAR : null}
      onCambiar={(v) => onCambiar({ nombre: v })} onElegir={elegir} />
  );
  const empresa = (
    <CampoConCrm key="empresa" id="pa-empresa" etiqueta={celular ? "Empresa: búscala en el CRM o escríbela" : "Empresa"} valor={e.empresa} error={errores.empresa} enlazado={enlazado}
      claseCampo={celular ? CAMPO_CELULAR : null} onCambiar={(v) => onCambiar({ empresa: v })} onElegir={elegir} />
  );
  return (
    <>
      {celular ? [empresa, nombre] : [nombre, empresa]}
      <CampoFormulario id="pa-correo" etiqueta="Correo" obligatorio error={errores.correo || null}>
        {(c) => (
          <input {...c} className={celular ? `${c.className} ${CAMPO_CELULAR}` : c.className} type="email" inputMode="email" autoComplete="off" spellCheck={false} maxLength={254} value={e.correo}
            onChange={(ev) => {
              const correo = ev.target.value;
              // Otro correo ya no es el del prospecto: se suelta (el CRM se anota solo si el correo es el suyo).
              const suelta = e.prospecto && correo.trim().toLowerCase() !== String(e.prospecto.correo || "").toLowerCase();
              onCambiar(suelta ? { correo, prospecto_id: null, prospecto: null } : { correo });
            }} />
        )}
      </CampoFormulario>
      <div className={`${RENGLON_COMPLETO} flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1 ${celular ? "text-[14px]" : "text-[13px]"} text-slate-700`} data-prospecto-elegido={e.prospecto_id || undefined}>
        {enlazado ? (
          <>
            <span><b className="font-semibold text-slate-900">Prospecto del CRM:</b> {e.prospecto?.empresa || e.prospecto?.nombre}. El envío queda anotado en su ficha.</span>
            <BotonTexto variante="secundario" Icono={false} onClick={() => onCambiar({ prospecto_id: null, prospecto: null })} data-accion="soltar-prospecto"
              className={`border-0 px-1 text-brand shadow-none hover:underline${celular ? " min-h-11 px-2 !text-[15px] !text-[#1d4ed8]" : ""}`}>Quitar</BotonTexto>
          </>
        ) : <span>{celular ? "Escribe la empresa o el nombre para buscar en el CRM; al elegir un prospecto se llena solo." : "Escribe el nombre o la empresa para buscar en el CRM. Si eliges un prospecto se llena solo y el envío queda anotado en su ficha."}</span>}
      </div>
    </>
  );
}
