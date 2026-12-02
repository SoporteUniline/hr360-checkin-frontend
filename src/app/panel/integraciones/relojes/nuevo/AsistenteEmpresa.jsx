"use client";
// La empresa agrega o prueba un reloj: sus empresas salen de la sesión (useEmpresaNomina); ?empresa= y ?reloj= vienen de
// la lista (src/components/relojes/RelojesEmpresa.jsx).
import { useSearchParams } from "next/navigation";
import AsistenteReloj from "@/components/relojes/AsistenteReloj";
import { RUTA_RELOJES } from "@/components/relojes/RelojesEmpresa";
import { useEmpresaNomina } from "@/components/nomina/comun";

export default function AsistenteEmpresa() {
  const params = useSearchParams();
  const { empresas } = useEmpresaNomina(params.get("empresa"));
  const preferida = Number(params.get("empresa")) || null;
  const empresaInicial = empresas.some((e) => e.id === preferida) ? preferida : null;
  if (!empresas.length) return <p role="status" className="m-0 p-1 text-[13px] text-slate-700">Cargando…</p>;
  return (
    <AsistenteReloj empresas={empresas} empresaInicial={empresaInicial} claveReloj={params.get("reloj")}
      volver={{ href: RUTA_RELOJES, texto: "Relojes checadores" }} hrefDetalle={(r) => `${RUTA_RELOJES}/${r.clave}?pestana=personas`} />
  );
}
