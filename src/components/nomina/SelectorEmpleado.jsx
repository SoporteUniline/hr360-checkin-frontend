"use client";

// Elegir a una persona escribiendo su nombre: lista filtrada (nombre, puesto y departamento), clic o ↑ ↓ Enter.
// Solo personas activas. grande: letra de 17/16 px y controles de 48 px (formularios con la regla de legibilidad del dueño).
// (01/12/2026, homologación de formularios, parte 2; docs/estandar-editar.md) linea: el campo del estándar de editar
// (etiqueta de 13 px en negritas arriba, campo «en línea» de 36 px; lo elegido como texto con «Cambiar»). Lo usa
// Registrar préstamo, dentro de PaginaFormulario (sus tokens dejan el campo en 36 px y 13 px).
import { useId, useMemo, useRef, useState } from "react";
import { claseControl } from "@/components/formulario/CampoFormulario";
import { cn } from "@/lib/utils";
import useSWR from "swr";
import { Search, X } from "lucide-react";
import axios from "@/lib/axios";
import { ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";

const get = (url) => axios.get(url).then((r) => r.data);
export const nombreDe = (e) => [e?.nombre, e?.apellido_paterno, e?.apellido_materno].filter(Boolean).join(" ");
const sinAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function SelectorEmpleado({ idEmpresa, value, onChange, etiqueta = "Persona", requerido = false, grande = false, linea = false, className = "" }) {
  const { data, error } = useSWR(idEmpresa ? `/checador/empleados?empresa=${idEmpresa}&estado=Activo&limit=1000&page=1` : null, get);
  const [texto, setTexto] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const lista = useRef(null);
  const id = useId();
  const empleados = useMemo(() => ordenarEmpleados(data?.data ?? [], nombreDe), [data]); // A→Z
  const elegido = empleados.find((e) => String(e.id_empleado) === String(value));
  const filtrados = useMemo(() => {
    const q = sinAcentos(texto.trim());
    return empleados.filter((e) => !q || sinAcentos(`${nombreDe(e)} ${e.puesto ?? ""} ${e.departamento ?? ""}`).includes(q)).slice(0, 50);
  }, [empleados, texto]);

  const elegir = (e) => { onChange(e ? String(e.id_empleado) : ""); setTexto(""); setAbierto(false); };
  const teclas = (ev) => {
    if (ev.key === "ArrowDown") { ev.preventDefault(); setAbierto(true); setActivo((a) => Math.min(a + 1, filtrados.length - 1)); }
    else if (ev.key === "ArrowUp") { ev.preventDefault(); setActivo((a) => Math.max(a - 1, 0)); }
    else if (ev.key === "Enter" && abierto && filtrados[activo]) { ev.preventDefault(); elegir(filtrados[activo]); }
    else if (ev.key === "Escape") setAbierto(false);
  };

  if (linea) {
    return (
      <div className={cn("grid min-w-0 content-start gap-1.5 text-[13px]", className)} data-selector-empleado="linea">
        <label htmlFor={id} className="text-[13px] font-semibold text-slate-900">{etiqueta}{requerido ? <span className="ml-0.5 text-red-600" aria-hidden="true">*</span> : null}</label>
        {elegido && !abierto ? (
          <div className="flex h-9 min-w-0 items-center justify-between gap-2 border-b border-[#cbd5e1] px-0.5">
            <span className="min-w-0 truncate"><b className="font-semibold text-slate-900">{nombreDe(elegido)}</b>{elegido.puesto ? <span className="text-slate-700"> · {elegido.puesto}</span> : null}</span>
            <button type="button" className="h-9 shrink-0 rounded-lg px-2 text-[13px] font-semibold text-[#2563eb] hover:bg-blue-50" onClick={() => { setAbierto(true); setActivo(0); }}>Cambiar</button>
          </div>
        ) : (
          <div className="relative">
            <Search className="pointer-events-none absolute left-0.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              id={id} role="combobox" aria-expanded={abierto} aria-controls={`${id}-lista`} aria-autocomplete="list" autoComplete="off"
              aria-activedescendant={abierto && filtrados[activo] ? `${id}-${filtrados[activo].id_empleado}` : undefined}
              required={requerido && !value} placeholder={data ? `Escribe el nombre (${empleados.length} personas)` : "Cargando personas…"}
              data-variante="linea" className={claseControl(null, "!pl-6 pr-8", "linea")}
              value={texto} onChange={(e) => { setTexto(e.target.value); setAbierto(true); setActivo(0); }}
              onFocus={() => setAbierto(true)} onBlur={() => setTimeout(() => setAbierto(false), 150)} onKeyDown={teclas}
            />
            {texto ? <button type="button" aria-label="Borrar búsqueda" className="absolute right-0 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:text-slate-900" onClick={() => setTexto("")}><X className="size-4" /></button> : null}
            {abierto ? (
              <ul ref={lista} id={`${id}-lista`} role="listbox" className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                {error ? <li className="px-3 py-2 text-red-700">No se pudo cargar la lista de personas.</li> : null}
                {data && filtrados.length === 0 ? <li className="px-3 py-2 text-slate-700">Nadie coincide con «{texto}».</li> : null}
                {filtrados.map((e, i) => (
                  <li key={e.id_empleado} id={`${id}-${e.id_empleado}`} role="option" aria-selected={i === activo}
                    onMouseDown={(ev) => { ev.preventDefault(); elegir(e); }} onMouseEnter={() => setActivo(i)}
                    className={cn("cursor-pointer rounded-lg px-3 py-1.5", i === activo && "bg-blue-50")}>
                    <span className="block font-semibold text-slate-900">{nombreDe(e)}</span>
                    {e.puesto || e.departamento ? <span className="block text-[12px] text-slate-700">{[e.puesto, e.departamento].filter(Boolean).join(" · ")}</span> : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`grid gap-1.5 ${grande ? "text-[17px] lg:text-[16px]" : "text-sm"}`}>
      <label htmlFor={id} className={grande ? "font-semibold text-[#111827]" : "font-medium"}>{etiqueta}</label>
      {elegido && !abierto ? (
        <div className={`flex items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3 ${grande ? "min-h-12" : "min-h-11"}`}>
          <span className="min-w-0"><b className="block truncate text-[#080d36]">{nombreDe(elegido)}</b>{elegido.puesto ? <span className={`block truncate ${grande ? "text-[#4B5563]" : "text-xs text-slate-500"}`}>{elegido.puesto}</span> : null}</span>
          <button type="button" className={`shrink-0 rounded-lg px-2 font-semibold text-brand hover:bg-blue-50 ${grande ? "min-h-12 px-3" : "py-1 text-xs"}`} onClick={() => { setAbierto(true); setActivo(0); }}>Cambiar</button>
        </div>
      ) : (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id={id} role="combobox" aria-expanded={abierto} aria-controls={`${id}-lista`} aria-autocomplete="list" autoComplete="off"
            aria-activedescendant={abierto && filtrados[activo] ? `${id}-${filtrados[activo].id_empleado}` : undefined}
            required={requerido && !value} placeholder={data ? `Escribe el nombre (${empleados.length} personas)` : "Cargando personas…"}
            className={`w-full rounded-xl border border-slate-300 bg-white pl-9 pr-9 focus:border-brand focus:outline-none ${grande ? "min-h-12 text-[17px] lg:text-[16px]" : "min-h-11 text-base"}`}
            value={texto} onChange={(e) => { setTexto(e.target.value); setAbierto(true); setActivo(0); }}
            onFocus={() => setAbierto(true)} onBlur={() => setTimeout(() => setAbierto(false), 150)} onKeyDown={teclas}
          />
          {texto ? <button type="button" aria-label="Borrar búsqueda" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700" onClick={() => setTexto("")}><X className="size-4" /></button> : null}
          {abierto ? (
            <ul ref={lista} id={`${id}-lista`} role="listbox" className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
              {error ? <li className="px-3 py-2 text-red-700">No se pudo cargar la lista de personas.</li> : null}
              {data && filtrados.length === 0 ? <li className="px-3 py-2 text-slate-500">Nadie coincide con «{texto}».</li> : null}
              {filtrados.map((e, i) => (
                <li key={e.id_empleado} id={`${id}-${e.id_empleado}`} role="option" aria-selected={i === activo}
                  onMouseDown={(ev) => { ev.preventDefault(); elegir(e); }} onMouseEnter={() => setActivo(i)}
                  className={`cursor-pointer px-3 py-2 ${i === activo ? "bg-blue-50" : ""}`}>
                  <span className="block font-semibold text-[#080d36]">{nombreDe(e)}</span>
                  {e.puesto || e.departamento ? <span className="block text-xs text-slate-500">{[e.puesto, e.departamento].filter(Boolean).join(" · ")}</span> : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  );
}
