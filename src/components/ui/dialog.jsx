"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { EstiloCampos } from "@/components/formulario/CampoFormulario"
import { SHADCN_ESTANDAR, TOKENS_ESTANDAR } from "@/components/formulario/estandar"
import { VarianteControl } from "./variante-control"
import {
  ProveedorDescripcion,
  tipoVentana,
  useDescripcionVentana,
  useRegistrarDescripcion,
  useVentanaClasica,
} from "./ventana-estilo"

function Dialog({
  ...props
}) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({
  ...props
}) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({
  ...props
}) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({
  ...props
}) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

// (01/12/2026, homologación parte 4: src/components/ui/ventana-estilo.js) Velo slate-900 al 40 %.
function DialogOverlay({
  className,
  clasica = false,
  ...props
}) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50",
        clasica ? "bg-black/50" : "bg-slate-900/40",
        className
      )}
      {...props} />
  );
}

// (27/11/2026, regla del dueño, docs/vistas-de-detalle.md) Ninguna ventana se cierra con un clic o toque afuera: solo
// con Esc, Cancelar, Guardar o la X. Antes un clic en el fondo cerraba la ventana y se perdía lo capturado. Aplica a
// todas las ventanas de la app (este componente); los menús y listas desplegables (Popover, DropdownMenu, Select) no
// son ventanas y se siguen cerrando al tocar afuera. Quien pase sus propios manejadores también los recibe.
const quedarseAbierta = (manejador) => (evento) => {
  manejador?.(evento);
  evento.preventDefault();
};

// showCloseButton={false}: sin la X de la esquina (la Ventana chica pone su propia X de 44 px en la franja gris:
// src/components/formulario/VentanaChica.jsx).
// (01/12/2026, homologación parte 4: ventana-estilo.js y globals.css «Ventanas flotantes») Ventana blanca de 16 px de
// radio, sombra suave, 520 px por omisión (quien pase su ancho lo conserva), 20 px de relleno, alto tope a la pantalla
// (el cuerpo se desplaza; el encabezado y el pie se quedan), botones y campos del estándar (TOKENS_ESTANDAR, campos «en
// línea»). La ✕ sigue siendo el ÚLTIMO hijo (<button>): varias ventanas la ajustan con [&>button:last-child].
const CLASE_CONTENIDO_CLASICA =
  "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg duration-200 sm:max-w-lg";
const CLASE_CONTENIDO =
  "bg-white text-[13px] text-slate-900 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto translate-x-[-50%] translate-y-[-50%] gap-4 rounded-2xl border-0 p-5 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.35)] duration-200 sm:max-w-[520px]";
const CLASE_CERRAR_CLASICA =
  "ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";
// ✕ de 32 px (como los botones de ícono de las tablas).
export const CLASE_CERRAR =
  "absolute top-3.5 right-3.5 z-[3] grid size-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/40 disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]";

function DialogContent({
  className,
  children,
  onPointerDownOutside,
  onInteractOutside,
  showCloseButton = true,
  ...props
}) {
  const clasica = useVentanaClasica();
  const { registrar, atributos } = useDescripcionVentana();
  const tipo = clasica ? "clasica" : tipoVentana(className);
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay clasica={clasica} />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        data-ventana={tipo}
        data-con-cerrar={showCloseButton ? "" : undefined}
        data-ventana-campos={clasica ? undefined : ""}
        {...atributos}
        onPointerDownOutside={quedarseAbierta(onPointerDownOutside)}
        onInteractOutside={quedarseAbierta(onInteractOutside)}
        className={cn(
          clasica ? CLASE_CONTENIDO_CLASICA : [CLASE_CONTENIDO, TOKENS_ESTANDAR, SHADCN_ESTANDAR],
          className
        )}
        {...props}>
        <ProveedorDescripcion value={registrar}>
          {clasica ? children : (
            <EstiloCampos variante="linea">
              <VarianteControl.Provider value="linea">{children}</VarianteControl.Provider>
            </EstiloCampos>
          )}
        </ProveedorDescripcion>
        {showCloseButton ? <DialogPrimitive.Close
          data-slot="dialog-cerrar"
          className={clasica ? CLASE_CERRAR_CLASICA : CLASE_CERRAR}>
          <XIcon />
          <span className="sr-only">Cerrar</span>
        </DialogPrimitive.Close> : null}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({
  className,
  ...props
}) {
  const clasica = useVentanaClasica();
  return (
    <div
      data-slot="dialog-header"
      className={cn(clasica ? "flex flex-col gap-2 text-center sm:text-left" : "flex flex-col gap-1 text-left", className)}
      {...props} />
  );
}

function DialogFooter({
  className,
  ...props
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props} />
  );
}

function DialogTitle({
  className,
  ...props
}) {
  const clasica = useVentanaClasica();
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(clasica ? "text-lg leading-tight font-bold text-navy" : "text-[17px] leading-snug font-bold text-slate-900", className)}
      {...props} />
  );
}

function DialogDescription({
  className,
  ...props
}) {
  useRegistrarDescripcion();
  const clasica = useVentanaClasica();
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(clasica ? "text-texto-secundario text-sm" : "text-[13px] text-slate-500", className)}
      {...props} />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
