"use client";

import { AvisoFicha, Campo, Campos } from "@/components/ficha/estandar/Ficha";
import { DESPLAZA_TABLA, FILA_ENCABEZADO, TH } from "@/components/tabla/estandar/estilos";
import { cn } from "@/lib/utils";
import {
  AVISO_VERSION_ANTERIOR,
  resumenFiniquito,
} from "@/lib/calculos/calculosLft.mjs";

export const money = (value) =>
  Number(value || 0).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  });

// Renglones de la tabla del desglose (como FILA del estándar de listas, pero la fórmula y la nota pueden partirse en
// renglones): 13 px, separador sutil, importes a la derecha con cifras tabulares.
const RENGLON = "border-b border-gray-100 align-top text-[13px] text-slate-700 [&>td]:px-3 [&>td]:py-2.5";
const IMPORTE = "whitespace-nowrap text-right tabular-nums";
const SUBTOTAL = "border-b border-slate-200 bg-slate-50 text-[13px] font-semibold text-slate-800 [&>td]:px-3 [&>td]:py-2.5";

// (27/11/2026) Conceptos, fórmulas y notas tal como los calculó el servidor (motor LFT). El PDF usa la misma fuente
// (renglonesPdfFiniquito), así que pantalla y documento muestran lo mismo. Un finiquito guardado con la versión
// anterior se muestra con sus importes guardados y el aviso.
// (01/12/2026, propuesta de homologación; docs/estandar-fichas.md) El desglose es una tabla estándar (TH, 13 px):
// Concepto · Cálculo (fórmula del servidor y su nota) · Importe a la derecha con cifras tabulares; subtotales en gris
// claro y el renglón del total en negritas. Avisos en AvisoFicha y el detalle del cálculo con Campos/Campo de la ficha.
// Mismos conceptos, fórmulas, notas e importes que antes (solo cambia cómo se ven).
// (19/12/2026, decisión del dueño) Préstamo vigente: «Total del cálculo», el renglón «Descuento préstamo P-…» y el total a
// pagar. Con `onDescontarPrestamo` (al calcular) se muestra la casilla «Descontar del finiquito»; al cambiarla se
// vuelve a calcular. Los avisos del préstamo vienen del servidor junto con los demás.
export default function FiniquitoResumen({ data, showDetails = true, onDescontarPrestamo = null, ocupado = false }) {
  const r = resumenFiniquito(data);
  const finiquito = r ? r.filas.filter((f) => f.grupo === "finiquito") : [];
  const extras = r ? r.filas.filter((f) => f.grupo !== "finiquito") : [];

  const rows = (items) =>
    items.map((f) => {
      const conNota = f.nota && (showDetails || !f.aplica);
      return (
        <tr
          className={cn(RENGLON, !f.aplica && "text-slate-500")}
          key={f.clave}
          data-concepto={f.clave}
          data-aplica={f.aplica ? undefined : "no"}
        >
          <td className={cn("font-semibold", f.aplica ? "text-slate-800" : "text-slate-500")}>
            {f.concepto}
          </td>
          <td className="min-w-[200px]">
            {f.formula && f.aplica ? (
              <span className="block break-words tabular-nums">{f.formula}</span>
            ) : null}
            {conNota ? (
              <span className="block break-words text-[12.5px] text-slate-500">{f.nota}</span>
            ) : null}
            {!(f.formula && f.aplica) && !conNota ? (
              <span className="text-slate-300">—</span>
            ) : null}
          </td>
          <td className={cn(IMPORTE, f.aplica ? "text-slate-800" : "text-slate-500")}>
            {money(f.monto)}
          </td>
        </tr>
      );
    });

  const encabezado = (
    <thead>
      <tr className={FILA_ENCABEZADO}>
        <th scope="col" className={TH}>Concepto</th>
        <th scope="col" className={TH}>Cálculo</th>
        <th scope="col" className={`${TH} text-right`}>Importe</th>
      </tr>
    </thead>
  );
  const renglonTotal = (monto) => (
    <tr className="border-t border-slate-200 text-slate-900 [&>td]:px-3 [&>td]:py-3">
      <td colSpan={2} className="text-[13px] font-bold">
        Total a pagar{" "}
        <span className="font-normal text-slate-500">MXN bruto</span>
      </td>
      <td className={cn(IMPORTE, "text-[20px] font-bold leading-tight")}>{monto}</td>
    </tr>
  );

  if (!r) {
    return (
      <div className="space-y-3" data-desglose-finiquito>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse">
            <tfoot>{renglonTotal(<span>—</span>)}</tfoot>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-desglose-finiquito>
      {r.versionAnterior && (
        <AvisoFicha>{AVISO_VERSION_ANTERIOR}</AvisoFicha>
      )}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className={DESPLAZA_TABLA}>
          <table className="w-full min-w-[480px] border-collapse" data-tabla-desglose>
            {encabezado}
            <tbody>
              {rows(finiquito)}
              {extras.length > 0 && (
                <>
                  <tr className={SUBTOTAL}>
                    <td colSpan={2}>Subtotal finiquito</td>
                    <td className={IMPORTE}>{money(r.subtotalFiniquito)}</td>
                  </tr>
                  {rows(extras)}
                  <tr className={SUBTOTAL}>
                    <td colSpan={2}>
                      {r.esLiquidacion
                        ? "Subtotal indemnización"
                        : "Subtotal adicional"}
                    </td>
                    <td className={IMPORTE}>{money(r.subtotalIndemnizacion)}</td>
                  </tr>
                </>
              )}
            </tbody>
            <tfoot>
              {r.prestamo?.descuento > 0 ? (
                <>
                  <tr className={SUBTOTAL}>
                    <td colSpan={2}>Total del cálculo</td>
                    <td className={IMPORTE} data-total-bruto>{money(r.totalBruto)}</td>
                  </tr>
                  <tr className={RENGLON} data-descuento-prestamo>
                    <td className="font-semibold text-slate-800">Descuento préstamo {r.prestamo.folios}</td>
                    <td>Saldo del préstamo {money(r.prestamo.saldo)}{r.prestamo.queda > 0 ? ` · quedan ${money(r.prestamo.queda)} por cobrar` : ""}</td>
                    <td className={cn(IMPORTE, "font-semibold text-red-700")}>−{money(r.prestamo.descuento)}</td>
                  </tr>
                </>
              ) : null}
              {renglonTotal(<span data-total>{money(r.total)}</span>)}
            </tfoot>
          </table>
        </div>
      </div>
      <p className="m-0 text-[12.5px] text-slate-500">{r.notaBruto}</p>
      {onDescontarPrestamo && r.prestamo?.listo ? (
        <label className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-800" data-casilla-prestamo>
          <input type="checkbox" className="size-4 accent-[#2563eb]" checked={r.prestamo.descontar !== false} disabled={ocupado}
            onChange={(e) => onDescontarPrestamo(e.target.checked)} />
          Descontar del finiquito el saldo del préstamo {r.prestamo.folios} ({money(r.prestamo.saldo)})
        </label>
      ) : null}
      {r.avisos.map((a) => (
        <AvisoFicha key={a}>{a}</AvisoFicha>
      ))}
      {showDetails && !r.versionAnterior && (
        <details className="rounded-xl border border-slate-200 bg-white px-4 py-2">
          <summary className="flex min-h-9 cursor-pointer items-center text-[13px] font-semibold text-[#2563eb]">
            Ver detalle del cálculo
          </summary>
          <div className="pb-2 pt-2">
            <Campos columnas={2}>
              {[
                ["Tipo de terminación", r.tipo],
                ["Salario diario", r.salario.diario != null ? money(r.salario.diario) : null],
                ["De dónde sale el salario", r.salario.origen],
                ["Antigüedad", r.antiguedad],
                ["Salario diario integrado (SDI)", r.salario.formulaSdi],
                [
                  "Tope de la prima de antigüedad",
                  r.tope
                    ? `${money(r.tope.monto)} (2 × salario mínimo ${r.tope.zona} ${r.tope.anio}${r.tope.porConfirmar ? ", cifra por confirmar contra el DOF" : ""})`
                    : null,
                ],
                ["¿Por qué este tope?", r.tope?.explicacion],
              ]
                .filter(([, v]) => v)
                .map(([label, value]) => (
                  <Campo key={label} etiqueta={label} valor={value} ancho />
                ))}
            </Campos>
          </div>
        </details>
      )}
    </div>
  );
}
