"use client";

import { cn } from "@/lib/utils";
import { useVarianteCampo } from "./CampoFormulario";
import { AYUDA, ETIQUETA } from "./estandar";

// Piezas chicas de los formularios en página (28/11/2026; docs/sistema-diseno.md). Nacieron en el contrato
// (src/app/panel/contratos/formulario/campos.jsx, que las reexporta) y las usan también el permiso y el acta.
//   Lista  lista desplegable nativa (en el celular abre la del teléfono, grande). Va dentro de CampoFormulario:
//          <CampoFormulario id="x" etiqueta="Empresa">{(p) => <Lista {...p} opciones={[{ value, label }]} valor={v} onCambio={setV} />}</CampoFormulario>
//   Dato   un dato de solo lectura con su etiqueta arriba.
//   Nota   explicación (gris claro), aviso (ámbar) o error (rojo): el color solo dice estado.

/** Lista desplegable nativa (grande en el celular). Si el valor guardado no está en la lista, aparece como «guardado». */
export function Lista({ opciones, valor, onCambio, vacio = null, ...props }) {
  const enLista = !valor || opciones.some((o) => o.value === valor);
  return (
    <select {...props} value={valor ?? ""} onChange={(e) => onCambio(e.target.value)}>
      {vacio !== null || !valor ? <option value="">{vacio ?? "Elige una opción"}</option> : null}
      {enLista ? null : <option value={valor}>{valor} (guardado)</option>}
      {opciones.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/**
 * Un dato de solo lectura (etiqueta arriba como la de un campo, valor en seminegritas). Mide lo mismo que un campo (36 px)
 * para que el renglón quede parejo. `ayuda`: una línea gris abajo. (01/12/2026, estándar de editar: 13 px, etiqueta
 * slate-500 y valor slate-800, como Campo de la ficha.)
 */
export function Dato({ etiqueta, ayuda = null, className = "", children, ...props }) {
  const linea = useVarianteCampo() === "linea";
  return (
    <div className={cn("flex min-w-0 flex-col", linea ? "gap-1" : "gap-1.5", className)} {...props}>
      <span className={ETIQUETA}>{etiqueta}</span>
      <span className="flex min-h-9 items-center break-words text-[13px] font-semibold text-slate-800">{children}</span>
      {ayuda ? <span data-chico className={AYUDA}>{ayuda}</span> : null}
    </div>
  );
}

// Explicación: recuadro gris claro, sin color decorativo. Aviso y error: colores de estado (los de AvisoFicha).
const TONO_NOTA = {
  info: "border-slate-200 bg-slate-50 text-slate-700",
  aviso: "border-amber-200 bg-amber-50 text-amber-900",
  error: "border-red-200 bg-red-50 text-red-800",
};

/** Nota: explicación (gris claro), aviso (ámbar) o error (rojo). */
export function Nota({ tono = "info", className = "", children, ...props }) {
  return <p className={cn("m-0 rounded-xl border px-4 py-2.5 text-[13px]", TONO_NOTA[tono] ?? TONO_NOTA.info, className)} {...props}>{children}</p>;
}
