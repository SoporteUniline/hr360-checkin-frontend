import { Suspense } from "react";
import NuevoEmpleadoPagina from "./NuevoEmpleadoPagina";

export const metadata = { title: "Empleado nuevo | ADAMIA" };

// (29/11/2026, estilo ADAMIA) Alta del empleado en PÁGINA COMPLETA (antes se abría encima de la lista). ?empresa= (desde
// la lista, con la empresa elegida) la deja puesta; ?pestana= abre esa pestaña.
export default function PaginaNuevoEmpleado() {
  return (
    <Suspense fallback={null}>
      <NuevoEmpleadoPagina />
    </Suspense>
  );
}
