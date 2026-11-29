import { useId } from "react";
import TarjetaAdamia, { CajaBlanca } from "@/components/formulario/TarjetaAdamia";
import { cn } from "@/lib/utils";

/**
 * Sección de una pestaña de la ficha del empleado, ESTILO ADAMIA (29/11/2026; docs/sistema-diseno.md §0): el mismo marco
 * que SeccionFormulario y SeccionDetalle (tarjeta #F5F6FB de radio 20, ícono en cuadro azul claro de 40 px, título
 * Outfit 20/700 y la caja blanca de radio 14). Los campos de adentro siguen siendo los de siempre (react-hook-form); solo
 * cambia el marco. Antes cada pestaña pintaba su tarjeta blanca con borde y un cuadro azul relleno con el ícono.
 *   <SeccionFicha titulo="Información personal" subtitulo="Cómo se llama y cómo localizarla" icono={User}>…campos…</SeccionFicha>
 * `accion`: algo a la derecha del título (p. ej. «Agregar contacto»). `cuerpo`: clases de la caja blanca.
 */
export default function SeccionFicha({ titulo, subtitulo = null, icono = null, accion = null, className = "", cuerpo = "", children, ...resto }) {
  const id = useId();
  return (
    <TarjetaAdamia idTitulo={id} titulo={titulo} subtitulo={subtitulo} icono={icono} accion={accion} className={className} data-seccion-ficha {...resto}>
      <CajaBlanca className={cn("@container px-4 py-4 lg:px-6 lg:py-5", cuerpo)}>{children}</CajaBlanca>
    </TarjetaAdamia>
  );
}
