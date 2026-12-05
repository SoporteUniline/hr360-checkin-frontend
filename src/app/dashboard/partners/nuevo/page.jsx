"use client";

// Dashboard › Ventas › Partners › Nuevo (05/12/2026, estándar de editar). Antes era el panel lateral «+ Nuevo partner».
import { useRouter } from "next/navigation";
import { mutate } from "swr";
import FormularioPartner, { NUEVO } from "../FormularioPartner";

export default function NuevoPartner() {
  const router = useRouter();
  return (
    <FormularioPartner inicial={NUEVO} volver={{ href: "/dashboard/partners", texto: "Partners" }}
      alCancelar={() => router.push("/dashboard/partners")}
      alGuardar={async (p) => {
        await mutate((k) => typeof k === "string" && k.startsWith("/checador/partners"));
        router.push(p?.id ? `/dashboard/partners/${p.id}` : "/dashboard/partners");
      }} />
  );
}
