import TimbresAdmin from "@/components/nomina/TimbresAdmin";

// Timbres de nómina · administrador de ADAMIA (28/11/2026; venta de timbres 29/11/2026): cobro, precio y paquetes, ventas,
// consumo por empresa y mes, costo estimado de Facturama, margen, regalos y ajustes. Backend:
// /checador/nomina/timbrado/admin/* (hr360-checkin-backend/docs/timbrado-nomina.md §6).
export const metadata = { title: "Timbres de nómina | ADAMIA" };

export default function PaginaTimbresAdmin() {
  return <TimbresAdmin />;
}
