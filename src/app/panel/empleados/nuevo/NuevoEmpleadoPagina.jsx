"use client";

import { useSearchParams } from "next/navigation";
import FormularioEmpleado from "../FormularioEmpleado";

export default function NuevoEmpleadoPagina() {
  const q = useSearchParams();
  return <FormularioEmpleado pagina modoFormulario empresaInicial={q.get("empresa")} pestanaInicial={q.get("pestana") || "personal"} />;
}
