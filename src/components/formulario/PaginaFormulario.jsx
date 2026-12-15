import { cn } from "@/lib/utils";
import { EstiloCampos } from "./CampoFormulario";
import { SHADCN_ESTANDAR, TOKENS_ESTANDAR } from "./estandar";

/**
 * Página de un formulario a página completa (crear o editar). (01/12/2026, estándar de editar; docs/estandar-editar.md)
 * Fondo blanco de orilla a orilla, el encabezado compacto arriba, secciones PLANAS en medio (sin tarjetas grises) y la
 * barra de Guardar/Cancelar pegada abajo. Todo a 13 px: la página redefine los tokens del sistema de diseño
 * (TOKENS_ESTANDAR de ./estandar.js) para que lo que todavía usa text-cuerpo, h-campo o <Button> (36 px) tome las medidas
 * del estándar. Ocupa todo el ancho de la hoja (anula su relleno con -m-5). (01/12/2026, pedido del dueño) Mide lo que su
 * contenido: la barra de guardar queda justo después del último campo y solo se pega abajo (sticky) si el formulario es
 * más alto que la pantalla.
 *
 * Props:
 *   encabezado  <EncabezadoFormulario … /> (o <EncabezadoPagina completo … />; si va por pestañas, <PestanasPasos …/>
 *               justo debajo).
 *   barra       <BarraAccionesFormulario … /> (al final; pegada abajo solo si el formulario no cabe en la pantalla)
 *   resumen     <ResumenFormulario … />: desde 1200 px va en una columna de 300 px a la derecha; con menos, como bloque
 *               plegable debajo del contenido. Opcional.
 *   indice      <IndiceSecciones … />: desde 1200 px va en una columna de 232 px a la izquierda; con menos, como fila
 *               compacta de pastillas arriba, pegada al bajar. Opcional.
 *   ancho       "normal" (por omisión) o "completo": los dos usan todo el ancho con márgenes de 16 / 40 px.
 *   campos      "linea" (por omisión, el estándar desde el 01/12/2026: solo línea abajo) o "caja": la variante de los
 *               CampoFormulario de adentro.
 *   children    el contenido: secciones, o <PasosGuiados> con sus secciones.
 *   fondo       ya no cambia nada (siempre blanco); se acepta para no romper.
 *   ...resto    se pasa al contenedor (p. ej. data-vista="formulario-contrato" para las pruebas).
 *
 * Ejemplo:
 *   <PaginaFormulario data-vista="formulario-vacante"
 *     encabezado={<EncabezadoFormulario volver={{ href: "/panel/reclutamiento", texto: "Vacantes" }} migas="Nueva" titulo="Vacante nueva" />}
 *     barra={<BarraAccionesFormulario cancelar={{ onClick: salir }} principal={{ texto: "Guardar", onClick: guardar }} />}>
 *     <SeccionFormulario titulo="Datos de la vacante" columnas="auto">…</SeccionFormulario>
 *   </PaginaFormulario>
 */
export default function PaginaFormulario({ encabezado = null, barra = null, resumen = null, indice = null, ancho = "normal", campos = "linea", fondo = null, children, className = "", ...resto }) {
  const margen = "px-4 pb-6 pt-5 lg:px-10 lg:pb-8";
  return (
    <EstiloCampos variante={campos}>
      <div className={cn("-m-5 flex flex-col bg-white text-[13px] text-slate-900", TOKENS_ESTANDAR, SHADCN_ESTANDAR, className)}
        data-ancho={ancho} data-estilo="adamia" data-estandar="editar" {...resto}>
        {encabezado}
        {resumen || indice ? (
          <div className={cn("flex flex-1 flex-col gap-5 min-[75rem]:flex-row min-[75rem]:items-start min-[75rem]:gap-8", margen)}>
            {indice}
            <div className="flex min-w-0 flex-1 flex-col gap-6" data-contenido-formulario>{children}</div>
            {resumen}
          </div>
        ) : (
          <div className={cn("flex flex-1 flex-col gap-6", margen)} data-contenido-formulario>{children}</div>
        )}
        {barra}
      </div>
    </EstiloCampos>
  );
}
