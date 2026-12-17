"use client";

// Tabla de Candidatos (F1 · OT-003): casilla para «mover varios», candidato y origen, (vacante en global), etapa,
// postulación, última actividad y el botón según la etapa (accionDeFila). En celular (<768 px) tarjetas con casilla de
// 44 px. La página la da el servidor.
import { Button } from "@/components/ui/button";
import { CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, SECUNDARIO, TH, TH_ACCIONES, TH_NOMBRE } from "@/components/tabla/estandar/estilos";
import { formatDate } from "@/lib/reclutamiento/model";
import { accionDeFila } from "@/lib/reclutamiento/candidatos.mjs";
import { Badge, Person } from "./RecruitmentUI";

const CASILLA = "h-4 w-4 cursor-pointer accent-[#2563eb]";
const origenDe = (c) =>
  c.origin === "whatsapp" ? `WhatsApp${c.whatsapp?.ratingLabel || c.ratingLabel ? ` · ${c.whatsapp?.ratingLabel || c.ratingLabel}` : ""}` : c.source;

function BotonFila({ candidate, onAbrir, className = "" }) {
  const accion = accionDeFila(candidate);
  return (
    <Button
      variant={accion.primaria ? "default" : "outline"}
      className={`h-11 rounded-xl px-3 text-[13px] md:h-8 ${className}`}
      onClick={() => onAbrir(candidate, accion.tab)}
      aria-label={`${accion.texto}: ${candidate.name}`}
      data-accion-fila={accion.texto}
    >
      {accion.texto}
    </Button>
  );
}

export default function TablaCandidatos({ rows, global, seleccion, onAlternar, onAlternarPagina, onAbrir, marcada }) {
  const todas = rows.length > 0 && rows.every((c) => seleccion.has(c.id));
  const algunas = rows.some((c) => seleccion.has(c.id));
  return (
    <>
      <div className={`hidden md:block ${DESPLAZA_TABLA}`}>
        <table className="w-full border-collapse">
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th scope="col" className={`${TH} w-10`}>
                <input
                  type="checkbox"
                  className={CASILLA}
                  aria-label="Seleccionar esta página"
                  checked={todas}
                  ref={(el) => { if (el) el.indeterminate = algunas && !todas; }}
                  onChange={(event) => onAlternarPagina(event.target.checked)}
                />
              </th>
              <th scope="col" className={TH_NOMBRE}>Candidato y origen</th>
              {global && <th scope="col" className={TH}>Vacante</th>}
              <th scope="col" className={TH}>Etapa</th>
              <th scope="col" className={TH}>Postulación</th>
              <th scope="col" className={TH}>Última actividad</th>
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acción</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr
                key={c.id}
                data-candidato={c.id}
                data-ultimo={marcada === String(c.id) ? "" : undefined}
                className={`${FILA_CLIC} ${seleccion.has(c.id) ? "bg-blue-50/70" : marcada === String(c.id) ? "bg-blue-50/60" : ""}`}
                onClick={(event) => {
                  if (!event.target.closest("button, a, input")) onAbrir(c);
                }}
              >
                <td>
                  <input type="checkbox" className={CASILLA} aria-label={`Seleccionar a ${c.name}`} checked={seleccion.has(c.id)} onChange={() => onAlternar(c)} />
                </td>
                <td className={CELDA_NOMBRE}>
                  <button type="button" className="flex flex-col text-left hover:text-[#2563eb]" onClick={() => onAbrir(c)}>
                    <span>{c.name}</span>
                    <span className={`text-[12px] font-normal ${SECUNDARIO}`}>{origenDe(c)}</span>
                  </button>
                </td>
                {global && <td>{c.vacancyTitle || <span className={SECUNDARIO}>Sin vacante</span>}</td>}
                <td><Badge stage={c.stage} /></td>
                <td className="tabular-nums">{formatDate(c.submittedAt)}</td>
                <td className="tabular-nums">{formatDate(c.lastActivity)}</td>
                <td className={CELDA_ACCIONES}><BotonFila candidate={c} onAbrir={onAbrir} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="m-0 flex list-none flex-col p-0 md:hidden" aria-label="Candidatos">
        {rows.map((c) => (
          <li
            key={c.id}
            data-candidato={c.id}
            className={`flex items-start gap-1 border-t border-gray-100 py-1 pl-1 pr-3 first:border-t-0 ${
              seleccion.has(c.id) ? "bg-blue-50/70" : marcada === String(c.id) ? "bg-blue-50/60" : ""
            }`}
          >
            <label className="grid h-11 w-11 shrink-0 place-items-center">
              <span className="sr-only">Seleccionar a {c.name}</span>
              <input type="checkbox" className={CASILLA} checked={seleccion.has(c.id)} onChange={() => onAlternar(c)} />
            </label>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-2 text-[13px] text-slate-700">
              <button type="button" onClick={() => onAbrir(c)} className="min-h-11 text-left">
                <Person candidate={c} />
              </button>
              <span className={SECUNDARIO}>{global ? `${c.vacancyTitle || "Sin vacante"} · ` : ""}{origenDe(c)}</span>
              <span className="flex w-full flex-wrap items-center justify-between gap-2">
                <Badge stage={c.stage} />
                <span className="tabular-nums text-slate-500">{formatDate(c.lastActivity)}</span>
              </span>
              <BotonFila candidate={c} onAbrir={onAbrir} className="w-full" />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
