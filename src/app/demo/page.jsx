import Demo from "./Demo";
import { demoCompartida } from "@/lib/demo-compartida.mjs";
import EntradaDemo from "./EntradaDemo";

export const metadata = { title: "Demo de Adamia" };

export default async function PaginaDemo({ searchParams }) {
  if (!demoCompartida) return <Demo />;
  return <EntradaDemo motivo={(await searchParams).motivo} />;
}
