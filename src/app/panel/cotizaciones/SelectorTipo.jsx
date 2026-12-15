"use client";

// Selector «Cotización libre | Propuesta ADAMIA» arriba de las dos pantallas de Cotizaciones (15/12/2026, maqueta
// «PropuestaAdamia» aprobada; docs/propuesta-adamia.md). Cada opción es su propia página: cambiar lleva a la otra.
import { useRouter } from "next/navigation";
import { Pestanas } from "@/components/tabla/estandar/Segmentado";

export const TIPOS_COTIZACION = [
  { id: "libre", texto: "Cotización libre", ruta: "/dashboard/cotizaciones/nueva" },
  { id: "propuesta", texto: "Propuesta ADAMIA", ruta: "/dashboard/cotizaciones/propuesta" },
];

export default function SelectorTipo({ valor }) {
  const router = useRouter();
  return (
    // En celular ocupa todo el ancho y cada opción la mitad.
    <div className="w-full lg:w-auto [&_[role=tablist]]:flex [&_[role=tablist]]:w-full [&_[role=tab]]:flex-1" data-selector-cotizacion>
      <Pestanas etiqueta="Tipo de cotización" opciones={TIPOS_COTIZACION} valor={valor}
        onElegir={(id) => { if (id !== valor) router.push(TIPOS_COTIZACION.find((t) => t.id === id).ruta); }} />
    </div>
  );
}
