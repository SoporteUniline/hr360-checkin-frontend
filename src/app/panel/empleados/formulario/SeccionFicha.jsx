import { useId } from "react";
import TarjetaAdamia, { CajaBlanca } from "@/components/formulario/TarjetaAdamia";
import { cn } from "@/lib/utils";

/**
 * Sección de una pestaña del formulario del empleado. (01/12/2026, estándar de editar; docs/estandar-editar.md) El mismo
 * marco que SeccionFormulario: sección PLANA (sin tarjeta gris ni caja blanca, sin ícono), título de 15 px en negrita,
 * subtítulo de 13 px y una línea fina entre secciones. Los campos de adentro siguen siendo los de siempre
 * (react-hook-form); solo cambia el marco. `icono` se acepta y ya no se dibuja.
 *   <SeccionFicha titulo="Información personal" subtitulo="Cómo se llama y cómo localizarla" icono={User}>…campos…</SeccionFicha>
 * `accion`: algo a la derecha del título (p. ej. «Agregar contacto»). `cuerpo`: clases de la caja blanca.
 */
export default function SeccionFicha({ titulo, subtitulo = null, icono = null, accion = null, className = "", cuerpo = "", children, ...resto }) {
  const id = useId();
  return (
    <TarjetaAdamia idTitulo={id} titulo={titulo} subtitulo={subtitulo} icono={icono} accion={accion} className={className} data-seccion-ficha {...resto}>
      <CajaBlanca className={cn("@container", cuerpo)}>{children}</CajaBlanca>
    </TarjetaAdamia>
  );
}
