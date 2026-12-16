"use client";
// (16/12/2026, INC descargas cortadas) Ya no recarga sola con cambios sin guardar: ver components/carga/PantallaConError.jsx.
import PantallaConError from "@/components/carga/PantallaConError";

export default function PanelError({ error, reset }) {
  return <PantallaConError error={error} reset={reset} zona="el panel" />;
}
