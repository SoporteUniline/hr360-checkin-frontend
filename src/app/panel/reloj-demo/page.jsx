"use client";
import { notFound } from "next/navigation";
import { demoCompartida } from "@/lib/demo-compartida.mjs";
import { useAuth } from "@/context/AuthContext";
import RelojChecador from "@/components/RelojChecador";

export default function KioscoDemo() {
  const { dataUser } = useAuth();
  if (!demoCompartida) notFound();
  if (!dataUser?.id_empresa) return null;
  return <>
    <p className="p-3 text-[13px] text-slate-500" data-chico>Kiosco de demostración · Códigos ficticios 9101, 9102 y 9103</p>
    <RelojChecador idEmpresa={dataUser.id_empresa} />
  </>;
}
