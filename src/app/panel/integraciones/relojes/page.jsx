import RelojesEmpresa from "@/components/relojes/RelojesEmpresa";

// Ajustes › Relojes checadores (01/12/2026): relojes físicos ZKTeco y Hikvision de la empresa, en autoservicio.
// Dueño o accesos con Asistencias (src/lib/permisos/permisos.mjs). Ver src/components/relojes.
export const metadata = { title: "Relojes checadores | ADAMIA" };

export default function PaginaRelojes() {
  return <RelojesEmpresa />;
}
