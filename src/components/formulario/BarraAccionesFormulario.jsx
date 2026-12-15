import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { cn } from "@/lib/utils";

/**
 * Barra de acciones de un formulario en página, pegada abajo. (01/12/2026, estándar de editar; docs/estandar-editar.md)
 * Barra blanca con línea arriba; a la izquierda el aviso («Tienes cambios sin guardar», 12.5 px) y a la derecha los
 * botones con texto del estándar (BotonTexto de src/components/tabla/estandar/Acciones.jsx, 36 px y 13 px):
 * «Cancelar» secundario, Atrás / Siguiente secundarios y la principal («Guardar») azul. En celular, el aviso arriba en
 * una línea y los botones en un renglón (la principal ocupa lo que sobra).
 *
 * Cada acción es un objeto { texto, onClick, cargando, deshabilitado, clave } o null para no mostrarla:
 *   principal   azul. Por defecto texto «Guardar», clave «guardar». Acepta type="submit", form="id-del-form" y
 *               flecha: true («Continuar →», para avanzar de paso). etiqueta: nombre accesible cuando el texto visible es
 *               más corto en celular («Guardar» / «Guardar y ver permiso»).
 *   cancelar    secundario. Por defecto «Cancelar».
 *   atras       secundario con flecha. Por defecto «Atrás».
 *   siguiente   secundario con flecha (para moverse entre pasos sin guardar; opcional).
 * aviso: texto o nodo chico junto a los botones. enRenglon: se acepta (ya todo va en un renglón).
 * extra: (15/12/2026, «Correos y reuniones») botones propios (BotonTexto secundarios) justo antes de la principal, p. ej.
 *        «Enviarme una prueba». Opcional; sin él la barra queda igual.
 * Cada botón deja data-accion="<clave>" para las pruebas.
 *
 * Ejemplo:
 *   <BarraAccionesFormulario cancelar={{ onClick: salir }} atras={paso > 1 ? { onClick: anterior } : null}
 *     principal={{ texto: "Continuar", flecha: true, onClick: continuar, cargando: guardando }} aviso="Borrador guardado hace 1 min" />
 */
export default function BarraAccionesFormulario({ principal, cancelar = null, atras = null, siguiente = null, extra = null, aviso = null, etiqueta = "Acciones del formulario", enRenglon = false, className = "" }) {
  const secundario = (accion, { clave, texto, Icono = false, alFinal = false }) => (
    <BotonTexto
      variante="secundario"
      Icono={alFinal ? false : Icono}
      onClick={accion.onClick}
      disabled={accion.deshabilitado || accion.cargando}
      data-accion={accion.clave ?? clave}
      aria-busy={accion.cargando || undefined}
    >
      {accion.texto ?? texto}
      {alFinal && Icono ? <Icono strokeWidth={1.9} aria-hidden="true" /> : null}
    </BotonTexto>
  );
  return (
    <div role="toolbar" aria-label={etiqueta} data-barra-formulario
      className={cn("sticky bottom-0 z-20 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white px-4 py-3 lg:flex-nowrap lg:px-10", className)}>
      {aviso ? <div data-chico data-aviso-barra className="w-full min-w-0 text-[12.5px] text-slate-700 lg:mr-auto lg:w-auto">{aviso}</div> : <span className="hidden lg:mr-auto lg:block" aria-hidden="true" />}
      <div className="flex w-full flex-wrap items-center justify-end gap-2 lg:w-auto lg:flex-nowrap">
        {cancelar ? secundario(cancelar, { clave: "cancelar", texto: "Cancelar" }) : null}
        {atras ? secundario(atras, { clave: "atras", texto: "Atrás", Icono: ArrowLeft }) : null}
        {siguiente ? secundario(siguiente, { clave: "siguiente", texto: "Siguiente", Icono: ArrowRight, alFinal: true }) : null}
        {extra}
        {principal ? (
          <BotonTexto
            variante="primario"
            Icono={principal.cargando ? Loader2 : false}
            type={principal.type ?? "button"}
            form={principal.form}
            onClick={principal.onClick}
            disabled={principal.deshabilitado || principal.cargando}
            data-accion={principal.clave ?? "guardar"}
            aria-label={principal.etiqueta}
            aria-busy={principal.cargando || undefined}
            className={cn("max-lg:flex-1", principal.cargando && "[&_svg]:animate-spin")}
          >
            {principal.texto ?? "Guardar"}
            {principal.flecha ? <ArrowRight strokeWidth={1.9} aria-hidden="true" /> : null}
          </BotonTexto>
        ) : null}
      </div>
    </div>
  );
}
