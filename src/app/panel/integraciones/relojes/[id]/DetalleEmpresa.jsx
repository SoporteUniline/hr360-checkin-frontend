"use client";
// La empresa ve el detalle de su reloj; el servidor solo lo da si el reloj es de las empresas de la sesión.
import { useParams, useSearchParams } from "next/navigation";
import DetalleReloj from "@/components/relojes/DetalleReloj";
import { GUIA_RELOJES, RUTA_RELOJES } from "@/components/relojes/RelojesEmpresa";
import { leerClave } from "@/lib/relojes/relojes.mjs";

export default function DetalleEmpresa() {
  const { id } = useParams();
  const params = useSearchParams();
  const clave = leerClave(id);
  return (
    <DetalleReloj marca={clave?.marca} id={clave?.id} pestanaInicial={params.get("pestana")}
      volver={{ href: RUTA_RELOJES, texto: "Relojes checadores" }}
      hrefConfigurar={(r) => `${RUTA_RELOJES}/nuevo?empresa=${r.idEmpresa}&reloj=${r.clave}`}
      hrefPersonasReloj={(r) => `${RUTA_RELOJES}/${r.clave}/personas`} guia={GUIA_RELOJES} />
  );
}
