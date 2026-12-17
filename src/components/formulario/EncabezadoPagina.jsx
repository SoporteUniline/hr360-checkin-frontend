import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRegistrarRanuraAlta } from "./RanuraAlta";

/**
 * Encabezado de página, ESTILO ADAMIA (28/11/2026, aprobado por el dueño, tomado de la página principal;
 * docs/sistema-diseno.md §0). Sin franja gris ni borde: va directo sobre el fondo blanco de la página.
 *   - «← Volver» azul (15/17 px, 600) o la ruta («Inicio › Contratos»).
 *   - El título (h1) con la letra de títulos de la página pública, Outfit (font-titulo), 34 px en escritorio y 28 en
 *     celular, peso 700 y -0.02em (token text-titulo-pagina).
 *   - La descripción en #4b5270 (text-texto-apagado) y las acciones a la derecha.
 * Es el mismo en listas y formularios: cambia su estilo aquí y cambia en todas las páginas.
 *
 * Props:
 *   titulo       texto (o nodo) del h1 (obligatorio).
 *   descripcion  texto o nodo debajo del título. `subtitulo` es el nombre anterior y sigue funcionando.
 *   junto        algo pegado a la derecha del título, en el mismo renglón (p. ej. la etiqueta de estado del detalle).
 *   ruta         [{ texto, href }] → «Inicio › Contratos › Nuevo» (el último va sin enlace).
 *   volver       { href, texto } → «← Contratos» (en lugar de la ruta; es lo que usan los formularios).
 *   acciones     botones a la derecha (en celular bajan debajo del título).
 *   alta         (16/12/2026, regla 5 de las decisiones definitivas) el botón de creación (BotonAlta): SIEMPRE en la
 *                esquina superior derecha, también en celular (junto al título; las demás acciones bajan). Dentro de
 *                ProveedorRanuraAlta, sin `alta`, el encabezado deja ahí la ranura para AltaEncabezado (./RanuraAlta.jsx).
 *   completo     true = dentro de PaginaFormulario (lleva los márgenes de la página). false = en una lista.
 *   icono, fondo ya no se dibujan (estilo ADAMIA: sin ícono ni franja); se aceptan para no romper las páginas que los pasan.
 *
 * Ejemplo:
 *   <EncabezadoPagina volver={{ href: "/panel/contratos", texto: "Contratos" }} titulo="Contrato nuevo"
 *     descripcion="Llena los datos y guarda." acciones={<Button size="lg">+ Nuevo contrato</Button>} />
 */
export default function EncabezadoPagina({
  titulo,
  descripcion = null,
  subtitulo = null,
  junto = null,
  ruta = null,
  volver = null,
  acciones = null,
  alta = null,
  completo = false,
  className = "",
  icono = null,
  fondo = null,
}) {
  const texto = descripcion ?? subtitulo;
  const registrarRanura = useRegistrarRanuraAlta();
  // Orden: título (1) · alta (2, arriba a la derecha, a la altura del título, también en celular) · acciones (3: en celular, renglón propio abajo;
  // en escritorio, entre el título y el alta). Sin alta ni ranura se ve igual que antes (las acciones debajo en celular).
  const conAlta = Boolean(alta || registrarRanura);
  return (
    <header
      data-encabezado-pagina
      data-estilo="adamia"
      className={cn(
        "flex flex-wrap items-start gap-x-4 gap-y-4 bg-transparent lg:flex-nowrap lg:items-end lg:justify-between lg:gap-6",
        completo ? "px-4 pt-5 lg:px-10 lg:pt-7" : "pb-1",
        className,
      )}
    >
      <div className="order-1 flex min-w-0 flex-1 basis-[12rem] flex-col gap-1.5">
        {volver ? (
          <Link href={volver.href} className="-my-3 inline-flex min-h-12 items-center gap-1.5 self-start text-etiqueta font-semibold text-brand no-underline hover:text-brand-hover">
            <ArrowLeft className="size-4" aria-hidden="true" />
            {volver.texto}
          </Link>
        ) : null}
        {!volver && ruta?.length ? (
          <nav aria-label="Ruta" data-chico className="text-[15px] text-texto-apagado">
            {ruta.map((paso, i) => (
              <span key={`${paso.texto}-${i}`}>
                {i ? " › " : null}
                {paso.href && i < ruta.length - 1
                  ? <Link href={paso.href} className="text-texto-apagado hover:text-brand">{paso.texto}</Link>
                  : paso.texto}
              </span>
            ))}
          </nav>
        ) : null}
        <div className="flex min-w-0 flex-wrap items-center gap-x-3.5 gap-y-2">
          <h1 className="m-0 min-w-0 break-words font-titulo text-titulo-pagina font-bold leading-tight text-navy">{titulo}</h1>
          {junto}
        </div>
        {texto ? <div className="text-cuerpo text-texto-apagado">{texto}</div> : null}
      </div>
      {acciones ? <div className={cn("order-3 flex w-full flex-wrap items-center gap-2.5 lg:order-2 lg:w-auto lg:justify-end", conAlta ? "lg:mt-1 lg:self-start" : "lg:order-3")}>{acciones}</div> : null}
      {alta ? <div data-alta-encabezado className="order-2 flex shrink-0 items-center lg:order-3 lg:mt-1 lg:self-start">{alta}</div> : null}
      {!alta && registrarRanura ? <div ref={registrarRanura} data-ranura-alta className="order-2 flex shrink-0 items-center empty:hidden lg:order-3 lg:mt-1 lg:self-start" /> : null}
    </header>
  );
}
