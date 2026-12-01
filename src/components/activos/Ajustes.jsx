"use client";

// Ajustes del módulo: categorías (por tipo), ubicaciones (compartidas por activos y uniformes) y paquetes/dotaciones,
// juntos en una pestaña porque se usan poco.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RAIZ_ACTIVOS } from "@/lib/activos/module.mjs";
import { useActivos } from "./ActivosProvider";
import Categories from "./Categories";
import Locations from "./Locations";
import { Kits } from "./Operations";
import FiltroTipo from "./FiltroTipo";

const SECCIONES = [
  ["categorias", "Categorías"],
  ["ubicaciones", "Ubicaciones"],
  ["paquetes", "Paquetes y dotaciones"],
];

export default function Ajustes({ seccion }) {
  const { company } = useActivos();
  const search = useSearchParams();
  const actual = SECCIONES.some(([s]) => s === seccion) ? seccion : "categorias";
  const enlace = (s) => {
    const p = new URLSearchParams({ empresa: company.id });
    if (s === "categorias") p.set("tipo", search.get("tipo") === "uniformes" ? "uniformes" : "activos");
    return `${RAIZ_ACTIVOS}/ajustes/${s}?${p.toString()}`;
  };
  return (
    <>
      <nav aria-label="Ajustes" className="mb-5 flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none]">
        {SECCIONES.map(([s, texto]) => (
          <Link
            key={s}
            href={enlace(s)}
            aria-current={actual === s ? "page" : undefined}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[14px] transition-colors ${actual === s ? "border-[#2563eb] font-semibold text-[#2563eb]" : "border-transparent text-slate-500 hover:text-slate-900"}`}
          >
            {texto}
          </Link>
        ))}
      </nav>
      {actual === "categorias" && (<><FiltroTipo /><Categories type={search.get("tipo") === "uniformes" ? "uniform" : "asset"} /></>)}
      {actual === "ubicaciones" && <Locations />}
      {actual === "paquetes" && <Kits />}
    </>
  );
}
