"use client";
// Piezas del redactor de comunicados con el estándar de editar ADAMIA (01/12/2026, docs/estandar-editar.md): 13 px,
// casillas de 16 px y controles de 36 px. Son copias locales de Interruptor (comun.jsx) y de las opciones del redactor:
// comun.jsx lo comparte Mi espacio (lado del empleado, con objetivos de 44 px) y no se toca.
// (01/12/2026, homologación, parte 3) Sin cajas: radios, interruptores y canales son renglones planos (etiqueta negra
// de 13 px y ayuda slate-700 de 12.5 px), sin recuadro alrededor.

/** Interruptor accesible (checkbox con apariencia de switch), 13 px. */
export function Interruptor({ id, checked, onChange, etiqueta, descripcion, disabled = false }) {
  return (
    <label htmlFor={id} className={`flex min-h-9 cursor-pointer items-start gap-3 py-1 ${disabled ? "cursor-not-allowed opacity-60" : ""}`}>
      <input id={id} type="checkbox" className="peer sr-only" checked={Boolean(checked)} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden="true" className="relative mt-0.5 h-5 w-9 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-[#2563eb] peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-[#2563eb] peer-focus-visible:ring-offset-2" />
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-slate-900">{etiqueta}</span>
        {descripcion ? <span data-chico className="block text-[12.5px] text-slate-700">{descripcion}</span> : null}
      </span>
    </label>
  );
}

/** Opción de un grupo de radios (renglón plano: el radio, el título y la descripción opcional; sin recuadro). */
export function Radio({ name, value, actual, alCambiar, titulo, descripcion }) {
  const id = `${name}-${value}`;
  return (
    <label htmlFor={id} className="flex min-h-9 cursor-pointer items-start gap-3 py-1" data-opcion={value} data-elegida={actual === value ? "si" : undefined}>
      <input id={id} type="radio" name={name} value={value} checked={actual === value} onChange={() => alCambiar(value)} className="mt-0.5 size-4 shrink-0 accent-[#2563eb]" />
      <span className="min-w-0"><span className="block text-[13px] font-semibold text-slate-900">{titulo}</span>{descripcion ? <span data-chico className="block text-[12.5px] text-slate-700">{descripcion}</span> : null}</span>
    </label>
  );
}

/** Renglón de un canal (casilla + nombre + detalle debajo), plano. */
export function Canal({ id, etiqueta, detalle, checked, onChange, disabled, fijo }) {
  return (
    <label htmlFor={id} className={`flex min-h-9 items-start gap-3 py-1 ${disabled ? "opacity-60" : "cursor-pointer"}`}>
      <input id={id} type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[#2563eb]" checked={checked} disabled={disabled || fijo} onChange={(e) => onChange?.(e.target.checked)} />
      <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold text-slate-900">{etiqueta}</span>
        {detalle ? <span data-chico className="block text-[12.5px] text-slate-700">{detalle}</span> : null}</span>
    </label>
  );
}
