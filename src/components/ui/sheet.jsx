"use client";

import * as React from "react";
import * as SheetPrimitive from "@radix-ui/react-dialog";
import { cva } from "class-variance-authority";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import { SHADCN_ESTANDAR, TOKENS_ESTANDAR } from "@/components/formulario/estandar";
import { EstiloCampos } from "@/components/formulario/CampoFormulario";
import { VarianteControl } from "./variante-control";
import {
  ProveedorDescripcion,
  tipoVentana,
  useDescripcionVentana,
  useRegistrarDescripcion,
  useVentanaClasica,
} from "./ventana-estilo";

const Sheet = SheetPrimitive.Root;

const SheetTrigger = SheetPrimitive.Trigger;

const SheetClose = SheetPrimitive.Close;

const SheetPortal = SheetPrimitive.Portal;

// sinSalida: sin animación al cerrar (solo los paneles `menu`, ver SheetContent).
// (01/12/2026, homologación parte 4) Velo slate-900 al 40 % en los paneles con contenido; los menús y Asistencias/WhatsApp
// (clasico) conservan el negro de antes.
const SheetOverlay = ({ className, sinSalida = false, clasico = true, ...props }, ref) => (
  <SheetPrimitive.Overlay
    className={cn(
      sinSalida
        ? "fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=open]:fade-in-0"
        : "fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      !clasico && "bg-slate-900/40",
      className
    )}
    {...props}
    ref={ref}
  />
);
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName;

const sheetVariants = cva(
  "fixed z-50 gap-4 bg-background p-6 shadow-lg transition ease-in-out data-[state=open]:duration-500 data-[state=open]:animate-in",
  {
    variants: {
      side: {
        top: "inset-x-0 top-0 border-b data-[state=open]:slide-in-from-top",
        bottom: "inset-x-0 bottom-0 border-t data-[state=open]:slide-in-from-bottom",
        left: "inset-y-0 left-0 h-full w-3/4 border-r data-[state=open]:slide-in-from-left sm:max-w-sm",
        right: "inset-y-0 right-0 h-full w-3/4 border-l data-[state=open]:slide-in-from-right sm:max-w-sm",
      },
      // Animación de salida: todos los paneles salvo los `menu`.
      salida: { true: "data-[state=closed]:duration-300 data-[state=closed]:animate-out", false: "" },
    },
    compoundVariants: [
      { salida: true, side: "top", className: "data-[state=closed]:slide-out-to-top" },
      { salida: true, side: "bottom", className: "data-[state=closed]:slide-out-to-bottom" },
      { salida: true, side: "left", className: "data-[state=closed]:slide-out-to-left" },
      { salida: true, side: "right", className: "data-[state=closed]:slide-out-to-right" },
    ],
    defaultVariants: {
      side: "right",
      salida: true,
    },
  }
);

// (27/11/2026, regla del dueño, docs/vistas-de-detalle.md) Un panel lateral con contenido (formularios, ayuda, chat,
// detalle) es una ventana: NO se cierra con un clic o toque afuera, solo con Esc, sus botones o la X. Los paneles que
// son un MENÚ (navegación, «Más acciones») pasan `menu` y sí se cierran al tocar afuera, como cualquier menú.
// (27/11/2026) Los `menu` además se cierran SIN animación de salida: mientras Radix anima el cierre deja el <body> con
// pointer-events:none (y el velo encima), y en celular eso se comía los toques 0.7–1.5 s después de elegir un módulo.
// (01/12/2026, homologación parte 4: ventana-estilo.js y globals.css «Ventanas flotantes») Panel lateral con contenido:
// 440 px (quien pase su ancho lo conserva; en celular casi toda la pantalla), sombra suave, 20 px de relleno, título de
// 17 px con su línea debajo, ✕ de 32 px, campos y botones del estándar y el pie en franja gris. La ✕ sigue siendo el
// PRIMER hijo (el menú lateral la oculta con [&>button]:hidden). Los `menu` no cambian.
const CLASE_CERRAR_PANEL =
  "absolute right-3.5 top-3.5 z-[3] grid size-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/40 disabled:pointer-events-none";
const SheetContent = (
  { side = "right", className, children, menu = false, onPointerDownOutside, onInteractOutside, ...props },
  ref
) => {
  const pantallaClasica = useVentanaClasica();
  const clasico = menu || pantallaClasica;
  const { registrar, atributos } = useDescripcionVentana();
  const lateral = side === "left" || side === "right";
  return (
    <SheetPortal>
      <SheetOverlay sinSalida={menu} clasico={clasico} />
      <SheetPrimitive.Content
        ref={ref}
        data-slot="sheet-content"
        data-ventana={menu ? "menu" : pantallaClasica ? "clasica" : tipoVentana(className)}
        data-ventana-campos={clasico ? undefined : ""}
        {...atributos}
        className={cn(
          sheetVariants({ side, salida: !menu }),
          !clasico && [
            "bg-white p-5 text-[13px] text-slate-900",
            lateral ? "w-[calc(100%-1rem)] shadow-[-20px_0_50px_-12px_rgba(15,23,42,0.3)] sm:max-w-[440px]" : "shadow-[0_-20px_50px_-12px_rgba(15,23,42,0.3)]",
            TOKENS_ESTANDAR,
            SHADCN_ESTANDAR,
          ],
          className
        )}
        onPointerDownOutside={(e) => { onPointerDownOutside?.(e); if (!menu) e.preventDefault(); }}
        onInteractOutside={(e) => { onInteractOutside?.(e); if (!menu) e.preventDefault(); }}
        {...props}
      >
        <SheetPrimitive.Close
          data-slot="sheet-cerrar"
          className={clasico ? "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-secondary" : CLASE_CERRAR_PANEL}
        >
          <X className={clasico ? "h-4 w-4" : "size-[18px]"} />
          <span className="sr-only">Cerrar</span>
        </SheetPrimitive.Close>
        <ProveedorDescripcion value={registrar}>
          {clasico ? children : (
            <EstiloCampos variante="linea">
              <VarianteControl.Provider value="linea">{children}</VarianteControl.Provider>
            </EstiloCampos>
          )}
        </ProveedorDescripcion>
      </SheetPrimitive.Content>
    </SheetPortal>
  );
};
SheetContent.displayName = SheetPrimitive.Content.displayName;

const SheetHeader = ({ className, ...props }) => (
  <div
    data-slot="sheet-header"
    className={cn(
      "flex flex-col space-y-2 text-center sm:text-left",
      className
    )}
    {...props}
  />
);
SheetHeader.displayName = "SheetHeader";

const SheetFooter = ({ className, ...props }) => (
  <div
    data-slot="sheet-footer"
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
      className
    )}
    {...props}
  />
);
SheetFooter.displayName = "SheetFooter";

const SheetTitle = ({ className, ...props }, ref) => {
  const clasica = useVentanaClasica();
  return (
    <SheetPrimitive.Title
      ref={ref}
      data-slot="sheet-title"
      className={cn(clasica ? "text-lg font-bold text-navy" : "text-[17px] leading-snug font-bold text-slate-900", className)}
      {...props}
    />
  );
};
SheetTitle.displayName = SheetPrimitive.Title.displayName;

const SheetDescription = ({ className, ...props }, ref) => {
  const clasica = useVentanaClasica();
  useRegistrarDescripcion();
  return (
    <SheetPrimitive.Description
      ref={ref}
      data-slot="sheet-description"
      className={cn(clasica ? "text-sm text-muted-foreground" : "text-[13px] text-slate-500", className)}
      {...props}
    />
  );
};
SheetDescription.displayName = SheetPrimitive.Description.displayName;

export {
  Sheet,
  SheetPortal,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
