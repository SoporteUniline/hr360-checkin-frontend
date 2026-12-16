"use client";
// (16/12/2026, INC descargas cortadas) Mi espacio no tenía pantalla de error: un archivo de código que no llegaba dejaba
// la pantalla en blanco. Misma regla que el panel (components/carga/PantallaConError.jsx): con cambios no recarga.
import PantallaConError from "@/components/carga/PantallaConError";

export default function EmpleadoError({ error, reset }) {
  return <main className="px-4 py-6"><PantallaConError error={error} reset={reset} zona="Mi espacio" /></main>;
}
