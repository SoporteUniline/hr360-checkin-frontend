import { useId } from "react";
import { cn } from "@/lib/utils";
import TarjetaAdamia, { CajaBlanca } from "@/components/formulario/TarjetaAdamia";
import EtiquetaEstado from "@/components/formulario/EtiquetaEstado";

/**
 * Piezas de una vista de detalle, ESTILO ADAMIA (28/11/2026, aprobado por el dueño, mockup «EstiloDetalle»;
 * docs/sistema-diseno.md §0 y docs/vistas-de-detalle.md). Se ven igual que las secciones de un formulario (TarjetaAdamia):
 *
 *   <SeccionDetalle titulo="Sueldo y pago" subtitulo="Lo que usa la nómina" icono={Banknote} accion={<a …>Cambiar sueldo →</a>}>
 *     <DatoDestacado etiqueta="Sueldo mensual" valor="$12,000" sufijo="al mes" tono="dinero" pastilla={{ tono: "error", texto: "Menor al mínimo" }} />
 *     <ListaDetalle columnas={2}>
 *       <DatoDetalle etiqueta="Pago" valor="Quincenal" />
 *       <DatoDetalle etiqueta="Diario" valor="$400.00" />
 *     </ListaDetalle>
 *   </SeccionDetalle>
 *
 * SeccionDetalle  tarjeta #F5F6FB, radio 20, ícono en cuadro azul claro, título Outfit 20/700 y una caja blanca adentro.
 *                 `disposicion="destacado"` (por omisión si hay un DatoDestacado): el dato grande a la izquierda y la lista a
 *                 la derecha (se apilan si no caben). `disposicion="lista"`: solo la caja con lo que se le pase.
 * DatoDestacado   el valor principal de la sección en grande (Outfit 30/34 px, 700); `tono="dinero"` lo pone en azul. Con
 *                 `pastilla` lleva su etiqueta de estado debajo («De ley», «La ley pide 14», «Menor al mínimo»).
 * ListaDetalle    <dl> en grilla de 1 a 3 columnas (según el ancho de la caja).
 * DatoDetalle     (01/12/2026, todo el texto negro) etiqueta en negritas slate-900 y valor slate-900 (vacío: cursiva slate-500).
 */
export default function SeccionDetalle({ titulo, subtitulo = null, icono = null, accion = null, className = "", cuerpo = "", children, ...resto }) {
  const id = useId();
  return (
    <TarjetaAdamia idTitulo={id} titulo={titulo} subtitulo={subtitulo} icono={icono} accion={accion} className={className} data-seccion-detalle {...resto}>
      <CajaBlanca className={cn("@container px-4 py-4 lg:px-5 lg:py-[18px]", cuerpo)}>
        <div className="flex flex-col gap-4 @[34rem]:flex-row @[34rem]:items-center @[34rem]:gap-8">{children}</div>
      </CajaBlanca>
    </TarjetaAdamia>
  );
}

const COLUMNAS = {
  1: "grid-cols-1",
  2: "grid-cols-1 @[22rem]:grid-cols-2",
  3: "grid-cols-1 @[22rem]:grid-cols-2 @[34rem]:grid-cols-3",
};

/** Lista de datos (dl) en grilla; ocupa el resto del renglón junto a un DatoDestacado. */
export function ListaDetalle({ columnas = 3, className = "", children }) {
  return <dl className={cn("m-0 grid min-w-0 flex-1 gap-x-6 gap-y-3.5", COLUMNAS[columnas] ?? COLUMNAS[3], className)}>{children}</dl>;
}

/** Un dato: etiqueta arriba (negritas) y valor. `apagado` para «Sin jefe directo» o «—». */
export function DatoDetalle({ etiqueta, valor = null, apagado = false, className = "", children, ...resto }) {
  const contenido = valor ?? children;
  const vacio = contenido == null || contenido === "";
  return (
    <div className={cn("min-w-0", className)} {...resto}>
      <dt className="text-etiqueta font-semibold text-slate-900">{etiqueta}</dt>
      <dd className={cn("m-0 mt-1 break-words", apagado || vacio ? "italic text-slate-500" : "text-slate-900")}>{vacio ? "—" : contenido}</dd>
    </div>
  );
}

/** El valor principal en grande. tono: "dinero" (azul) o "normal". pastilla: { tono, texto } o null. */
export function DatoDestacado({ etiqueta, valor, sufijo = null, tono = "normal", pastilla = null, className = "", ...resto }) {
  return (
    <div className={cn("flex min-w-0 shrink-0 flex-col gap-1", className)} data-dato-destacado {...resto}>
      <span className="text-etiqueta font-semibold text-slate-900">{etiqueta}</span>
      <span className={cn("break-words font-titulo text-dato-destacado font-bold", tono === "dinero" ? "text-brand" : "text-navy")} data-valor-destacado>
        {valor}
        {sufijo ? <span className="font-sans text-[17px] font-semibold text-texto-apagado lg:text-[16px]"> {sufijo}</span> : null}
      </span>
      {pastilla ? <EtiquetaEstado tono={pastilla.tono} className="mt-1 self-start" data-pastilla-dato>{pastilla.texto}</EtiquetaEstado> : null}
    </div>
  );
}
