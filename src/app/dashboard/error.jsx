"use client";
// (16/12/2026, INC descargas cortadas) El Super Admin no tenía pantalla de error. Misma regla que el panel
// (components/carga/PantallaConError.jsx): con cambios no recarga.
import PantallaConError from "@/components/carga/PantallaConError";

export default function DashboardError({ error, reset }) {
  return <PantallaConError error={error} reset={reset} zona="el Super Admin" />;
}
