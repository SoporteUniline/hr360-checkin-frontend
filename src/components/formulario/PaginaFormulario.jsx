import { cn } from "@/lib/utils";
import { EstiloCampos } from "./CampoFormulario";

/**
 * Página de un formulario grande, ESTILO ADAMIA (28/11/2026, aprobado por el dueño; docs/sistema-diseno.md §0): fondo
 * BLANCO de orilla a orilla (como la página principal), el encabezado sin franja arriba, las secciones (tarjetas #F5F6FB)
 * en medio y la barra de acciones pegada abajo. Los campos de adentro van «en línea» (solo una línea abajo) salvo que
 * se pida `campos="caja"`: es el estilo de campo de todo el panel desde el 28/11/2026. Ocupa todo el espacio del panel
 * (anula el relleno de .panel-modules-content de src/app/panel/layout.jsx con -m-5).
 *
 * Props:
 *   encabezado  <EncabezadoPagina completo … /> (y, si va por pestañas, <PestanasPasos …/> justo debajo).
 *   barra       <BarraAccionesFormulario … /> (va fija abajo)
 *   resumen     (28/11/2026, mockup v3) <ResumenFormulario … />: desde 1200 px va en una columna de 320 px a la
 *               derecha; con menos, como bloque plegable debajo del contenido. Opcional.
 *   indice      (28/11/2026, contrato en una sola hoja) <IndiceSecciones … />: desde 1200 px va en una columna de
 *               232 px a la izquierda; con menos, como fila compacta de pastillas arriba, pegada al bajar. Opcional.
 *   ancho       "normal" (por omisión, márgenes de 48 px) o "completo" (mockup v3: márgenes de 32 px y el contenido
 *               ocupa todo el ancho; úsalo con SeccionFormulario columnas="auto").
 *   campos      "linea" (por omisión, estilo ADAMIA) o "caja": la variante de los CampoFormulario de adentro.
 *   children    el contenido: secciones, o <PasosGuiados> con sus secciones.
 *   fondo       ya no cambia nada (siempre blanco); se acepta para no romper.
 *   ...resto    se pasa al contenedor (p. ej. data-vista="formulario-contrato" para las pruebas).
 *
 * Ejemplo:
 *   <PaginaFormulario data-vista="formulario-vacante" ancho="completo"
 *     encabezado={<EncabezadoPagina completo volver={{ href: "/panel/reclutamiento", texto: "Vacantes" }} titulo="Vacante nueva" />}
 *     resumen={<ResumenFormulario filas={[{ etiqueta: "Puesto", valor: puesto }]} faltan={faltan} />}
 *     barra={<BarraAccionesFormulario cancelar={{ onClick: salir }} principal={{ texto: "Guardar", onClick: guardar }} />}>
 *     <SeccionFormulario titulo="Datos de la vacante" columnas="auto">…</SeccionFormulario>
 *   </PaginaFormulario>
 */
export default function PaginaFormulario({ encabezado = null, barra = null, resumen = null, indice = null, ancho = "normal", campos = "linea", fondo = null, children, className = "", ...resto }) {
  const completo = ancho === "completo";
  // Márgenes del mockup «estilo ADAMIA»: 40 px a los lados en escritorio y 22 px entre el encabezado y las secciones.
  const margen = completo ? "px-4 pb-4 pt-4 lg:px-10 lg:pb-6 lg:pt-[22px]" : "px-4 pb-4 pt-4 lg:px-12 lg:pb-8 lg:pt-[22px]";
  return (
    <EstiloCampos variante={campos}>
      <div className={cn("-m-5 flex min-h-[calc(100dvh-4rem)] flex-col bg-white text-cuerpo text-texto", className)} data-ancho={ancho} data-estilo="adamia" {...resto}>
        {encabezado}
        {resumen || indice ? (
          <div className={cn("flex flex-1 flex-col gap-4 min-[75rem]:flex-row min-[75rem]:items-start min-[75rem]:gap-5", margen)}>
            {indice}
            <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-5" data-contenido-formulario>{children}</div>
            {resumen}
          </div>
        ) : (
          <div className={cn("flex flex-1 flex-col gap-4 lg:gap-5", margen)} data-contenido-formulario>{children}</div>
        )}
        {barra}
      </div>
    </EstiloCampos>
  );
}
