"use client"

import * as React from "react"
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import { SHADCN_ESTANDAR, TOKENS_ESTANDAR } from "@/components/formulario/estandar"
import { EstiloCampos } from "@/components/formulario/CampoFormulario"
import { VarianteControl } from "./variante-control"
import {
  ProveedorDescripcion,
  tipoVentana,
  useDescripcionVentana,
  useRegistrarDescripcion,
  useVentanaClasica,
} from "./ventana-estilo"

function AlertDialog({
  ...props
}) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

function AlertDialogTrigger({
  ...props
}) {
  return (<AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />);
}

function AlertDialogPortal({
  ...props
}) {
  return (<AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />);
}

function AlertDialogOverlay({
  className,
  clasica = false,
  ...props
}) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot="alert-dialog-overlay"
      className={cn(
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50",
        clasica ? "bg-black/50" : "bg-slate-900/40",
        className
      )}
      {...props} />
  );
}

// (01/12/2026, homologación parte 4: ventana-estilo.js y globals.css «Ventanas flotantes») Confirmación: ventana chica de
// 420 px, 16 px de radio, sombra suave, 20 px de relleno y el pie en franja gris con los botones de 36 px a la derecha.
// Si la acción borra o da de baja (botón rojo), globals.css pone el ícono rojo a la izquierda del título.
function AlertDialogContent({
  className,
  children,
  ...props
}) {
  const clasica = useVentanaClasica();
  const { registrar, atributos } = useDescripcionVentana();
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay clasica={clasica} />
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        data-ventana={clasica ? "clasica" : tipoVentana(className)}
        data-ventana-campos={clasica ? undefined : ""}
        {...atributos}
        className={cn(
          clasica
            ? "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg duration-200 sm:max-w-lg"
            : ["bg-white text-[13px] text-slate-900 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto translate-x-[-50%] translate-y-[-50%] gap-4 rounded-2xl border-0 p-5 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.35)] duration-200 sm:max-w-[420px]", TOKENS_ESTANDAR, SHADCN_ESTANDAR],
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
      </AlertDialogPrimitive.Content>
    </AlertDialogPortal>
  );
}

function AlertDialogHeader({
  className,
  ...props
}) {
  const clasica = useVentanaClasica();
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn(clasica ? "flex flex-col gap-2 text-center sm:text-left" : "flex flex-col gap-1 text-left", className)}
      {...props} />
  );
}

function AlertDialogFooter({
  className,
  ...props
}) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props} />
  );
}

function AlertDialogTitle({
  className,
  ...props
}) {
  const clasica = useVentanaClasica();
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn(clasica ? "text-lg font-bold text-navy" : "text-[17px] leading-snug font-bold text-slate-900", className)}
      {...props} />
  );
}

function AlertDialogDescription({
  className,
  ...props
}) {
  const clasica = useVentanaClasica();
  useRegistrarDescripcion();
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn(clasica ? "text-muted-foreground text-sm" : "text-[13px] text-slate-500", className)}
      {...props} />
  );
}

function AlertDialogAction({
  className,
  ...props
}) {
  return (<AlertDialogPrimitive.Action data-slot="alert-dialog-action" className={cn(buttonVariants(), className)} {...props} />);
}

function AlertDialogCancel({
  className,
  ...props
}) {
  return (
    <AlertDialogPrimitive.Cancel
      data-slot="alert-dialog-cancel"
      className={cn(buttonVariants({ variant: "outline" }), className)}
      {...props} />
  );
}

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
}
