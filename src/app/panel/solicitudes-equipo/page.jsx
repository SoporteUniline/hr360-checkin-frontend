import TeamRequests from "@/components/solicitudes-equipo/TeamRequests";

export const metadata = { title: "Solicitudes de mi equipo" };

export default function TeamRequestsPage() {
  // (01/12/2026) Panel de RH con el estándar de listas (docs/homologacion.md); el del empleado sigue igual.
  return <TeamRequests estandar />;
}
