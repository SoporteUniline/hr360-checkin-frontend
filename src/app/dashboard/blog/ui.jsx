"use client";

// Piezas compartidas del panel del blog (docs/blog-automatico.md): campos «en línea» del estándar de editar (13 px,
// 36 px, línea abajo; 16 px en celular para que iOS no acerque la pantalla) y `pedir()` con la sesión.
import Cookies from "js-cookie";

export const API = `${process.env.NEXT_PUBLIC_RUTA_BACKEND ?? ""}/checador/blog`;
export const ETIQUETA = "text-[13px] font-semibold text-slate-900";
export const AYUDA = "m-0 text-[12.5px] text-slate-700";
export const ERROR = "m-0 text-[12.5px] font-medium text-red-600";
export const CONTROL = "block h-9 w-full min-w-0 rounded-none border-0 border-b border-slate-300 bg-transparent px-0.5 text-[16px] text-slate-900 placeholder:text-slate-500 focus:border-[#2563eb] focus:shadow-[inset_0_-1px_0_0_#2563eb] focus:outline-none sm:text-[13px] aria-[invalid=true]:border-red-600";
export const TEXTO_LARGO = `${CONTROL} h-auto min-h-9 resize-none py-2 leading-normal [field-sizing:content]`;

export function Campo({ id, etiqueta, ayuda, error, contador, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={`${ETIQUETA} flex items-baseline justify-between gap-2`}>
        <span>{etiqueta}</span>
        {contador ? <span data-chico className={`text-[12px] font-medium tabular-nums ${contador.n > contador.max ? "text-red-600" : "text-slate-500"}`}>{contador.n}/{contador.max}</span> : null}
      </label>
      {children}
      {error ? <p className={ERROR} role="alert">{error}</p> : ayuda ? <p className={AYUDA}>{ayuda}</p> : null}
    </div>
  );
}

/** fetch con la sesión; error legible del servidor (con su código y estado HTTP). */
export async function pedir(ruta, opciones = {}) {
  const r = await fetch(`${API}${ruta}`, {
    ...opciones,
    headers: { Authorization: `Bearer ${Cookies.get("token")}`, ...(opciones.body ? { "content-type": "application/json" } : {}), ...(opciones.headers ?? {}) },
  });
  const cuerpo = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(cuerpo.error || "No se pudo completar la acción."), { estado: r.status, codigo: cuerpo.codigo });
  return cuerpo;
}

/** Dirección pública de una imagen del blog (la sirve el backend). */
export const urlImagen = (ruta) => (ruta ? `${process.env.NEXT_PUBLIC_RUTA_BACKEND ?? ""}${ruta}` : null);
