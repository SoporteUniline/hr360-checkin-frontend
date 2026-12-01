"use client";
// Piezas del redactor de comunicados con el estándar de editar ADAMIA (01/12/2026, docs/estandar-editar.md): 13 px,
// casillas de 16 px y controles de 36 px. Son copias locales de Interruptor (comun.jsx) y de las opciones del redactor:
// comun.jsx lo comparte Mi espacio (lado del empleado, con objetivos de 44 px) y no se toca.

/** Interruptor accesible (checkbox con apariencia de switch), 13 px. */
export function Interruptor({ id, checked, onChange, etiqueta, descripcion, disabled = false }) {
  return (
    <label htmlFor={id} className={`flex min-h-9 cursor-pointer items-start gap-3 py-1 ${disabled ? "cursor-not-allowed opacity-60" : ""}`}>
      <input id={id} type="checkbox" className="peer sr-only" checked={Boolean(checked)} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden="true" className="relative mt-0.5 h-5 w-9 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-[#2563eb] peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-[#2563eb] peer-focus-visible:ring-offset-2" />
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-slate-800">{etiqueta}</span>
        {descripcion ? <span className="block text-[13px] text-slate-500">{descripcion}</span> : null}
      </span>
    </label>
  );
}

/** Opción de un grupo de radios (recuadro con título y descripción opcional). */
export function Radio({ name, value, actual, alCambiar, titulo, descripcion }) {
  const id = `${name}-${value}`;
  return (
    <label htmlFor={id} className={`flex min-h-9 cursor-pointer items-start gap-3 rounded-xl border px-3 py-2 ${actual === value ? "border-[#2563eb] bg-blue-50/60" : "border-slate-200 bg-white"}`}>
      <input id={id} type="radio" name={name} value={value} checked={actual === value} onChange={() => alCambiar(value)} className="mt-0.5 size-4 accent-[#2563eb]" />
      <span className="min-w-0"><span className="block text-[13px] font-semibold text-slate-900">{titulo}</span>{descripcion ? <span className="block text-[13px] text-slate-500">{descripcion}</span> : null}</span>
    </label>
  );
}

/** Renglón de un canal (casilla + nombre + detalle a la derecha). */
export function Canal({ id, etiqueta, detalle, checked, onChange, disabled, fijo }) {
  return (
    <label htmlFor={id} className={`flex min-h-10 items-center gap-3 border-t border-slate-100 py-2 first:border-t-0 ${disabled ? "opacity-60" : "cursor-pointer"}`}>
      <input id={id} type="checkbox" className="size-4 accent-[#2563eb]" checked={checked} disabled={disabled || fijo} onChange={(e) => onChange?.(e.target.checked)} />
      <span className="min-w-0 flex-1 text-[13px] font-semibold text-slate-800">{etiqueta}</span>
      {detalle ? <span className="text-[13px] text-slate-500">{detalle}</span> : null}
    </label>
  );
}
