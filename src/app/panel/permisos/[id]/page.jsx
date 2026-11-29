import { Suspense } from "react";
import DetallePermiso from "./DetallePermiso";

export const metadata = { title: "Permiso | ADAMIA" };

// (28/11/2026, estilo ADAMIA) Vista de detalle del permiso: la pantalla al abrir un permiso (antes era una ventana).
export default async function PaginaPermisoDetalle({ params }) {
  const { id } = await params;
  return (
    <Suspense fallback={null}>
      <DetallePermiso id={id} />
    </Suspense>
  );
}
