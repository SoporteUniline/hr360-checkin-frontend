"use client";

// «Sus empleados» de la Propuesta ADAMIA (15/12/2026, maqueta aprobada; docs/propuesta-adamia.md): activos y archivados
// con − / + (también se escribe el número), el desglose en vivo con los precios de la lista VIGENTE, «Sumar IVA 16 %»
// (encendido por omisión), los módulos con costo (incluidos por omisión; se pueden quitar) y el cupón de la web como
// renglón aparte. El servidor vuelve a calcular todo al enviar.
import { Minus, Plus } from "lucide-react";
import { CampoFormulario, Nota, RENGLON_COMPLETO } from "@/components/formulario";
import { dinero, TOPE_EMPLEADOS } from "@/lib/propuesta/calculo.mjs";

const CASILLA = "mt-0.5 h-5 w-5 shrink-0 accent-brand";
const PASO = "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400 lg:h-9 lg:w-9";

function Contador({ id, etiqueta, valor, minimo, onCambiar, error, ayuda }) {
  const n = Number(valor);
  const cambiar = (v) => onCambiar(Math.min(TOPE_EMPLEADOS, Math.max(minimo, v)));
  return (
    <CampoFormulario id={id} etiqueta={etiqueta} obligatorio error={error || null} ayuda={ayuda}>
      {(c) => (
        <div className="flex items-center justify-between gap-2 border-b border-[var(--adamia-linea-campo,#cbd5e1)] focus-within:border-brand" data-contador={id}>
          <input id={c.id} aria-describedby={c["aria-describedby"]} aria-invalid={c["aria-invalid"]} aria-required={c["aria-required"]}
            type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" value={valor}
            onChange={(ev) => { const t = ev.target.value.replace(/\D+/g, "").slice(0, 6); onCambiar(t === "" ? "" : Number(t)); }}
            onBlur={() => { if (valor === "" || !Number.isFinite(n) || n < minimo) cambiar(minimo); }}
            className="h-11 w-full min-w-0 border-0 bg-transparent px-0.5 text-[20px] font-semibold tabular-nums text-slate-900 focus:outline-none" />
          <span className="flex shrink-0 gap-1.5">
            <button type="button" className={PASO} onClick={() => cambiar((Number.isFinite(n) ? n : minimo) - 1)} disabled={!(n > minimo)} aria-label={`Quitar uno a ${etiqueta.toLowerCase()}`} data-paso="menos">
              <Minus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </button>
            <button type="button" className={PASO} onClick={() => cambiar((Number.isFinite(n) ? n : minimo) + 1)} aria-label={`Agregar uno a ${etiqueta.toLowerCase()}`} data-paso="mas">
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </button>
          </span>
        </div>
      )}
    </CampoFormulario>
  );
}

const Fila = ({ izq, der, fuerte = false, clave }) => (
  <div data-renglon={clave} className={`flex items-baseline justify-between gap-3 py-2.5 ${fuerte ? "text-[17px] font-bold text-slate-900" : "border-b border-slate-200 text-slate-900"}`}>
    <span className="min-w-0">{izq}</span><span className="shrink-0 tabular-nums">{der}</span>
  </div>
);

export default function Empleados({ e, calculo, precios, errores, onCambiar }) {
  const pa = calculo ? dinero(calculo.precio_activo, { decimales: false }) : "…";
  const pr = calculo ? dinero(calculo.precio_archivado, { decimales: false }) : "…";
  const modulosConCosto = calculo?.modulos ?? [];
  const elegir = (clave, si) => {
    const actuales = modulosConCosto.filter((m) => m.elegido).map((m) => m.clave);
    onCambiar({ modulos: si ? [...new Set([...actuales, clave])] : actuales.filter((x) => x !== clave) });
  };
  return (
    <>
      <Contador id="pa-activos" etiqueta="Empleados activos" valor={e.activos} minimo={1} error={errores.activos}
        ayuda={`${pa} por empleado al mes`} onCambiar={(v) => onCambiar({ activos: v })} />
      <Contador id="pa-archivados" etiqueta="Empleados archivados" valor={e.archivados} minimo={0} error={errores.archivados}
        ayuda={`${pr} al mes · inactivos o de baja: conservan su historial`} onCambiar={(v) => onCambiar({ archivados: v })} />

      <div className={`${RENGLON_COMPLETO} rounded-2xl bg-slate-50 px-4 py-1.5 sm:px-5`} data-desglose aria-live="polite">
        {calculo ? (
          <>
            {calculo.renglones.map((r) => (
              <Fila key={r.clave} clave={r.clave} der={dinero(r.importe)}
                izq={r.clave === "activos" ? `${r.cantidad} ${r.cantidad === 1 ? "activo" : "activos"} × ${pa}`
                  : r.clave === "archivados" ? `${r.cantidad} ${r.cantidad === 1 ? "archivado" : "archivados"} × ${pr}`
                  : `${r.concepto}${r.cantidad > 1 ? ` (${r.cantidad} × ${dinero(r.precio, { decimales: false })})` : ""}`} />
            ))}
            {calculo.conIva ? <Fila clave="iva" izq="IVA 16 %" der={dinero(calculo.iva)} /> : null}
            <Fila clave="total" fuerte izq={calculo.conIva ? "Total al mes" : "Total al mes (más IVA)"} der={<span data-total>{dinero(calculo.total)}</span>} />
            {calculo.cupon ? (
              <p className="m-0 border-t border-slate-200 py-2.5 text-[13px] text-slate-700" data-renglon="cupon">
                <b className="font-semibold text-slate-900">{`Cupón de la web ${calculo.cupon.codigo}`}</b>{` (${calculo.cupon.texto}): ${dinero(calculo.cupon.total)} al mes mientras dure.`}
              </p>
            ) : null}
          </>
        ) : <p className="m-0 py-3 text-[13px] text-slate-700" role="status">{precios === null ? "No se pudo leer la lista de precios." : "Cargando la lista de precios…"}</p>}
      </div>

      <div className={`${RENGLON_COMPLETO} flex flex-col gap-2.5`}>
        <label className="flex items-start gap-2.5 text-[13px] text-slate-900" htmlFor="pa-iva">
          <input id="pa-iva" type="checkbox" className={CASILLA} checked={e.conIva} onChange={(ev) => onCambiar({ conIva: ev.target.checked })} />
          <span><b className="font-semibold">Sumar IVA 16 %</b> (el correo y la presentación dirán «IVA incluido»; sin él, «más IVA»)</span>
        </label>
        {modulosConCosto.map((m) => (
          <label key={m.clave} className="flex items-start gap-2.5 text-[13px] text-slate-900" htmlFor={`pa-modulo-${m.clave}`}>
            <input id={`pa-modulo-${m.clave}`} type="checkbox" className={CASILLA} checked={m.elegido} onChange={(ev) => elegir(m.clave, ev.target.checked)} data-modulo={m.clave} />
            <span><b className="font-semibold">{`Módulo ${m.nombre}`}</b>{` · ${m.cobro === "por_empleado" ? `${dinero(m.precio)} por empleado activo al mes` : `${dinero(m.precio)} al mes`}`}</span>
          </label>
        ))}
        <p className="m-0 text-[13px] text-slate-700">
          {`Precios de la lista vigente${calculo?.vigente_desde ? ` (desde el ${calculo.vigente_desde.split("-").reverse().join("/")})` : ""}, en Precios y cupones. Si la lista tiene módulos con costo o un cupón para la web, aparecen aquí como renglón aparte.`}
        </p>
      </div>
      {precios === null ? <Nota tono="error" role="alert" className={RENGLON_COMPLETO}>No se pudo leer la lista de precios. Recarga la página.</Nota> : null}
    </>
  );
}
