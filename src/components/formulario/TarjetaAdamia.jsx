import { cn } from "@/lib/utils";
import { SUBTITULO_SECCION, TITULO_SECCION } from "./estandar";

/**
 * Marco de una sección. (01/12/2026, estándar de editar y de fichas; docs/estandar-editar.md) Ya es una sección PLANA,
 * como SeccionFicha de src/components/ficha/estandar/Ficha.jsx: sin fondo gris, sin radio grande y sin caja blanca
 * adentro; título de 15 px en negrita y subtítulo de 13 px slate-500. Si va justo después de otra sección lleva una
 * línea fina arriba para separarlas. Lo comparten SeccionFormulario (formularios), SeccionDetalle (vistas de detalle),
 * la sección de la ficha del empleado y algunas pantallas de Nómina: cambia aquí y cambian todas.
 *
 * Props: titulo, subtitulo, icono (se acepta para no romper; ya no se dibuja: el estándar no lleva ícono por sección),
 * accion (algo a la derecha del título, p. ej. «Cambiar sueldo →»), idTitulo (para aria-labelledby), as ("section" por
 * omisión), compacto (se acepta), className, children.
 */
export function EncabezadoSeccion({ titulo, subtitulo = null, accion = null, idTitulo }) {
  return (
    <div data-encabezado-seccion className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <div className="min-w-0 flex-1">
        <h2 id={idTitulo} className={TITULO_SECCION}>{titulo}</h2>
        {subtitulo ? <p className={SUBTITULO_SECCION}>{subtitulo}</p> : null}
      </div>
      {accion ? <div className="flex items-center gap-2 text-[13px]">{accion}</div> : null}
    </div>
  );
}

/** Lo de adentro de una sección. Antes era una caja blanca de radio 14; ahora no dibuja nada (sección plana). */
export function CajaBlanca({ as: Etiqueta = "div", className = "", children, ...resto }) {
  return <Etiqueta data-caja-blanca className={cn("m-0 min-w-0", className)} {...resto}>{children}</Etiqueta>;
}

/** La sección: encabezado (título 15 px) y, debajo, lo que se le pase (normalmente una CajaBlanca). */
export default function TarjetaAdamia({ as: Etiqueta = "section", titulo, subtitulo = null, icono = null, accion = null, idTitulo, compacto = false, className = "", children, ...resto }) {
  return (
    <Etiqueta aria-labelledby={idTitulo} data-tarjeta-adamia
      className={cn("flex min-w-0 flex-col gap-3 border-slate-100 [[data-tarjeta-adamia]+&]:border-t [[data-tarjeta-adamia]+&]:pt-6", className)} {...resto}>
      <EncabezadoSeccion titulo={titulo} subtitulo={subtitulo} accion={accion} idTitulo={idTitulo} />
      {children}
    </Etiqueta>
  );
}
