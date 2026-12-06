"use client";

// Dashboard › Ventas › Partners › Editar (05/12/2026, estándar de editar). Antes era el panel lateral «Editar».
import { use } from "react";
import { useRouter } from "next/navigation";
import useSWR, { mutate } from "swr";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { lector } from "@/lib/ventas/api";
import FormularioPartner, { aFormulario } from "../../FormularioPartner";

export default function EditarPartner({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const { data, error } = useSWR(`/checador/partners/${id}`, lector);
  const ficha = `/dashboard/partners/${id}`;
  if (error) return <AvisoFicha tono="error">{error.message}</AvisoFicha>;
  if (!data?.partner) return <p className="m-0 py-12 text-center text-[13px] text-slate-500" role="status">Cargando…</p>;
  return (
    <FormularioPartner key={id} id={Number(id)} nombre={data.partner.nombre} inicial={aFormulario(data.partner)}
      volver={{ href: "/dashboard/partners", texto: "Partners" }}
      alCancelar={() => router.push(ficha)}
      alGuardar={async () => {
        await mutate((k) => typeof k === "string" && k.startsWith("/checador/partners"));
        router.push(ficha);
      }} />
  );
}
