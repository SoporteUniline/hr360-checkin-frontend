import { Suspense } from "react";
import EditarEmpleado from "./EditarEmpleado";

export const metadata = { title: "Editar empleado | ADAMIA" };

// (29/11/2026, estilo ADAMIA) Editar al empleado en PÁGINA COMPLETA (antes, encima de la lista o en ventana flotante).
// ?pestana= abre esa pestaña (p. ej. «Completar» desde los avisos del detalle).
export default async function PaginaEditarEmpleado({ params }) {
  const { id } = await params;
  return (
    <Suspense fallback={null}>
      <EditarEmpleado id={id} />
    </Suspense>
  );
}
