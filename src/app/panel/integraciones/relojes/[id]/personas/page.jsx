import { Suspense } from "react";
import PersonasEmpresa from "./PersonasEmpresa";

// Ajustes › Relojes checadores › reloj › «Personas del reloj» (16/01/2027): las personas que tiene registradas un reloj
// ZKTeco, comparadas con los empleados de la empresa del reloj, para crear a las que falten. Ver
// src/components/relojes/PersonasDelReloj.jsx.
export const metadata = { title: "Personas del reloj | ADAMIA" };

export default function PaginaPersonasDelReloj() {
  return <Suspense fallback={null}><PersonasEmpresa /></Suspense>;
}
