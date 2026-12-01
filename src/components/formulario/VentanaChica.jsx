"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { TOKENS_ESTANDAR } from "./estandar";
import { EstiloCampos } from "./CampoFormulario";

/**
 * Ventana chica (28/11/2026, mockup aprobado; docs/sistema-diseno.md) para formularios de HASTA 6 campos y una sola
 * idea: crear un puesto, un departamento, una categoría, un motivo. Más campos o varias secciones → página
 * (PaginaFormulario). (01/12/2026, estándar de editar) Encabezado blanco con el título (16 px negrita) y la X; campos del
 * estándar (36 px, 13 px) y pie con Cancelar y Guardar de 36 px (TOKENS_ESTANDAR en la ventana).
 * NO se cierra al hacer clic afuera (lo hace src/components/ui/dialog.jsx para todas las ventanas): solo con Esc,
 * Cancelar, Guardar o la X, así lo escrito no se pierde.
 *
 * Props:
 *   abierta / alCambiar   estado de Radix (open / onOpenChange).
 *   titulo                texto de la franja (obligatorio).
 *   descripcion           texto gris arriba de los campos (opcional; también lo lee el lector de pantalla).
 *   alGuardar             (evento) => void. Se llama al dar Guardar o Enter (es un <form>; ya trae preventDefault).
 *   textoGuardar          por defecto «Guardar».
 *   guardando             muestra los puntos y deshabilita Guardar.
 *   deshabilitado         deshabilita Guardar (di en `descripcion` o en el campo por qué).
 *   children              los campos (CampoFormulario).
 *
 * Ejemplo:
 *   <VentanaChica abierta={abierta} alCambiar={setAbierta} titulo="Crear puesto" alGuardar={guardar} guardando={guardando}>
 *     <CampoFormulario id="puesto-nombre" etiqueta="Nombre del puesto" obligatorio error={error}>
 *       {(p) => <input {...p} value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />}
 *     </CampoFormulario>
 *   </VentanaChica>
 */
export default function VentanaChica({
  abierta,
  alCambiar,
  titulo,
  descripcion = null,
  alGuardar,
  textoGuardar = "Guardar",
  guardando = false,
  deshabilitado = false,
  className = "",
  children,
}) {
  const enviar = (evento) => {
    evento.preventDefault();
    if (guardando || deshabilitado) return;
    alGuardar?.(evento);
  };
  return (
    <Dialog open={abierta} onOpenChange={alCambiar}>
      <DialogContent
        showCloseButton={false}
        className={cn("gap-0 overflow-hidden rounded-2xl border-0 bg-white p-0 text-[13px] text-slate-900 shadow-[0_20px_50px_rgba(0,0,0,0.25)] sm:max-w-[560px]", TOKENS_ESTANDAR, className)}
      >
        <div data-franja className="flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-5 py-3">
          <DialogTitle className="text-[16px] font-bold leading-tight text-slate-900">{titulo}</DialogTitle>
          <DialogClose asChild>
            <Button type="button" variant="outline" size="icon" aria-label="Cerrar">
              <X aria-hidden="true" />
            </Button>
          </DialogClose>
        </div>
        <form onSubmit={enviar} noValidate>
          <div className="flex flex-col gap-4 px-5 py-5">
            {descripcion
              ? <DialogDescription className="m-0 text-[13px] text-slate-700">{descripcion}</DialogDescription>
              : <DialogDescription className="sr-only">{titulo}</DialogDescription>}
            {/* (01/12/2026) Campos «en línea», como en los formularios en página. */}
            <EstiloCampos variante="linea">{children}</EstiloCampos>
          </div>
          <div className="flex gap-2 border-t border-slate-100 px-5 py-3 sm:justify-end">
            <DialogClose asChild>
              <Button type="button" variant="outline" data-accion="cancelar" className="flex-1 sm:flex-none">Cancelar</Button>
            </DialogClose>
            <Button type="submit" size="lg" loading={guardando} disabled={deshabilitado} data-accion="guardar" className="flex-1 sm:flex-none">
              {textoGuardar}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
