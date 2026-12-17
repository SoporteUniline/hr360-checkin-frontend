import { redirect } from "next/navigation";
import { redirigirACandidatos } from "@/lib/reclutamiento/redirecciones.mjs";

// (F1 · OT-003) «Contrataciones» vive en Candidatos: la dirección de antes lleva a su lugar nuevo, con sus filtros.
export const metadata = { title: "Contrataciones · Reclutamiento | ADAMIA" };
export default async function Page({ searchParams }) {
  redirect(redirigirACandidatos("contrataciones", await searchParams));
}
