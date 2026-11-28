import { cn } from "@/lib/utils";

/**
 * Marco de una sección o tarjeta, ESTILO ADAMIA (28/11/2026, aprobado por el dueño; docs/sistema-diseno.md §0). Lo
 * comparten SeccionFormulario (formularios) y SeccionDetalle (vistas de detalle), así se ven igual:
 *   - fondo #F5F6FB (bg-suave, el --soft de la página principal), radio de 20 px, sin borde;
 *   - arriba, el ícono de lucide en un cuadro de 40 px (radio 12, fondo #EAEFFF, ícono azul), el título h2 en Outfit
 *     de 20 px y 700 y el subtítulo en #4b5270;
 *   - adentro, una caja blanca de radio 14 con los campos o los datos (eso lo pone quien la usa: `CajaBlanca`).
 *
 * Props: titulo, subtitulo, icono (un componente de lucide, p. ej. `User`), accion (algo a la derecha del título,
 * p. ej. «Cambiar sueldo →»), idTitulo (para aria-labelledby), as ("section" por omisión), className, children.
 */
export function EncabezadoSeccion({ titulo, subtitulo = null, icono: Icono = null, accion = null, idTitulo, compacto = false }) {
  return (
    <div data-encabezado-seccion className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {Icono ? (
        <span aria-hidden="true" data-icono-seccion className="flex size-icono-seccion shrink-0 items-center justify-center rounded-icono-seccion bg-icono-seccion text-brand">
          <Icono className="size-[22px]" strokeWidth={2} />
        </span>
      ) : null}
      <div className={cn("min-w-0 flex-1", compacto && "lg:flex lg:flex-wrap lg:items-baseline lg:gap-x-3")}>
        <h2 id={idTitulo} className="m-0 font-titulo text-titulo-seccion font-bold leading-snug text-navy">{titulo}</h2>
        {subtitulo ? <p data-chico className="m-0 text-[15px] text-texto-apagado">{subtitulo}</p> : null}
      </div>
      {/* En celular la acción («Cambiar sueldo →») baja a su renglón para no apretar el título. */}
      {accion ? <div className="max-sm:basis-full max-sm:pl-[52px]">{accion}</div> : null}
    </div>
  );
}

/** La caja blanca de adentro de una sección (radio 14, sin borde). */
export function CajaBlanca({ as: Etiqueta = "div", className = "", children, ...resto }) {
  return <Etiqueta data-caja-blanca className={cn("m-0 min-w-0 rounded-seccion bg-white", className)} {...resto}>{children}</Etiqueta>;
}

/** El marco: fondo suave, radio 20, encabezado con ícono y, debajo, lo que se le pase (normalmente una CajaBlanca). */
export default function TarjetaAdamia({ as: Etiqueta = "section", titulo, subtitulo = null, icono = null, accion = null, idTitulo, compacto = false, className = "", children, ...resto }) {
  return (
    <Etiqueta aria-labelledby={idTitulo} data-tarjeta-adamia
      className={cn("flex min-w-0 flex-col gap-4 rounded-tarjeta bg-suave p-4 lg:p-[22px]", className)} {...resto}>
      <EncabezadoSeccion titulo={titulo} subtitulo={subtitulo} icono={icono} accion={accion} idTitulo={idTitulo} compacto={compacto} />
      {children}
    </Etiqueta>
  );
}
