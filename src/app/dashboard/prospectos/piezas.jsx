"use client";

// Piezas compartidas de Ventas (prospectos y partners). (05/12/2026, estándar del panel: docs/estandar-listas.md,
// estandar-fichas.md y estandar-editar.md) Antes tenían clases propias (campos y botones de 48 px, letra de 16 px y
// colores escritos a mano); ahora usan las piezas del panel: etiquetas de 12 px (`etiqueta()`), filtros de 36 px y
// letra de 13 px, y las ventanas con VentanaChica (la base de diálogos del panel).
import { useState } from "react";
import { CampoFormulario, CLASE_TEXTO_LARGO_LINEA, VentanaChica } from "@/components/formulario";
import { etiqueta as clasesEtiqueta } from "@/components/tabla/estandar/estilos";
import { ETAPAS, NOMBRE_ETAPA, TONO_ETAPA } from "@/lib/ventas/reglas.mjs";

// Filtros de la fila de filtros (mismo alto y radio que los de Asistencias): select nativo de 36 px y 13 px (16 px en
// celular, para que iOS no acerque la pantalla al tocarlo).
// En celular van dos por renglón; en escritorio, 128 px cada uno para que la fila de filtros quepa en un renglón.
export const SELECT_NATIVO = "h-9 w-[calc(50%-5px)] min-w-0 truncate rounded-xl border border-slate-200 bg-white pl-3 pr-7 text-[16px] font-semibold text-slate-700 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:w-[128px] lg:text-[13px]";
// Select compacto de 32 px (tarjeta del tablero).
export const SELECT_CHICO = "h-8 min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-[16px] text-slate-700 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 lg:text-[13px]";
// Enlace de texto azul de 13 px.
export const ENLACE = "font-semibold text-brand hover:underline";

const TONO = { partner: "violeta" };
/** Etiqueta de estado (píldora de 12 px de las tablas). tono: exito | aviso | error | info | neutro | violeta | partner. */
// El texto va en su propio <span> para que un tope de ancho (className="max-w-[…]") lo corte con «…».
export function Etiqueta({ tono = "neutro", children, className = "", ...resto }) {
  return <span data-chico className={`${clasesEtiqueta(TONO[tono] ?? tono)} ${className}`} {...resto}><span className="min-w-0 truncate">{children}</span></span>;
}
export const EtiquetaEtapa = ({ etapa, className = "" }) => {
  const texto = NOMBRE_ETAPA[etapa] ?? "Nuevo";
  return <Etiqueta tono={TONO_ETAPA[etapa] ?? "neutro"} className={className} title={texto}>{texto}</Etiqueta>;
};
export const tonoOrigen = (p) => (p?.canal === "partner" ? "partner" : "info");

/** «1 dic 2026» (sin la hora). */
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export function fechaDia(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v ?? ""));
  return m ? `${Number(m[3])} ${MESES[Number(m[2]) - 1]} ${m[1]}` : "—";
}

const nombreDe = (p) => p?.empresa || p?.nombre || "este prospecto";

/**
 * Ventana para mover de etapa cuando el cambio pide algo: «motivo» (Perdido, obligatorio) o «monto» (Ganado con
 * comisión de porcentaje). onConfirmar({ motivo_perdido } | { monto_mensual }). Con VentanaChica (Esc o Cancelar la cierran).
 */
export function VentanaEtapa({ prospecto, etapa, pide, onCancelar, onConfirmar, enviando, error }) {
  const [valor, setValor] = useState("");
  const enviar = () => onConfirmar(pide === "motivo" ? { motivo_perdido: valor } : { monto_mensual: valor });
  return (
    <VentanaChica abierta alCambiar={(v) => { if (!v) onCancelar(); }} titulo={`Mover «${nombreDe(prospecto)}» a ${NOMBRE_ETAPA[etapa]}`}
      alGuardar={enviar} guardando={enviando} textoGuardar={`Mover a ${NOMBRE_ETAPA[etapa]}`}>
      {pide === "motivo" ? (
        <CampoFormulario id="motivo-perdido" etiqueta="¿Por qué se perdió? (obligatorio)" error={error || null}>
          {(p) => <textarea {...p} className={`${p.className} ${CLASE_TEXTO_LARGO_LINEA}`} autoFocus maxLength={300} value={valor} onChange={(e) => setValor(e.target.value)} placeholder="Ej. Se fue con otro proveedor, no tiene presupuesto…" />}
        </CampoFormulario>
      ) : (
        <CampoFormulario id="monto-mensual" etiqueta="Mensualidad del plan (MXN)" error={error || null} ayuda="Con ella se calcula la comisión del partner.">
          {(p) => <input {...p} autoFocus inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="1800" />}
        </CampoFormulario>
      )}
    </VentanaChica>
  );
}

/** «Mover de etapa…» desde el menú «⋯» de la lista: elige la etapa y sigue el mismo camino que el tablero (mover()). */
export function VentanaMover({ prospecto, onCancelar, onMover }) {
  const [etapa, setEtapa] = useState("");
  return (
    <VentanaChica abierta alCambiar={(v) => { if (!v) onCancelar(); }} titulo={`Mover «${nombreDe(prospecto)}» de etapa`}
      descripcion={`Ahora está en ${NOMBRE_ETAPA[prospecto?.etapa] ?? "Nuevo"}.`} textoGuardar="Mover" deshabilitado={!etapa}
      alGuardar={() => { onCancelar(); onMover(prospecto, etapa); }}>
      <CampoFormulario id="mover-etapa" etiqueta="Nueva etapa">
        {(p) => (
          <select {...p} autoFocus value={etapa} onChange={(e) => setEtapa(e.target.value)}>
            <option value="">Elige la etapa</option>
            {ETAPAS.filter((e) => e.clave !== prospecto?.etapa).map((e) => <option key={e.clave} value={e.clave}>{e.nombre}</option>)}
          </select>
        )}
      </CampoFormulario>
    </VentanaChica>
  );
}

/** «Marcar No contactar»: el motivo es opcional (antes era window.prompt). onConfirmar(motivo). */
export function VentanaNoContactar({ prospecto, onCancelar, onConfirmar, enviando = false }) {
  const [motivo, setMotivo] = useState("");
  return (
    <VentanaChica abierta alCambiar={(v) => { if (!v) onCancelar(); }} titulo={`Marcar «No contactar» a «${nombreDe(prospecto)}»`}
      descripcion="Deja de salir en Hoy y en los seguimientos. Puedes quitar la marca después." textoGuardar="Marcar «No contactar»"
      guardando={enviando} alGuardar={() => onConfirmar(motivo)}>
      <CampoFormulario id="no-contactar-motivo" etiqueta="¿Por qué no hay que contactarlo? (opcional)">
        {(p) => <textarea {...p} className={`${p.className} ${CLASE_TEXTO_LARGO_LINEA}`} autoFocus maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} />}
      </CampoFormulario>
    </VentanaChica>
  );
}
