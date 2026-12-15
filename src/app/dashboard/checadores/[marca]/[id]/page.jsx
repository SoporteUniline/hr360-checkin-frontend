"use client";
// Dashboard › Checadores › detalle (02/12/2026): el Admin de ADAMIA ve el mismo detalle que la empresa
// (src/components/relojes/DetalleReloj.jsx) para el reloj de cualquier empresa.
import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import DetalleReloj from "@/components/relojes/DetalleReloj";
import { MARCAS } from "@/lib/relojes/relojes.mjs";

function DetalleAdmin() {
  const { marca, id } = useParams();
  const params = useSearchParams();
  const valida = MARCAS[marca] && /^\d+$/.test(String(id));
  return (
    <DetalleReloj marca={valida ? marca : null} id={valida ? Number(id) : null} conEmpresa pestanaInicial={params.get("pestana")}
      volver={{ href: "/dashboard/checadores", texto: "Checadores" }}
      hrefConfigurar={(r) => `/dashboard/checadores/nuevo?empresa=${r.idEmpresa}&reloj=${r.clave}`} />
  );
}

export default function PaginaDetalleChecadorAdmin() {
  return <Suspense fallback={null}><DetalleAdmin /></Suspense>;
}
