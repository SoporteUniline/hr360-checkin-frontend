import { redirect } from "next/navigation";
import { redirigirACandidatos } from "@/lib/reclutamiento/redirecciones.mjs";

// (F1 · OT-003) «Selección» vive en Candidatos: la dirección de antes lleva a su lugar nuevo, con sus filtros.
export const metadata = { title: "Selección · Reclutamiento | ADAMIA" };
export default async function Page({ searchParams }) {
  redirect(redirigirACandidatos("seleccion", await searchParams));
}
