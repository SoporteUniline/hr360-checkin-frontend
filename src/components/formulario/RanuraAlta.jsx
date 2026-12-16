"use client";

// Ranura del ALTA en el encabezado (decisiones definitivas del dueño, 16/12/2026; docs/sistema-diseno.md §10, regla 5):
// el botón de creación («Nuevo proyecto», «Nueva tarea»…) va SIEMPRE en la esquina superior derecha del encabezado de la
// página, en el mismo lugar en todas las vistas de un módulo.
//
// Para las páginas que dibujan su encabezado en un marco común (p. ej. ModuloTareas: un encabezado para Tablero,
// Proyectos, Checklists…) y cuya vista hija es la que sabe qué se crea:
//   <ProveedorRanuraAlta>                       ← en el marco, envolviendo el encabezado y la vista
//     <EncabezadoPagina titulo="…" />           ← dentro del proveedor deja una ranura a la derecha (data-ranura-alta)
//     <Vista>… <AltaEncabezado><BotonAlta onClick={…}>Nuevo proyecto</BotonAlta></AltaEncabezado> …</Vista>
//   </ProveedorRanuraAlta>
// AltaEncabezado lleva su contenido a la ranura con un portal (no copia el botón ni levanta estado al marco). Si la vista
// no pone alta (Archivados, Revisar), la ranura queda vacía y el encabezado mide lo mismo.
// Una página que dibuja su propio encabezado le pasa el botón directo: <EncabezadoPagina alta={<BotonAlta …/>} />.
import { createContext, useContext, useState } from "react";
import { createPortal } from "react-dom";

const Contexto = createContext(null);

export function ProveedorRanuraAlta({ children }) {
  const [nodo, setNodo] = useState(null);
  return <Contexto.Provider value={{ nodo, setNodo }}>{children}</Contexto.Provider>;
}

/** Para EncabezadoPagina: la función que registra su ranura (o null fuera del proveedor). */
export const useRegistrarRanuraAlta = () => useContext(Contexto)?.setNodo ?? null;

/** Lleva `children` a la ranura del encabezado. Fuera del proveedor (o antes de que exista la ranura) no dibuja nada. */
export function AltaEncabezado({ children }) {
  const nodo = useContext(Contexto)?.nodo;
  return nodo ? createPortal(children, nodo) : null;
}
