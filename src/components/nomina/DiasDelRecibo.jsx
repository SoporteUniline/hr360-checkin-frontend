"use client";

// (05/12/2026, maqueta aprobada «recibo-desglose») «Tus días del periodo»: la misma tabla que lleva el recibo en PDF,
// día por día con entrada, salida, lo trabajado, lo que marcaba su horario («Debía»), la hora extra pagada, lo que se
// descontó y qué pasó, con el renglón de totales y la cuenta de los días pagados. Sale de `datos.desglose_dias`, que el
// backend guarda al calcular (services/nominaReciboDias.js): lo mismo que se pagó, sin recalcular nada aquí.
// Un recibo calculado antes no lo trae: no se muestra nada (su PDF tampoco lleva la tabla).
// En el celular empieza cerrada (se abre con «Ver mis días»); la tabla se desliza a lo ancho.
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { TONO_DIA_RECIBO, descuentoDia, dinero, horas } from "@/lib/nomina/nomina.mjs";
import { Chip } from "./comun";

const th = "whitespace-nowrap px-2.5 py-2 text-left text-[10.5px] font-semibold uppercase tracking-[0.07em] text-slate-500";
const td = "whitespace-nowrap px-2.5 py-1.5";
const num = "text-right tabular-nums";

export default function DiasDelRecibo({ recibo, lineas = recibo?.lineas ?? [] }) {
  const des = recibo?.datos?.desglose_dias;
  const [abierto, setAbierto] = useState(false);
  // Abierta en escritorio y tableta; cerrada en el celular para no empujar el resto del recibo.
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(min-width: 640px)").matches) setAbierto(true);
  }, []);
  if (!des?.filas?.length) return null;
  const t = des.totales ?? {};
  const cuenta = des.cuenta ?? {};
  const sueldo = lineas.find((l) => l.clave === "sueldo");
  const ajustado = sueldo && cuenta.texto && Math.round(Number(sueldo.importe) * 100) !== Math.round(Number(cuenta.importe ?? 0));

  return (
    <section className="grid min-w-0 gap-2 text-[13px]" aria-label="Tus días del periodo" data-dias-recibo>
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto}
        className="flex items-center justify-between gap-2 text-left">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-slate-500">Tus días del periodo · así sale en el recibo</span>
        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#2c56e8]">
          {abierto ? "Ocultar" : "Ver sus días"} <ChevronDown className={`size-4 transition-transform ${abierto ? "rotate-180" : ""}`} />
        </span>
      </button>
      {abierto ? (
        <>
          <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-white" data-dias-tabla>
            <table className="w-full min-w-[640px] tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className={th}>Día</th><th className={th}>Entrada</th><th className={th}>Salida</th>
                  <th className={`${th} text-right`}>Trabajó</th><th className={`${th} text-right`}>Debía</th><th className={`${th} text-right`}>Extra</th>
                  <th className={`${th} text-right`}>Se descuenta</th><th className={th}>Qué pasó</th>
                </tr>
              </thead>
              <tbody>
                {des.filas.map((f) => {
                  const desc = descuentoDia(f);
                  return (
                    <tr key={f.fecha} data-dia={f.fecha} data-tipo={f.tipo}
                      className={`border-t border-slate-100 ${f.tipo === "falta" ? "bg-rose-50/60" : ""} ${f.tipo === "gris" ? "text-slate-400" : "text-slate-800"}`}>
                      <td className={`${td} font-semibold`}>{f.dia}</td>
                      <td className={`${td} ${f.sin_descuento === "retardo" ? "font-semibold text-amber-700" : ""}`}>{f.entrada ?? "—"}</td>
                      <td className={td}>{f.salida ?? "—"}</td>
                      <td className={`${td} ${num}`}>{horas(f.trabajado)}</td>
                      <td className={`${td} ${num}`}>{horas(f.debia)}</td>
                      <td className={`${td} ${num} ${f.extra ? "font-semibold text-emerald-700" : ""}`}>{horas(f.extra)}</td>
                      <td className={`${td} ${num} ${desc !== "—" ? "font-semibold text-rose-700" : ""}`}>{desc}</td>
                      <td className="min-w-[190px] px-2.5 py-1.5 leading-snug">
                        <Chip tono={TONO_DIA_RECIBO[f.tipo] ?? "gris"}>{f.etiqueta}</Chip> <span className="text-[12px] text-slate-600">{f.texto}</span>
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-slate-900 font-bold text-slate-900" data-dias-total>
                  <td className={td}>Total</td><td className={td} /><td className={td} />
                  <td className={`${td} ${num}`}>{horas(t.trabajado)}</td>
                  <td className={`${td} ${num}`}>{horas(t.debia)}</td>
                  <td className={`${td} ${num} ${t.extra ? "text-emerald-700" : ""}`}>{horas(t.extra)}</td>
                  <td className={`${td} ${num} ${descuentoDia(t) !== "—" ? "text-rose-700" : ""}`}>{descuentoDia(t)}</td>
                  <td className={td} />
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[12px] text-slate-500">Horas trabajadas sin la comida. «Debía» es lo que marca su horario ese día. Los retardos y las salidas antes no descuentan sueldo. Si algo no coincide, pide a Recursos Humanos que lo revise antes de firmar.</p>
        </>
      ) : null}
      {cuenta.texto || cuenta.extras?.length ? (
        <div className="grid gap-0.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[12.5px] text-slate-600" data-dias-cuenta>
          {cuenta.texto ? <p className="font-semibold text-slate-900">{cuenta.texto}</p> : null}
          {(cuenta.restas ?? []).some((x) => /descanso/.test(x.texto)) ? <p>Cada descanso se paga en proporción a los días pagados de su semana (art. 72 LFT).</p> : null}
          {(cuenta.extras ?? []).map((x) => <p key={x.clave}>{x.texto}</p>)}
          {ajustado ? <p className="font-semibold text-amber-800">Recursos Humanos ajustó el sueldo a {dinero(sueldo.importe)}{sueldo.motivo ? `: ${sueldo.motivo}` : ""}.</p> : null}
        </div>
      ) : null}
    </section>
  );
}
