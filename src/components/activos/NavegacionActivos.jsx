"use client";

// Pestañas del módulo «Activos y uniformes»: Inicio · Inventario · Personas, y Ajustes (categorías, ubicaciones y
// paquetes) aparte porque se usan poco.
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Settings } from "lucide-react";
import { RAIZ_ACTIVOS } from "@/lib/activos/module.mjs";
import { useActivos } from "./ActivosProvider";

const PESTANAS = [
  { label: "Inicio", path: "", activa: (s) => !s || ["revision", "solicitudes", "historial", "entregas", "resguardos"].includes(s) },
  { label: "Inventario", path: "/inventario", activa: (s) => s === "inventario" },
  { label: "Personas", path: "/personas", activa: (s) => ["personas", "entregar", "recibir"].includes(s) },
];

export default function NavegacionActivos() {
  const ctx = useActivos();
  const pathname = usePathname();
  const search = useSearchParams();
  if (!ctx) return null;
  const seccion = pathname.slice(RAIZ_ACTIVOS.length).split("/")[1] || "";
  const empresa = `empresa=${encodeURIComponent(ctx.company?.id ?? search.get("empresa") ?? "")}`;
  // (01/12/2026) Pestañas con las medidas del estándar (Pestanas de tabla/estandar/Segmentado): 36 px y 13 px.
  const pestana = (activa) =>
    `inline-flex h-9 items-center whitespace-nowrap rounded-lg px-4 text-[13px] transition-colors ${
      activa ? "bg-white font-semibold text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,.08)]" : "font-medium text-slate-600 hover:text-slate-900"
    }`;
  return (
    <nav aria-label="Activos y uniformes" className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex gap-1 rounded-[10px] bg-[#e8ebf3] p-1">
        {PESTANAS.map((p) => {
          const activa = p.activa(seccion);
          return (
            <Link key={p.label} href={`${RAIZ_ACTIVOS}${p.path}?${empresa}`} aria-current={activa ? "page" : undefined} className={pestana(activa)}>
              {p.label}
            </Link>
          );
        })}
      </div>
      <Link
        href={`${RAIZ_ACTIVOS}/ajustes/categorias?tipo=activos&${empresa}`}
        aria-current={seccion === "ajustes" ? "page" : undefined}
        className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-semibold ${
          seccion === "ajustes" ? "border-blue-200 bg-blue-50 text-[#1d4ed8]" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        }`}
      >
        <Settings size={16} aria-hidden="true" /> Ajustes
      </Link>
    </nav>
  );
}
