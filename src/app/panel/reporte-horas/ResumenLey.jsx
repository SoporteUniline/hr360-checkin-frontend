"use client";

// Reglas de la LFT del Reporte de horas y la etiqueta redonda que usan sus tablas.
// (29/11/2026, rediseño ADAMIA aprobado por el dueño) La banda morada de arriba se volvió un <details> gris #F5F6FB
// «Cómo se calculan…», cerrado por defecto, con el mismo texto de antes (la regla de la última semana del periodo y la
// nota que antes se repetía al pie de cada hoja). Los totales y la tabla por persona pasaron a TarjetasTotales.jsx y
// TablaResumen.jsx. Datos: GET /checador/reportes/horas-ley → reporte.ley (backend services/reporteLey.js).

import { cn } from "@/lib/utils";
import { etiqueta } from "@/components/tabla/estandar/estilos";
import { formatearMinutos } from "@/lib/asistencia/jornada.mjs";

const fmt = (m) => formatearMinutos(Number(m) || 0);

// (01/12/2026, propuesta de homologación) La etiqueta es la píldora de 12 px de las tablas del estándar
// (etiqueta(tono) de src/components/tabla/estandar/estilos.js; antes 15 px con los tokens de estado). Los nombres viejos
// de tono (ok, or, rj, az, gr) siguen.
const ALIAS = { ok: "exito", or: "aviso", rj: "error", az: "info", gr: "neutro" };

/** Etiqueta redonda (chip) de 12 px: alertas de ley, horas extra, estado del día. */
export function Chip({ tono = "neutro", className = "", children, ...resto }) {
  const t = ALIAS[tono] ?? tono;
  return (
    <span data-chico data-estado={t} className={cn(etiqueta(t), className)} {...resto}>
      {children}
    </span>
  );
}

// Regla aplicable: la de la última semana del periodo (horas ordinarias y tope de extra al doble).
function reglaDelPeriodo(reportes) {
  const semanas = (reportes ?? []).flatMap((r) => r.ley?.semanas ?? []);
  return semanas.at(-1) ?? null;
}

/** «Cómo se calculan (Ley Federal del Trabajo, reforma DOF 1/may/2026)»: cerrado por defecto. */
export default function ReglasLey({ reportes }) {
  const regla = reglaDelPeriodo(reportes);
  const limite = regla?.limite;
  return (
    // (01/12/2026, propuesta de homologación) Sección plana de 13 px con borde fino (antes recuadro gris azulado bg-suave).
    <details data-reglas-ley className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[13px] text-slate-600">
      <summary className="flex min-h-9 cursor-pointer items-center text-[13px] font-semibold text-slate-800">
        Cómo se calculan (Ley Federal del Trabajo, reforma DOF 1/may/2026)
      </summary>
      <div className="mb-1 mt-1 flex flex-col gap-2 leading-relaxed">
        <p className="m-0">
          <b className="text-slate-800">LFT{limite != null ? "" : " (sin regla para estas fechas)"}</b>
          {limite != null ? (
            <>
              {" "}· ordinaria máx. <b className="text-slate-800">{fmt(limite)}</b>/semana · extra máx. <b className="text-slate-800">4 h/día</b> en{" "}
              <b className="text-slate-800">4 días</b> · <b className="text-slate-800">{fmt(regla.topeDoble)}</b> dobles/semana, el resto triples · jornada máx.{" "}
              <b className="text-slate-800">12 h/día</b> · menores: sin horas extra
            </>
          ) : null}
        </p>
        <p className="m-0">
          Fuente: DOF 1/may/2026, transitorios 2.º y 4.º · Solo cuentan las horas extra autorizadas en Asistencias · Horas, no pesos.
        </p>
        <p className="m-0">
          Registro de jornada conforme a la LFT (reforma DOF 1/may/2026). Horas extra: máx. 4 h al día en 4 días por semana; las
          primeras horas de la semana hasta el tope del año van al doble y el excedente al triple; jornada total máx. 12 h al día.
          Solo cuentan las autorizadas en Asistencias. Horas, no pesos.
        </p>
      </div>
    </details>
  );
}
