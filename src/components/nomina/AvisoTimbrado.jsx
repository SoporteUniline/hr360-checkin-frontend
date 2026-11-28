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
