"use client";

// «Costo de nómina · últimos 12 periodos» (mockup «12 · Dashboard de nómina»). Barras apiladas: neto (azul ADAMIA, abajo)
// y lo demás del costo para la empresa (ISR, IMSS obrero y patronal, préstamos y otros descuentos; azul claro, arriba):
// la barra completa es el costo, como en el mockup, y el detalle separa impuestos y cuotas de los descuentos. Con 2 px de superficie entre segmentos y
// esquinas de 4 px arriba. Un solo eje. El valor de cada barra va arriba (selectivo: el costo), y al pasar el mouse, al
// tocar o al llegar con el teclado (Tab y flechas) aparece el detalle. «Ver como tabla» tiene los mismos datos. Mismo
// patrón que components/whatsapp/GraficaSalud.jsx (la app no usa librería de gráficas: no se agregó una).
// (01/12/2026, homologación) Título de 15 px, leyenda, detalle y tabla de 12–13 px y caja plana con borde; la gráfica
// (el SVG) queda igual.
import { useEffect, useMemo, useRef, useState } from "react";
import { COLORES, dinero, dineroCorto, escala } from "@/lib/nomina/resumen.mjs";

const ALTO = 340;
// Lo que va arriba del neto: todo lo demás del costo (impuestos, cuotas y descuentos).
const arriba = (t) => Math.max(0, (Number(t.costo) || 0) - (Number(t.neto) || 0));
const otros = (t) => Math.max(0, arriba(t) - (Number(t.impuestos) || 0));
const M = { arriba: 28, abajo: 32, izquierda: 62, derecha: 8 };
// Letra de 15 px también dentro de la gráfica (mínimo de legibilidad de ADAMIA, scripts/lib/reglasDiseno.mjs): si no
// caben, el valor de cada barra se omite (queda en el detalle y en la tabla) y las etiquetas de periodo van una sí y una no.
const ANCHO_MINIMO = 560; // en celular la gráfica se desplaza a lo ancho en lugar de apretarse

function barra(x, y, w, h, r = 4) {
  if (h <= 0) return "";
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

export default function GraficaCostoPeriodos({ tendencia = [], titulo = "Costo de nómina · últimos 12 periodos" }) {
  const caja = useRef(null);
  const [ancho, setAncho] = useState(720);
  const [activo, setActivo] = useState(null);
  useEffect(() => {
    const el = caja.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const medir = () => setAncho(Math.max(ANCHO_MINIMO, Math.round(el.clientWidth)));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // En celular la gráfica se desplaza: arranca mostrando lo más reciente (a la derecha).
  const desplazable = useRef(null);
  useEffect(() => {
    const el = desplazable.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = el.scrollWidth;
  }, [tendencia.length, ancho]);
  const { max, marcas } = useMemo(() => escala(tendencia.map((t) => (Number(t.neto) || 0) + arriba(t))), [tendencia]);
  const plotW = ancho - M.izquierda - M.derecha;
  const plotH = ALTO - M.arriba - M.abajo;
  const banda = tendencia.length ? plotW / tendencia.length : plotW;
  const w = Math.max(10, Math.min(44, banda * 0.62));
  const base = M.arriba + plotH;
  const y = (v) => base - (v / max) * plotH;
  const conValores = banda >= 60;
  const cadaEtiqueta = banda >= 52 ? 1 : 2;
  const d = activo != null ? tendencia[activo] : null;
  const mover = (e) => {
    if (!["ArrowRight", "ArrowLeft"].includes(e.key) || activo == null) return;
    e.preventDefault();
    const j = Math.min(tendencia.length - 1, Math.max(0, activo + (e.key === "ArrowRight" ? 1 : -1)));
    caja.current?.querySelectorAll("[data-barra-periodo]")[j]?.focus();
  };

  return (
    <figure className="m-0 grid min-w-0 gap-3" data-grafica-costo>
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="m-0 text-[15px] font-bold text-slate-900">{titulo}</h2>
        <span className="flex flex-wrap items-center gap-4 text-[12px] font-semibold text-slate-600" data-chico>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ background: COLORES.neto }} />Neto</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ background: COLORES.impuestos }} />Impuestos, cuotas y descuentos</span>
        </span>
      </figcaption>
      <div ref={desplazable} className="min-w-0 overflow-x-auto rounded-2xl border border-slate-200 bg-white" data-desplazable>
        <div ref={caja} className="relative min-w-[560px]" onPointerLeave={(e) => { if (e.pointerType === "mouse") setActivo(null); }} onKeyDown={mover}>
          <svg viewBox={`0 0 ${ancho} ${ALTO}`} width={ancho} height={ALTO} className="block" data-chico role="group" aria-label={`${titulo}. Cada barra es un periodo; usa Tab o las flechas para escuchar sus valores. Los mismos datos están en «Ver como tabla».`}>
            {marcas.map((m) => (
              <g key={m} aria-hidden="true">
                <line x1={M.izquierda} x2={ancho - M.derecha} y1={y(m)} y2={y(m)} stroke={COLORES.rejilla} strokeWidth="1" />
                <text x={M.izquierda - 8} y={y(m) + 4} textAnchor="end" fontSize="15" fill={COLORES.eje}>{dineroCorto(m)}</text>
              </g>
            ))}
            {tendencia.map((t, i) => {
              const x = M.izquierda + i * banda + (banda - w) / 2;
              const hN = ((Number(t.neto) || 0) / max) * plotH;
              const hI = (arriba(t) / max) * plotH;
              const hueco = hN > 0 && hI > 0 ? 2 : 0;
              const total = (Number(t.neto) || 0) + arriba(t);
              const atenuada = activo != null && activo !== i;
              const azul = t.actual ? "#1d4ed8" : COLORES.neto;
              return (
                <g key={t.clave} opacity={atenuada ? 0.5 : 1}>
                  {hN > 0 ? <path d={hI > 0 ? `M${x},${base}V${base - hN}H${x + w}V${base}Z` : barra(x, base - hN, w, hN)} fill={azul} /> : null}
                  {hI > 0 ? <path d={barra(x, base - hN - hI - hueco, w, hI)} fill={COLORES.impuestos} /> : null}
                  {total > 0 && conValores ? <text x={x + w / 2} y={base - hN - hI - hueco - 7} textAnchor="middle" fontSize="15" fill={COLORES.eje} aria-hidden="true">{dineroCorto(total)}</text> : null}
                  {i % cadaEtiqueta === (tendencia.length - 1) % cadaEtiqueta ? <text x={x + w / 2} y={ALTO - 9} textAnchor="middle" fontSize="15" fill={COLORES.eje} fontWeight={t.actual ? 700 : 400} aria-hidden="true">{t.etiqueta}</text> : null}
                  {/* Zona de toque y de foco: toda la banda (más grande que la barra). */}
                  <rect x={M.izquierda + i * banda} y={M.arriba - 20} width={banda} height={plotH + 20} fill="transparent" tabIndex={0} role="img" data-barra-periodo={t.clave}
                    aria-label={`${t.texto}: neto ${dinero(t.neto)}, impuestos y cuotas ${dinero(t.impuestos)}, préstamos y otros descuentos ${dinero(otros(t))}, costo ${dinero(t.costo)}${t.recibos ? "" : " (sin nómina)"}`}
                    className="cursor-pointer outline-none focus-visible:stroke-brand" strokeWidth="2"
                    onPointerEnter={(e) => { if (e.pointerType === "mouse") setActivo(i); }} onFocus={() => setActivo(i)} onBlur={() => setActivo(null)} onClick={() => setActivo(i)} />
                </g>
              );
            })}
            <line x1={M.izquierda} x2={ancho - M.derecha} y1={base} y2={base} stroke={COLORES.eje} strokeWidth="1" aria-hidden="true" />
          </svg>
          {d ? (
            <div role="status" data-tooltip-costo className="pointer-events-none absolute top-1 z-10 w-max max-w-[16rem] rounded-[10px] border border-slate-200 bg-white px-3 py-2 text-[13px] shadow-lg"
              style={(() => { const pct = ((M.izquierda + (activo + 0.5) * banda) / ancho) * 100; return pct <= 50 ? { left: `${Math.max(0, pct - 4)}%` } : { right: `${Math.max(0, 100 - pct - 4)}%` }; })()}>
              <p className="m-0 font-semibold text-slate-900">{d.texto}</p>
              <p className="m-0 text-slate-700"><span aria-hidden="true" className="mr-1.5 inline-block size-2.5 rounded-[3px] align-middle" style={{ background: COLORES.neto }} />Neto: <b className="tabular-nums">{dinero(d.neto)}</b></p>
              <p className="m-0 text-slate-700"><span aria-hidden="true" className="mr-1.5 inline-block size-2.5 rounded-[3px] align-middle" style={{ background: COLORES.impuestos }} />Impuestos y cuotas: <b className="tabular-nums">{dinero(d.impuestos)}</b></p>
              <p className="m-0 text-slate-700">Préstamos y otros descuentos: <b className="tabular-nums">{dinero(otros(d))}</b></p>
              <p className="m-0 text-slate-500">Costo para la empresa: <b className="tabular-nums">{dinero(d.costo)}</b></p>
            </div>
          ) : null}
        </div>
      </div>
      <details className="text-[13px]">
        <summary className="inline-flex min-h-9 cursor-pointer items-center font-semibold text-[#2563eb]">Ver como tabla</summary>
        <div className="mt-1 max-h-72 overflow-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-[13px] tabular-nums text-slate-700">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="px-3 py-2 font-semibold">Periodo</th><th className="px-3 py-2 text-right font-semibold">Neto</th><th className="px-3 py-2 text-right font-semibold">Impuestos y cuotas</th><th className="px-3 py-2 text-right font-semibold">Préstamos y otros</th><th className="px-3 py-2 text-right font-semibold">Costo</th></tr></thead>
            <tbody>
              {tendencia.map((t) => (
                <tr key={t.clave} className="border-t border-gray-100">
                  <td className="px-3 py-1.5">{t.texto}</td>
                  <td className="px-3 py-1.5 text-right">{t.recibos ? dinero(t.neto) : "—"}</td>
                  <td className="px-3 py-1.5 text-right">{t.recibos ? dinero(t.impuestos) : "—"}</td>
                  <td className="px-3 py-1.5 text-right">{t.recibos ? dinero(otros(t)) : "—"}</td>
                  <td className="px-3 py-1.5 text-right">{t.recibos ? dinero(t.costo) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
