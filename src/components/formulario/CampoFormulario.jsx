"use client";

import { createContext, useContext } from "react";
import { cn } from "@/lib/utils";
import { AVISO, AYUDA, CAMPO, CONTROL, CONTROL_AVISO, CONTROL_ERROR, ERROR, ETIQUETA, TEXTO_LARGO } from "./estandar";

/**
 * Clases del control de un campo (input, select o textarea). (01/12/2026, estándar de editar; docs/estandar-editar.md)
 * Campo de 36 px, letra de 13 px (16 en celular para que iOS no acerque la pantalla), borde slate-200, radio 12
 * (rounded-xl) y anillo azul al enfocar. Con error: borde rojo. Úsalas si armas el control tú.
 */
export const CLASE_CONTROL = CONTROL;
export const CLASE_CONTROL_ERROR = CONTROL_ERROR;

/**
 * (28/11/2026, pedido del dueño en el contrato: «no quiero que pongas cuadro envolviendo los valores, solo línea abajo,
 * del tamaño del texto») Campo EN LÍNEA: sin caja, solo una línea gris de 1 px abajo (#D1D5DB), fondo transparente, sin
 * radio ni relleno a los lados (el valor queda alineado con la etiqueta). 40 px de alto en escritorio y 48 en celular
 * (h-campo-linea), letra de 16 / 18 px. Al enfocar la línea pasa a azul de 2 px; con error, a rojo de 2 px. El segundo
 * píxel es una sombra interior: así el campo no brinca al enfocarlo.
 * (01/12/2026, maqueta «versión A» aprobada por el dueño) Es OTRA VEZ la variante de los formularios en página
 * (PaginaFormulario y VentanaChica la ponen por omisión); la caja (CLASE_CONTROL) queda para quien la pida.
 */
// (01/12/2026, cambio del dueño) ES la variante del estándar de editar: PaginaFormulario y VentanaChica la ponen por
// omisión. Dentro de ellos los tokens la dejan en 36 px, 13 px (16 en celular) y línea #cbd5e1 (--adamia-linea-campo);
// relleno de 2 px a los lados.
export const CLASE_CONTROL_LINEA =
  "block w-full min-w-0 h-campo-linea rounded-none border-0 border-b border-[var(--adamia-linea-campo,var(--adamia-borde-campo))] bg-transparent px-0.5 text-campo text-texto placeholder:text-texto-deshabilitado focus:border-brand focus:shadow-[inset_0_-1px_0_0_var(--adamia-blue)] focus:outline-none disabled:cursor-not-allowed disabled:border-dashed disabled:text-texto-secundario";
export const CLASE_CONTROL_LINEA_ERROR =
  "border-peligro shadow-[inset_0_-1px_0_0_var(--adamia-peligro)] focus:border-peligro focus:shadow-[inset_0_-1px_0_0_var(--adamia-peligro)]";
// (28/11/2026, estilo ADAMIA) Campo que hay que REVISAR (no es error: se puede guardar), p. ej. vacaciones por debajo de
// la ley o un horario distinto al del turno: línea (o borde) ámbar de 2 px y el mensaje ámbar debajo.
export const CLASE_CONTROL_LINEA_AVISO =
  "border-revisar shadow-[inset_0_-1px_0_0_var(--adamia-revisar)] focus:border-revisar focus:shadow-[inset_0_-1px_0_0_var(--adamia-revisar)]";
export const CLASE_CONTROL_AVISO = CONTROL_AVISO;
/** Para <textarea>: crece con el texto. */
export const CLASE_TEXTO_LARGO = TEXTO_LARGO;
/** Para <textarea> en línea: empieza de un renglón (como los demás campos) y crece con lo que se escribe. */
export const CLASE_TEXTO_LARGO_LINEA = "h-auto min-h-campo-linea max-h-60 resize-none py-2 leading-normal [field-sizing:content]";

/**
 * Clases de un control. variante: "caja" (el campo de siempre) o "linea" (solo línea abajo). aviso: true para el ámbar
 * de «revisar» (el error gana si hay los dos).
 */
export const claseControl = (error = null, extra = "", variante = "caja", aviso = false) =>
  variante === "linea"
    ? cn(CLASE_CONTROL_LINEA, error ? CLASE_CONTROL_LINEA_ERROR : aviso ? CLASE_CONTROL_LINEA_AVISO : "", extra)
    : cn(CLASE_CONTROL, error ? CLASE_CONTROL_ERROR : aviso ? CLASE_CONTROL_AVISO : "", extra);

// Variante de los campos de todo un formulario (para no repetirla en cada campo). (01/12/2026, estándar de editar;
// docs/estandar-editar.md) PaginaFormulario y VentanaChica ponen «linea» por omisión; fuera de ellos, «caja».
const VarianteCampo = createContext("caja");
/** <EstiloCampos variante="linea">…</EstiloCampos>: todos los CampoFormulario (y Dato) de adentro toman esa variante. */
export function EstiloCampos({ variante = "caja", children }) {
  return <VarianteCampo.Provider value={variante}>{children}</VarianteCampo.Provider>;
}
/** La variante de los campos donde se está pintando ("caja" o "linea"). */
export const useVarianteCampo = () => useContext(VarianteCampo);

/**
 * Campo de formulario (01/12/2026, estándar de editar; docs/estandar-editar.md): etiqueta arriba (13 px en negritas slate-900, ligada
 * con htmlFor/id), el control de 36 px, y abajo la ayuda (12.5 px slate-700) o el error (12.5 px rojo). El error se anuncia al
 * lector de pantalla con aria-describedby y aria-invalid.
 *
 * Props:
 *   id           id del control (obligatorio: liga la etiqueta, la ayuda y el error).
 *   etiqueta     texto de la etiqueta.
 *   obligatorio  agrega el asterisco rojo y aria-required.
 *   ayuda        texto gris debajo (opcional).
 *   error        mensaje de error (opcional). Si hay error, la ayuda no se muestra.
 *   aviso        (28/11/2026) mensaje ÁMBAR de «revisar» (opcional): no impide guardar. Si hay error, gana el error; si
 *                hay aviso, la ayuda no se muestra (el aviso ya explica).
 *   nota         (28/11/2026) un texto chico gris SIEMPRE visible debajo (p. ej. «Tomado de su turno «Matutino»»).
 *   variante     "caja" o "linea" (por omisión, la de <EstiloCampos>, y si no hay, "caja"). El control recibe además
 *                data-variante="linea" para que la lista nativa dibuje su flecha (globals.css).
 *   className    clases del contenedor (p. ej. `md:col-span-2` para ocupar todo el renglón).
 *   children     una FUNCIÓN que recibe las props del control ({ id, className, aria-describedby, aria-invalid,
 *                aria-required, data-variante }) y regresa el control. Así el control queda grande y accesible sin
 *                repetir clases. También acepta un nodo normal (entonces tú pones el id y las clases, p. ej. con claseControl()).
 *
 * Ejemplo:
 *   <CampoFormulario id="ct-puesto" etiqueta="Puesto" obligatorio ayuda="Así aparece en el contrato." error={errorDe("puesto")}>
 *     {(p) => <input {...p} value={puesto} onChange={(e) => setPuesto(e.target.value)} />}
 *   </CampoFormulario>
 */
export default function CampoFormulario({ id, etiqueta, obligatorio = false, ayuda = null, error = null, aviso = null, nota = null, variante = null, className = "", children }) {
  const deFormulario = useVarianteCampo();
  const v = variante ?? deFormulario;
  const linea = v === "linea";
  const idAyuda = `${id}-ayuda`;
  const idError = `${id}-error`;
  const idAviso = `${id}-aviso`;
  const idNota = `${id}-nota`;
  const describe = [error ? idError : aviso ? idAviso : ayuda ? idAyuda : null, nota ? idNota : null].filter(Boolean).join(" ") || undefined;
  const props = {
    id,
    className: claseControl(error, "", v, Boolean(aviso)),
    "aria-describedby": describe,
    "aria-invalid": error ? true : undefined,
    "aria-required": obligatorio || undefined,
    "data-variante": linea ? "linea" : undefined,
  };
  return (
    <div className={cn(CAMPO, className)} data-campo={id}>
      <label htmlFor={id} className={ETIQUETA}>
        {etiqueta}
        {obligatorio ? <span className="text-red-600" aria-hidden="true"> *</span> : null}
      </label>
      {typeof children === "function" ? children(props) : children}
      {error
        ? <p id={idError} data-chico className={ERROR}>{error}</p>
        : aviso ? <p id={idAviso} data-chico data-revisar className={AVISO}>{aviso}</p>
        : ayuda ? <p id={idAyuda} data-chico className={AYUDA}>{ayuda}</p> : null}
      {nota ? <p id={idNota} data-chico data-nota-campo className={AYUDA}>{nota}</p> : null}
    </div>
  );
}
