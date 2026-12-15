"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState } from "react";
import { usePathname } from "next/navigation";

// (01/12/2026, homologación parte 4, maqueta «Ventanas flotantes» aprobada por el dueño) Una sola regla para TODAS las
// ventanas flotantes (Dialog, AlertDialog y Sheet de src/components/ui), sin tocar la lógica de cada una:
//   · velo slate-900 al 40 %; ventana blanca de esquinas de 16 px y sombra suave;
//   · encabezado: título de 17 px en negrita, descripción de 13 px slate-500, ✕ de 32 px arriba a la derecha y una línea
//     fina (#eef1f5) debajo;
//   · cuerpo con 20 px de relleno, campos «versión A» (etiqueta negra en negritas arriba, campo en línea) y botones de
//     36 px (TOKENS_ESTANDAR); el cuerpo se desplaza y el encabezado y el pie se quedan;
//   · pie: franja gris (--fondo-panel) con línea arriba y los botones a la derecha;
//   · medidas: chica de 420 px (confirmar), normal de 520 px (formularios), grande de 720 px (detalles); paneles de 440 px.
// Lo que cambia por CSS está en src/app/globals.css («Ventanas flotantes»), atado a data-ventana:
//   "estandar"  la ventana usa el relleno de la base: encabezado y pie en franja (márgenes negativos) y ✕ fija;
//   "propia"    la ventana arma su propio relleno (p-0 con franjas propias, hojas de abajo en celular…): solo toma el velo,
//               las esquinas, la sombra, la ✕ de 32 px, los tamaños de letra del título y los campos y botones del estándar;
//   "clasica"   Asistencias y la bandeja de WhatsApp: se quedan exactamente como estaban (regla del dueño);
//   "menu"      paneles que son un menú (navegación): no cambian.

/** Pantallas que se quedan como están (regla del dueño): sus ventanas tampoco cambian. */
export const PANTALLAS_CLASICAS = ["/panel/registro-asistencia", "/panel/whatsapp"];

export function useVentanaClasica() {
  const ruta = usePathname() ?? "";
  return PANTALLAS_CLASICAS.some((p) => ruta === p || ruta.startsWith(`${p}/`));
}

// Relleno propio: cualquier p-/px-/py-/pt-… salvo un relleno parejo (p-4, p-5, sm:p-6…), que la regla iguala a 20 px.
const RELLENO = /(?:^|\s)((?:\S+:)?)!?(p[xytrbl]?)-(\S+)/g;
export function tipoVentana(className) {
  const texto = String(className ?? "");
  for (const [, prefijo, eje, valor] of texto.matchAll(RELLENO)) {
    if (eje !== "p" || valor === "0" || !["", "sm:", "md:"].includes(prefijo)) return "propia";
  }
  return "estandar";
}

// (01/12/2026) Aviso de Radix «Missing Description or aria-describedby={undefined}»: la ventana solo se liga a su
// descripción si de verdad tiene una (DialogDescription / AlertDialogDescription / SheetDescription la registran). Sin
// descripción se pasa aria-describedby={undefined}, como pide Radix; con ella, Radix pone su propio id como siempre.
const DescripcionVentana = createContext(null);
export const ProveedorDescripcion = DescripcionVentana.Provider;
const useEfectoTemprano = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** En el contenido: { registrar, atributos } — atributos va en el Content de Radix (antes de los props de quien lo usa). */
export function useDescripcionVentana() {
  const [descripciones, setDescripciones] = useState(0);
  const registrar = useCallback(() => {
    setDescripciones((n) => n + 1);
    return () => setDescripciones((n) => n - 1);
  }, []);
  return { registrar, atributos: descripciones > 0 ? {} : { "aria-describedby": undefined } };
}

/** En la descripción: avisa al contenido que existe. */
export function useRegistrarDescripcion() {
  const registrar = useContext(DescripcionVentana);
  useEfectoTemprano(() => registrar?.(), [registrar]);
}
