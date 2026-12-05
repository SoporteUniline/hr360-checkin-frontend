"use client";

// Piezas compartidas de Ventas (prospectos y partners): estilos, etiquetas de etapa y la ventana para cambiar de etapa.
// Letra de 16 px o más, títulos en 700, botones de 48 px con texto y sin degradados (como /dashboard/prospectos).
// Colores de ADAMIA: tinta #0B1033, azul #2C56E8, violeta #5A3CF4 (partners), azul suave #EAEFFF, lavanda #F3F1FF.
import { useEffect, useRef, useState } from "react";
import { NOMBRE_ETAPA, TONO_ETAPA } from "@/lib/ventas/reglas.mjs";

export const CAMPO = "h-12 w-full rounded-xl border border-[#C7CEDD] bg-white px-4 text-base text-[#0B1033] outline-none focus-visible:border-[#2C56E8] focus-visible:ring-[3px] focus-visible:ring-[#2C56E8]/30 aria-[invalid=true]:border-[#DC2626]";
export const AREA = "min-h-24 w-full rounded-xl border border-[#C7CEDD] bg-white px-4 py-3 text-base text-[#0B1033] outline-none focus-visible:border-[#2C56E8] focus-visible:ring-[3px] focus-visible:ring-[#2C56E8]/30";
export const BOTON = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-base font-bold whitespace-nowrap focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2C56E8]/40 disabled:cursor-not-allowed disabled:opacity-60";
export const PRIMARIO = `${BOTON} bg-[#2C56E8] text-white hover:bg-[#1F44C8]`;
export const VIOLETA = `${BOTON} bg-[#5A3CF4] text-white hover:bg-[#4A2FD8]`;
export const SECUNDARIO = `${BOTON} border-2 border-[#C7CEDD] bg-white text-[#0B1033] hover:border-[#2C56E8] hover:text-[#2C56E8]`;
export const TARJETA = "rounded-2xl border border-[#D8DEEB] bg-white";
export const ETIQUETA_CAMPO = "font-bold text-[#0B1033]";

const TONOS = {
  neutro: "bg-[#F1F5F9] text-[#374151]",
  info: "bg-[#EAEFFF] text-[#1F44C8]",
  aviso: "bg-[#FEF3C7] text-[#92400E]",
  exito: "bg-[#DCFCE7] text-[#166534]",
  error: "bg-[#FEE2E2] text-[#991B1B]",
  partner: "bg-[#F3F1FF] text-[#4A2FD8]",
};
export function Etiqueta({ tono = "neutro", children }) {
  return <span data-chico className={`inline-flex shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[15px] font-bold ${TONOS[tono] ?? TONOS.neutro}`}>{children}</span>;
}
export const EtiquetaEtapa = ({ etapa }) => <Etiqueta tono={TONO_ETAPA[etapa] ?? "neutro"}>{NOMBRE_ETAPA[etapa] ?? "Nuevo"}</Etiqueta>;

export function Campo({ etiqueta, error, id, children, ayuda }) {
  return (
    <div className="grid content-start gap-2">
      <label htmlFor={id} className={ETIQUETA_CAMPO}>{etiqueta}</label>
      {children}
      {ayuda && !error ? <p className="text-[#4B5563]">{ayuda}</p> : null}
      {error ? <p id={`${id}-error`} role="alert" className="font-bold text-[#B91C1C]">{error}</p> : null}
    </div>
  );
}

/**
 * Ventana para mover de etapa cuando el cambio pide algo: «motivo» (Perdido, obligatorio) o «monto» (Ganado con
 * comisión de porcentaje). onConfirmar({ motivo_perdido } | { monto_mensual }).
 */
export function VentanaEtapa({ prospecto, etapa, pide, onCancelar, onConfirmar, enviando, error }) {
  const [valor, setValor] = useState("");
  const campo = useRef(null);
  useEffect(() => { campo.current?.focus(); }, []);
  useEffect(() => {
    const esc = (e) => { if (e.key === "Escape") onCancelar(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onCancelar]);
  const nombre = prospecto?.empresa || prospecto?.nombre || "este prospecto";
  const enviar = (e) => {
    e.preventDefault();
    onConfirmar(pide === "motivo" ? { motivo_perdido: valor } : { monto_mensual: valor });
  };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#0B1033]/50 p-4">
      <form role="dialog" aria-modal="true" aria-labelledby="ventana-etapa-titulo" onSubmit={enviar} className={`${TARJETA} grid w-full max-w-lg gap-4 p-6 text-base text-[#0B1033]`}>
        <h2 id="ventana-etapa-titulo" className="text-[1.35rem] font-bold">{`Mover «${nombre}» a ${NOMBRE_ETAPA[etapa]}`}</h2>
        {pide === "motivo" ? (
          <Campo etiqueta="¿Por qué se perdió? (obligatorio)" id="motivo-perdido" error={error}>
            <textarea id="motivo-perdido" ref={campo} className={AREA} maxLength={300} value={valor} onChange={(e) => setValor(e.target.value)} placeholder="Ej. Se fue con otro proveedor, no tiene presupuesto…" />
          </Campo>
        ) : (
          <Campo etiqueta="Mensualidad del plan (MXN)" id="monto-mensual" error={error} ayuda="Con ella se calcula la comisión del partner.">
            <input id="monto-mensual" ref={campo} className={CAMPO} inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="1800" />
          </Campo>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className={SECUNDARIO} onClick={onCancelar}>Cancelar</button>
          <button type="submit" className={PRIMARIO} disabled={enviando}>{enviando ? "Guardando…" : `Mover a ${NOMBRE_ETAPA[etapa]}`}</button>
        </div>
      </form>
    </div>
  );
}
