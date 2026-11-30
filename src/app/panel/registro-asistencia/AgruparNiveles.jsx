"use client";

// (30/11/2026) «Agrupar por niveles» de Asistencias › Registros: el usuario arma un orden de hasta 3 niveles (p. ej.
// Año → Empleado → Tipo de registro), los sube, baja o quita con botones (teclado incluido: el foco sigue al nivel que
// se movió) y «Sin agrupar» los limpia. En escritorio vive en un menú bajo el botón «Agrupar»; en celular, en una hoja
// inferior. Las reglas (campos, árbol, orden, %) están en src/lib/asistencia/agruparNiveles.mjs.
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Layers, Plus, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import {
  MAX_NIVELES, agregarNivel, camposDisponibles, etiquetaCampo, moverNivel, quitarNivel,
} from "@/lib/asistencia/agruparNiveles.mjs";

/** «Año › Empleado › Tipo de registro» o «Sin agrupar». */
export const resumenNiveles = (niveles) => (niveles?.length ? niveles.map(etiquetaCampo).join(" › ") : "Sin agrupar");

const BOTON_ICONO = "inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 max-lg:size-11";

/** La lista de niveles elegidos y los campos para agregar. Sirve igual en el menú de escritorio y en la hoja del celular. */
export function SelectorNiveles({ niveles = [], onChange, esHoy = false }) {
  const disponibles = camposDisponibles(niveles, { esHoy });
  const lleno = niveles.length >= MAX_NIVELES;
  // Tras subir o bajar, el foco se queda en el mismo botón del nivel que se movió (o en el vecino si ya no se puede).
  const [foco, setFoco] = useState(null);
  const refs = useRef(new Map());
  useEffect(() => {
    if (!foco) return;
    const el = refs.current.get(`${foco.clave}:${foco.accion}`);
    if (el && !el.disabled) el.focus();
    else refs.current.get(`${foco.clave}:${foco.accion === "subir" ? "bajar" : "subir"}`)?.focus();
    setFoco(null);
  }, [foco]);
  const registrar = (clave, accion) => (el) => {
    if (el) refs.current.set(`${clave}:${accion}`, el);
    else refs.current.delete(`${clave}:${accion}`);
  };

  return (
    <div className="space-y-4" data-selector-niveles>
      <div>
        <p className="text-[15px] font-semibold text-slate-900">Agrupar por niveles</p>
        <p className="mt-0.5 text-[14px] leading-snug text-slate-600">
          Elige hasta {MAX_NIVELES}, en orden: primero el grupo grande y luego los de adentro.
        </p>
      </div>

      {niveles.length ? (
        <ol aria-label="Niveles de agrupación" className="space-y-2">
          {niveles.map((clave, i) => {
            const nombre = etiquetaCampo(clave);
            return (
              <li key={clave} data-nivel-item={clave}
                className="flex min-h-12 items-center gap-2 rounded-2xl border border-slate-200 bg-white py-1.5 pl-3 pr-1.5">
                <span aria-hidden="true"
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[14px] font-semibold text-slate-700">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 text-[15px] font-semibold text-slate-900">
                  <span className="sr-only">Nivel {i + 1}: </span>{nombre}
                </span>
                <button type="button" ref={registrar(clave, "subir")} className={BOTON_ICONO} disabled={i === 0}
                  aria-label={`Subir ${nombre}`} title="Subir"
                  onClick={() => { onChange(moverNivel(niveles, i, -1)); setFoco({ clave, accion: "subir" }); }}>
                  <ChevronUp className="size-4" aria-hidden="true" />
                </button>
                <button type="button" ref={registrar(clave, "bajar")} className={BOTON_ICONO} disabled={i === niveles.length - 1}
                  aria-label={`Bajar ${nombre}`} title="Bajar"
                  onClick={() => { onChange(moverNivel(niveles, i, 1)); setFoco({ clave, accion: "bajar" }); }}>
                  <ChevronDown className="size-4" aria-hidden="true" />
                </button>
                <button type="button" className={BOTON_ICONO} aria-label={`Quitar ${nombre}`} title="Quitar"
                  onClick={() => onChange(quitarNivel(niveles, i))}>
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-300 px-3 py-3 text-[14px] text-slate-600">
          Sin agrupar: la tabla muestra todos los registros juntos.
        </p>
      )}

      <div>
        <p className="text-[14px] font-semibold text-slate-700">
          {lleno ? `Ya tienes ${MAX_NIVELES} niveles: quita uno para agregar otro.` : niveles.length ? "Agregar otro nivel" : "Agregar el primer nivel"}
        </p>
        {!lleno ? (
          <div role="group" aria-label="Campos para agrupar" className="mt-2 flex flex-wrap gap-2">
            {disponibles.map((c) => (
              <button key={c.clave} type="button" data-agregar-nivel={c.clave}
                onClick={() => onChange(agregarNivel(niveles, c.clave))}
                className="inline-flex min-h-10 items-center gap-1 rounded-full border border-slate-300 bg-white px-3.5 text-[14px] font-semibold text-slate-700 hover:border-brand hover:text-brand max-lg:min-h-11">
                <Plus className="size-4" aria-hidden="true" />
                {c.etiqueta}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <p className="sr-only" aria-live="polite">{`Agrupado: ${resumenNiveles(niveles)}`}</p>

      {niveles.length ? (
        <Button type="button" variant="outline" className="w-full" onClick={() => onChange([])}>
          Sin agrupar
        </Button>
      ) : null}
    </div>
  );
}

/** Escritorio: botón «Agrupar» con el resumen y el selector en un menú. */
export function BotonAgruparNiveles({ niveles, onChange, esHoy }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" data-agrupar-boton
          className="max-w-[420px] rounded-xl border-gray-200 font-semibold text-gray-700">
          <Layers className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <span className="truncate">{niveles?.length ? `Agrupar: ${resumenNiveles(niveles)}` : "Agrupar"}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[400px] rounded-2xl p-4" aria-label="Agrupar por niveles">
        <SelectorNiveles niveles={niveles ?? []} onChange={onChange} esHoy={esHoy} />
      </PopoverContent>
    </Popover>
  );
}

/** Celular: hoja inferior con el mismo selector (no se cierra al tocar afuera; sí con la X, Esc o «Ver resultados»). */
export function HojaAgruparNiveles({ open, onOpenChange, niveles, onChange, esHoy = false }) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="flex max-h-[92vh] flex-col rounded-t-3xl bg-white" data-hoja-agrupar>
        <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-gray-300" />
        <div className="flex shrink-0 items-start gap-3 border-b border-gray-100 px-5 pb-3 pt-4">
          <div className="mr-auto min-w-0">
            <DrawerTitle className="text-xl font-bold text-gray-900">Agrupar</DrawerTitle>
            <DrawerDescription className="mt-1 text-[15px] text-gray-600">{resumenNiveles(niveles)}</DrawerDescription>
          </div>
          <button type="button" aria-label="Cerrar agrupar" onClick={() => onOpenChange(false)}
            className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-600">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <SelectorNiveles niveles={niveles ?? []} onChange={onChange} esHoy={esHoy} />
        </div>
        <div className="shrink-0 border-t border-gray-100 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <Button type="button" className="w-full" onClick={() => onOpenChange(false)}>Ver resultados</Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

/** Encima de la tabla agrupada: plegar todo, ver hasta un nivel o desplegar todo. */
export function BarraPlegado({ niveles, onPlegarHasta, onDesplegar, className = "" }) {
  if (!niveles?.length) return null;
  const chip = "inline-flex min-h-9 items-center rounded-full border border-slate-300 bg-white px-3 text-[14px] font-semibold text-slate-700 hover:border-brand hover:text-brand max-lg:min-h-11";
  return (
    <div role="group" aria-label="Plegar grupos" data-barra-plegado className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="text-[14px] text-slate-600">Ver:</span>
      <button type="button" className={chip} onClick={() => onPlegarHasta(0)}>Plegar todo</button>
      {niveles.slice(1).map((c, i) => (
        <button key={c} type="button" className={chip} onClick={() => onPlegarHasta(i + 1)}>Hasta {etiquetaCampo(c)}</button>
      ))}
      <button type="button" className={chip} onClick={onDesplegar}>Desplegar todo</button>
    </div>
  );
}
