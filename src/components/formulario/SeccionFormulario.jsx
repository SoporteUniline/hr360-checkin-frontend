import { useId } from "react";
import { cn } from "@/lib/utils";
import TarjetaAdamia, { CajaBlanca } from "./TarjetaAdamia";

const COLUMNAS = {
  1: "grid-cols-1",
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
};
// «auto»: la grilla se acomoda sola al ANCHO DEL CONTENEDOR (container queries), no al de la pantalla (con índice o
// resumen a los lados el formulario es más angosto). (01/12/2026, estándar de editar: 2–3 columnas en escritorio, 1 en
// celular) 1 columna hasta 26rem (416 px), 2 hasta 42rem (672 px) y 3 desde ahí; con maxColumnas={4}, 4 desde 60rem.
const AUTO = {
  2: "grid-cols-1 @[26rem]:grid-cols-2",
  3: "grid-cols-1 @[26rem]:grid-cols-2 @[42rem]:grid-cols-3",
  4: "grid-cols-1 @[26rem]:grid-cols-2 @[42rem]:grid-cols-3 @[60rem]:grid-cols-4",
};
/** Para un campo largo (CLABE, dirección) dentro de columnas="auto": ocupa 2 columnas cuando hay 2 o más. */
export const CAMPO_ANCHO = "@[26rem]:col-span-2";
export const RENGLON_COMPLETO = "col-span-full";

/**
 * Sección de un formulario. (01/12/2026, estándar de editar; docs/estandar-editar.md) Sección PLANA, como SeccionFicha
 * de la ficha: sin tarjeta gris, sin caja blanca adentro, sin ícono; título de 15 px en negrita, descripción de 13 px
 * slate-700 y, debajo, la grilla de campos (1 columna en celular, 2–3 en escritorio). Entre dos secciones seguidas, una
 * línea fina (TarjetaAdamia, que la dibuja).
 *
 * Props:
 *   titulo       texto del h2 (obligatorio).
 *   descripcion  una línea gris debajo del título (opcional).
 *   icono        se acepta para no romper; ya no se dibuja.
 *   accion       algo a la derecha del título (p. ej. un enlace) (opcional).
 *   columnas     1, 2 (por defecto), 3 o "auto". Con "auto" la grilla se acomoda sola al ancho del contenedor:
 *                1 columna hasta 416 px, 2 hasta 672 y 3 desde ahí. Con 1, 2 o 3 es fija en escritorio y en celular 1.
 *   maxColumnas  con "auto": 2, 3 (por omisión) o 4.
 *   id           ancla de la sección (para irASeccion: id={anclaSeccion("sueldo")}).
 *   className    clases extra para la grilla de adentro.
 *   franja       ya no se dibuja; se acepta para no romper.
 * Un campo largo usa CAMPO_ANCHO (2 columnas) y un aviso que va a lo ancho, RENGLON_COMPLETO.
 *
 * Ejemplo:
 *   <SeccionFormulario titulo="Forma de pago" descripcion="A dónde se le deposita." columnas="auto">
 *     <CampoFormulario id="banco" etiqueta="Banco">{(p) => <input {...p} />}</CampoFormulario>
 *     <CampoFormulario id="clabe" etiqueta="CLABE" className={CAMPO_ANCHO}>{(p) => <input {...p} />}</CampoFormulario>
 *   </SeccionFormulario>
 */
export default function SeccionFormulario({ titulo, descripcion = null, icono = null, accion = null, columnas = 2, maxColumnas = 3, franja = null, className = "", children, ...resto }) {
  const id = useId();
  const auto = columnas === "auto";
  const grilla = auto ? AUTO[maxColumnas] ?? AUTO[3] : COLUMNAS[columnas] ?? COLUMNAS[2];
  return (
    <TarjetaAdamia data-seccion-formulario data-columnas={columnas} idTitulo={id} titulo={titulo} subtitulo={descripcion} accion={accion}
      className="scroll-mt-20 min-[75rem]:scroll-mt-4" {...resto}>
      <CajaBlanca className={cn(auto && "@container")}>
        <div className={cn("grid gap-x-5 gap-y-4", grilla, className)}>{children}</div>
      </CajaBlanca>
    </TarjetaAdamia>
  );
}
