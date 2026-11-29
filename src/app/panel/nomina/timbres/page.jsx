import { Suspense } from "react";
import MisTimbres from "@/components/nomina/MisTimbres";

// Nómina › Mis timbres (29/11/2026): saldo, compra con Stripe e historial de timbres de nómina. Dueño y RH.
export const metadata = { title: "Mis timbres | ADAMIA" };

export default function PaginaMisTimbres() {
  return (
    <Suspense fallback={<p role="status">Cargando…</p>}>
      <MisTimbres />
    </Suspense>
  );
}
