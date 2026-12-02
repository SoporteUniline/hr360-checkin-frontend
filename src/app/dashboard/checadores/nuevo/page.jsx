"use client";
// Dashboard › Checadores › Agregar con asistente (01/12/2026): el Admin de ADAMIA usa el mismo asistente que la empresa
// (src/components/relojes/AsistenteReloj.jsx) para cualquier empresa.
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { fetcherWithToken } from "@/lib/fetcher";
import AsistenteReloj from "@/components/relojes/AsistenteReloj";

function AsistenteAdmin() {
  const params = useSearchParams();
  const { data } = useSWR("/empresas?page=1&limit=200", fetcherWithToken);
  const empresas = (data?.data ?? []).map((e) => ({ id: Number(e.id_empresa), nombre: e.nombre_empresa }));
  if (!data) return <p role="status" className="m-0 text-[13px] text-slate-700">Cargando empresas…</p>;
  return (
    <AsistenteReloj empresas={empresas} empresaInicial={params.get("empresa")} claveReloj={params.get("reloj")}
      volver={{ href: "/dashboard/checadores", texto: "Checadores" }} hrefEmpleados={null}
      hrefDetalle={(r) => `/dashboard/checadores/${r.marca}/${r.id}?pestana=personas`} />
  );
}

export default function PaginaNuevoChecadorAdmin() {
  return <Suspense fallback={null}><AsistenteAdmin /></Suspense>;
}
