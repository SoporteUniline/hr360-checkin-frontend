"use client";

import { EncabezadoFicha } from "@/components/ficha/estandar/Ficha";

/**
 * Encabezado de un formulario a página completa (01/12/2026, estándar de editar; docs/estandar-editar.md). Es el
 * EncabezadoFicha de la ficha (src/components/ficha/estandar/Ficha.jsx) con los márgenes de PaginaFormulario:
 *   «← Empleados / Ana López»  ·  título «Editar empleado»  ·  subtítulo  ·  acciones a la derecha (BotonTexto) y «⋯».
 * Al crear: «← Empleados / Nuevo» y título «Empleado nuevo».
 *
 * Props: las de EncabezadoFicha (volver { href, texto }, migas, titulo, subtitulo, estado { tono, texto }, acciones,
 * menu, iniciales, foto, children) y className. Deja data-encabezado-formulario para las pruebas.
 */
export default function EncabezadoFormulario({ className = "", ...props }) {
  return (
    <div data-encabezado-formulario className={`px-4 pt-5 lg:px-10 lg:pt-6 ${className}`}>
      <EncabezadoFicha {...props} />
    </div>
  );
}
