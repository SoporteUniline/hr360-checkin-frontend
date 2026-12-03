import PreciosAdmin from "@/components/precios/PreciosAdmin";

// Dashboard › Precios (03/12/2026): lista de precios por empleado y de módulos. Backend: /checador/precios
// (hr360-checkin-backend/docs/precios-adamia.md). Solo el administrador de ADAMIA.
export const metadata = { title: "Precios | ADAMIA" };

export default function PaginaPrecios() {
  return <PreciosAdmin />;
}
