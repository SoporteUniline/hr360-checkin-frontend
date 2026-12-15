import { cn } from "@/lib/utils";
import { etiqueta } from "@/components/tabla/estandar/estilos";

/**
 * Etiqueta de estado (28/11/2026, mockup aprobado; docs/sistema-diseno.md). El color SOLO dice estado:
 *   exito  verde  · correcto, vigente, aprobado        aviso  ámbar · por vencer, pendiente de algo
 *   error  rojo   · vencido, rechazado, con problema   info   azul  · en proceso, en revisión
 *   neutro gris   · borrador, sin estado
 *
 * (01/12/2026, estándar de listas, fichas y editar) Es la misma píldora de 12 px de las tablas y fichas: `etiqueta(tono)`
 * de src/components/tabla/estandar/estilos.js.
 *
 * Props: tono ("exito" | "aviso" | "error" | "info" | "neutro"), children o texto (lo que dice), className.
 * Ejemplo: <EtiquetaEstado tono="aviso">Por vencer</EtiquetaEstado>
 */
export default function EtiquetaEstado({ tono = "neutro", texto = null, children, className = "", ...resto }) {
  return (
    <span data-chico data-estado={tono} className={cn(etiqueta(tono), className)} {...resto}>
      {children ?? texto}
    </span>
  );
}
