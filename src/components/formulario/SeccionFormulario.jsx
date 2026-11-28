import { useId } from "react";
import { cn } from "@/lib/utils";
import TarjetaAdamia, { CajaBlanca } from "./TarjetaAdamia";

const COLUMNAS = {
  1: "grid-cols-1",
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-3",
};
// (28/11/2026, contrato en una sola hoja) «auto»: la grilla se acomoda sola al ANCHO DE LA CAJA BLANCA (container queries),
// no al de la pantalla: con el índice a la izquierda y el resumen a la derecha, a 1366 px el formulario mide ~480 px y
// 3 columnas por ancho de pantalla quedaban de 140 px. 1 columna hasta 26rem (416 px), 2 hasta 42rem (672 px), 3 hasta
// 60rem (960 px) y 4 desde ahí. `maxColumnas` (3) para secciones de 3 o 6 campos, así no queda un hueco a la derecha.
const AUTO = {
  2: "grid-cols-1 @[26rem]:grid-cols-2",
  3: "grid-cols-1 @[26rem]:grid-cols-2 @[42rem]:grid-cols-3",
  4: "grid-cols-1 @[26rem]:grid-cols-2 @[42rem]:grid-cols-3 @[60rem]:grid-cols-4",
};
/** Para un campo largo (CLABE, dirección) dentro de columnas="auto": ocupa 2 columnas cuando hay 2 o más. */
export const CAMPO_ANCHO = "@[26rem]:col-span-2";
export const RENGLON_COMPLETO = "col-span-full";

/**
 * Sección de un formulario, ESTILO ADAMIA (28/11/2026, aprobado por el dueño; docs/sistema-diseno.md §0): tarjeta con
 * fondo #F5F6FB y radio de 20 px, SIN borde; arriba el ícono (cuadro de 40 px azul claro), el título en Outfit de 20 px
 * y 700 y el subtítulo; adentro, una caja blanca de radio 14 con los campos. Es la misma pieza de las vistas de detalle
 * (TarjetaAdamia). SIN fondos de color decorativos: el color se queda para los estados (EtiquetaEstado).
 *
 * Props:
 *   titulo       texto del h2 (obligatorio).
 *   descripcion  una línea gris debajo del título (opcional).
 *   icono        un ícono de lucide (`User`, `Banknote`, `Clock`…) para el cuadro de la izquierda (opcional).
 *   accion       algo a la derecha del título (p. ej. un enlace) (opcional).
 *   columnas     1, 2 (por defecto), 3 o "auto". Con "auto" la grilla se acomoda sola al ancho de la CAJA:
 *                1 columna hasta 416 px, 2 hasta 672, 3 hasta 960 y 4 desde ahí. Con 1, 2 o 3 es fija en escritorio y
 *                en celular siempre 1.
 *   maxColumnas  con "auto": 2, 3 o 4 (por omisión). Úsalo para que una sección de 3 o 6 campos no deje huecos.
 *   id           ancla de la sección (para irASeccion: id={anclaSeccion("sueldo")}).
 *   className    clases extra para la grilla de adentro.
 *   franja       ya no se dibuja (estilo ADAMIA, sin franja gris); se acepta para no romper.
 * Un campo largo usa CAMPO_ANCHO (2 columnas) y un aviso que va a lo ancho, RENGLON_COMPLETO.
 *
 * Ejemplo:
 *   <SeccionFormulario titulo="Forma de pago" descripcion="A dónde se le deposita." icono={Landmark} columnas="auto">
 *     <CampoFormulario id="banco" etiqueta="Banco">{(p) => <input {...p} />}</CampoFormulario>
 *     <CampoFormulario id="clabe" etiqueta="CLABE" className={CAMPO_ANCHO}>{(p) => <input {...p} />}</CampoFormulario>
 *   </SeccionFormulario>
 */
export default function SeccionFormulario({ titulo, descripcion = null, icono = null, accion = null, columnas = 2, maxColumnas = 4, franja = null, className = "", children, ...resto }) {
  const id = useId();
  const auto = columnas === "auto";
  const grilla = auto ? AUTO[maxColumnas] ?? AUTO[4] : COLUMNAS[columnas] ?? COLUMNAS[2];
  return (
    <TarjetaAdamia data-seccion-formulario data-columnas={columnas} idTitulo={id} titulo={titulo} subtitulo={descripcion} icono={icono} accion={accion}
      className="scroll-mt-20 min-[75rem]:scroll-mt-4" {...resto}>
      <CajaBlanca className={cn(auto && "@container")}>
        <div className={cn("grid gap-5 px-4 py-4 lg:gap-x-6 lg:gap-y-5 lg:px-[22px] lg:py-5", grilla, className)}>{children}</div>
      </CajaBlanca>
    </TarjetaAdamia>
  );
}
