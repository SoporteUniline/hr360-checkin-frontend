"use client";

// (05/12/2026) Paso 1 «Fechas» del asistente «Nueva nómina»: cada cuándo se paga y del cuándo al cuándo (las mismas
// validaciones que al crear), y en vivo quién entra, quién no entraría y por qué (AvisoFueraDelPeriodo) y los sueldos por
// revisar que impiden crearla (AvisoSueldosPorRevisar: «Revisar sueldos» se abre aquí mismo, sin salir).
import { CheckCircle2 } from "lucide-react";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import AvisoFueraDelPeriodo from "@/components/nomina/AvisoFueraDelPeriodo";
import AvisoSueldosPorRevisar from "@/components/nomina/AvisoSueldosPorRevisar";
import { mensajeError } from "@/components/nomina/comun";
import { PERIODICIDADES, periodoSugerido } from "@/lib/nomina/nomina.mjs";
import { textoEntran } from "@/lib/nomina/asistente.mjs";

const CAMPO = "h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-500/20 max-sm:h-11 max-sm:text-base";
const ETIQUETA = "grid content-start gap-1.5 text-[13px] font-semibold text-slate-900";

export default function PasoFechas({ estado, hoy, error, previa, volver, alCambiar, alContinuar, alRevisarSueldos }) {
  const d = previa.data;
  const tituloFuera = (n) => (n === 1 ? "No entraría 1 persona a esta nómina" : `No entrarían ${n} personas a esta nómina`);
  return (
    <section aria-label="Fechas de la nómina" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5" data-paso-fechas>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={ETIQUETA}>
          ¿Cada cuándo se paga?
          <select className={CAMPO} value={estado.periodicidad} data-campo="periodicidad"
            onChange={(e) => { const s = periodoSugerido(e.target.value, hoy); alCambiar({ periodicidad: e.target.value, desde: s.inicio, hasta: s.fin }); }}>
            {PERIODICIDADES.map((p) => <option key={p}>{p}</option>)}
          </select>
          <span className="text-[12.5px] font-normal text-slate-700">Entran las personas con este periodo de pago en su ficha.</span>
        </label>
        <label className={ETIQUETA}>
          Desde
          <input type="date" className={CAMPO} value={estado.desde} data-campo="desde" onChange={(e) => e.target.value && alCambiar({ desde: e.target.value })} />
        </label>
        <label className={ETIQUETA}>
          Hasta
          <input type="date" className={CAMPO} value={estado.hasta} min={estado.desde} data-campo="hasta" onChange={(e) => e.target.value && alCambiar({ hasta: e.target.value })} />
        </label>
      </div>

      <div className="mt-4 grid gap-2.5" aria-live="polite">
        {error ? (
          <p role="alert" className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">{error}</p>
        ) : previa.error ? (
          <p role="alert" className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">{mensajeError(previa.error, "No se pudo revisar quién entra.")}</p>
        ) : !d ? (
          <p role="status" className="m-0 text-[13px] text-slate-600">Revisando quién entra…</p>
        ) : (
          <>
            <p className={`m-0 flex items-start gap-2 rounded-xl border px-4 py-2.5 text-[13px] ${d.entran ? "border-green-200 bg-green-50 text-green-900" : "border-amber-200 bg-amber-50 text-amber-900"}`} data-entran={d.entran}>
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{textoEntran(d.entran, estado.periodicidad)}{previa.isValidating ? " (actualizando…)" : ""}</span>
            </p>
            <AvisoFueraDelPeriodo personas={d.fuera_del_periodo ?? []} estado="nueva" dentro={d.entran} volver={volver} titulo={tituloFuera((d.fuera_del_periodo ?? []).length)} />
            <AvisoSueldosPorRevisar personas={d.sueldos_por_revisar ?? []} accion="crear" onRevisar={alRevisarSueldos} />
          </>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-[12.5px] text-slate-700">Las fechas se pueden cambiar mientras la nómina esté en borrador.</span>
        <BotonTexto variante="primario" Icono={false} disabled={Boolean(error)} onClick={alContinuar} data-continuar="2">Continuar: revisar asistencia →</BotonTexto>
      </div>
    </section>
  );
}
