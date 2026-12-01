"use client";

// Activos | Uniformes en Inventario y Categorías: el tipo vive en la URL (?tipo=) para que se pueda
// compartir el enlace y el botón «atrás» funcione.
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const OPCIONES = [
  ["activos", "Activos"],
  ["uniformes", "Uniformes"],
];

export default function FiltroTipo() {
  const pathname = usePathname();
  const search = useSearchParams();
  const actual = search.get("tipo") === "uniformes" ? "uniformes" : "activos";
  const enlace = (tipo) => {
    const p = new URLSearchParams(search.toString());
    p.set("tipo", tipo);
    return `${pathname}?${p.toString()}`;
  };
  return (
    <div role="group" aria-label="Tipo de artículo" className="mb-4 inline-flex overflow-hidden rounded-xl border border-gray-200 bg-white">
      {OPCIONES.map(([tipo, texto]) => (
        <Link
          key={tipo}
          href={enlace(tipo)}
          aria-current={actual === tipo ? "true" : undefined}
          className={`inline-flex h-9 items-center px-4 text-[13px] font-semibold transition-colors ${actual === tipo ? "bg-[#2563EB] text-white" : "text-gray-600 hover:bg-gray-50"}`}
        >
          {texto}
        </Link>
      ))}
    </div>
  );
}
