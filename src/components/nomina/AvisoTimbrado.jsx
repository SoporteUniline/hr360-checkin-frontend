"use client";

// Aviso de las pantallas del timbrado (28/11/2026): mismos colores que el Aviso de la nómina formal, con la letra del
// cuerpo del estilo ADAMIA (16 px en escritorio, 17 en celular: text-cuerpo).
const ESTILOS = {
  ambar: "border-amber-300 bg-amber-50 text-amber-950",
  rojo: "border-red-300 bg-red-50 text-red-900",
  azul: "border-blue-200 bg-blue-50 text-navy",
  verde: "border-emerald-300 bg-emerald-50 text-emerald-950",
};

export default function AvisoTimbrado({ tono = "ambar", titulo, children }) {
  return (
    <div role={tono === "rojo" ? "alert" : "status"} className={`grid gap-1 rounded-xl border p-4 text-cuerpo ${ESTILOS[tono] ?? ESTILOS.ambar}`}>
      {titulo ? <p className="font-bold">{titulo}</p> : null}
      {children}
    </div>
  );
}

// (01/12/2026, homologación: docs/homologacion.md) El mismo aviso con el trazo de AvisoFicha del estándar (13 px, borde
// suave, título en negritas): lo usan las pantallas de nómina homologadas (Timbrado, Timbrar recibos y Mis timbres). El de
// arriba (16–17 px) se queda para la administración de timbres de ADAMIA (TimbresAdmin), que no es de este módulo.
const ESTILOS_ESTANDAR = {
  ambar: "border-amber-200 bg-amber-50 text-amber-900",
  rojo: "border-red-200 bg-red-50 text-red-900",
  azul: "border-blue-200 bg-blue-50 text-blue-950",
  verde: "border-green-200 bg-green-50 text-green-900",
};
export function AvisoNomina({ tono = "ambar", titulo, children }) {
  return (
    <div role={tono === "rojo" ? "alert" : "status"} className={`grid gap-0.5 rounded-xl border px-4 py-2.5 text-[13px] [&_p]:m-0 ${ESTILOS_ESTANDAR[tono] ?? ESTILOS_ESTANDAR.ambar}`}>
      {titulo ? <p className="font-bold">{titulo}</p> : null}
      {children}
    </div>
  );
}
