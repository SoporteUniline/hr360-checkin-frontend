"use client";

// Riesgo de rotación por grupo (26/11/2026): sección del tablero de clima. Índice explicable por área o jefe (grupos de
// 2 o más, nunca por persona) con sus 3 factores principales, una recomendación y «Agregar al plan» (plan de acción de
// la última medición de clima, la misma API de siempre). API: GET /riesgo-rotacion · POST /campanias/:id/acciones.
// Homologación (01/12/2026, docs/homologacion.md): sección plana (SeccionFicha) con tabla estándar, una línea por grupo.
// Factores y recomendación van en texto tenue recortado (completo en el tooltip) y en una fila de detalle que se despliega.
import { Fragment, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { useSnackbar } from "notistack";
import { ChevronDown, ChevronUp, ListPlus } from "lucide-react";
import axios from "@/lib/axios";
import { fechaCorta } from "@/lib/clima/modelo.mjs";
import { NIVEL_RIESGO } from "@/lib/clima/inspeccion.mjs";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, ETIQUETA, FILA, FILA_ENCABEZADO, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH,
  TH_ACCIONES, TH_NOMBRE,
} from "@/components/tabla/estandar/estilos";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import { AvisoFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { Cargando, codigoDe, errorDe, get, ruta } from "./ui";

const TITULO = "Riesgo de rotación por grupo";
const Seccion = ({ children, subtitulo = null }) => (
  <SeccionFicha titulo={TITULO} subtitulo={subtitulo} aria-label={TITULO} data-seccion-clima className="min-w-0 text-[13px]">
    {children}
  </SeccionFicha>
);
const textoFactores = (g) => g.principales.map((f) => `${f.nombre}: ${f.texto}`).join(" · ");

export default function RiesgoRotacion({ idEmpresa }) {
  const { enqueueSnackbar } = useSnackbar();
  const { mutate } = useSWRConfig();
  const r = useSWR(ruta("/riesgo-rotacion", idEmpresa), get, { shouldRetryOnError: false, revalidateOnFocus: false });
  const [agregadas, setAgregadas] = useState({});
  const [abierto, setAbierto] = useState(null);
  if (r.error) return codigoDe(r.error) === "SIN_MIGRACION" ? null : <Seccion><p className="text-[13px] text-slate-600">{errorDe(r.error)}</p></Seccion>;
  if (!r.data) return <Seccion><Cargando /></Seccion>;
  const d = r.data;
  const agregar = async (g) => {
    try {
      await axios.post(ruta(`/campanias/${d.medicion.id}/acciones`, idEmpresa), { texto: g.accion });
      setAgregadas((x) => ({ ...x, [g.clave]: true }));
      enqueueSnackbar("Agregada al plan de acción. Asígnale responsable y fecha.", { variant: "success" });
      mutate((k) => typeof k === "string" && k.includes("/tablero"));
    } catch (e) {
      if (codigoDe(e) === "DUPLICADA") setAgregadas((x) => ({ ...x, [g.clave]: true }));
      enqueueSnackbar(errorDe(e), { variant: codigoDe(e) === "DUPLICADA" ? "info" : "error" });
    }
  };
  const columnas = 7;
  return (
    <Seccion subtitulo={(
      <>
        Por {d.agruparPor === "jefe" ? "jefe directo" : "área"}, con {d.medicion ? `el clima de «${d.medicion.nombre}»` : "sin encuesta de clima cerrada"}
        {d.periodo ? ` y asistencias del ${fechaCorta(d.periodo.inicio)} al ${fechaCorta(d.periodo.fin)}` : ""}. Grupos de {d.umbral} personas o más; nunca por persona.
      </>
    )}>
      {d.sinAsistencias ? <div className="mb-3"><AvisoFicha>No se pudieron leer las asistencias: el índice usa solo clima y antigüedad.</AvisoFicha></div> : null}
      <div className={TARJETA_TABLA}>
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse" aria-label="Grupos con riesgo de rotación">
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th scope="col" className={TH_NOMBRE}>{d.agruparPor === "jefe" ? "Jefe directo" : "Área"}</th>
                <th scope="col" className={`${TH} text-right`}>Personas</th>
                <th scope="col" className={TH}>Riesgo</th>
                <th scope="col" className={TH}>Índice</th>
                <th scope="col" className={TH}>Factores principales</th>
                <th scope="col" className={TH}>Recomendación</th>
                <th scope="col" className={TH_ACCIONES}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {!d.grupos.length ? (
                <tr><td colSpan={columnas} className={SIN_DATOS}>Aún no hay grupos con datos suficientes.</td></tr>
              ) : d.grupos.slice(0, 6).map((g) => {
                const n = NIVEL_RIESGO[g.nivel];
                const ya = Boolean(agregadas[g.clave]);
                const desplegado = abierto === g.clave;
                return (
                  <Fragment key={g.clave}>
                    <tr className={FILA} data-grupo={g.clave}>
                      <td className={`${CELDA_NOMBRE} max-w-[200px] truncate`} title={g.nombre}>{g.nombre}</td>
                      <td className="text-right">{g.n}</td>
                      <td><span className={`${ETIQUETA} ${n.clase}`}>{n.texto} · {g.indice}</span></td>
                      <td>
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`Índice ${g.indice} de 100`}>
                          <div className="h-full rounded-full" style={{ width: `${g.indice}%`, background: n.barra }} />
                        </div>
                      </td>
                      <td className={`max-w-[340px] truncate ${SECUNDARIO}`} title={textoFactores(g)}>
                        <ol className="inline">
                          {g.principales.map((f, i) => (
                            <li key={f.clave} className="inline">
                              {i ? " · " : ""}<strong className="font-semibold text-slate-500">{f.nombre}:</strong> {f.texto}
                            </li>
                          ))}
                        </ol>
                      </td>
                      <td className={`max-w-[280px] truncate ${SECUNDARIO}`} title={g.recomendacion}>{g.recomendacion}</td>
                      <td className={CELDA_ACCIONES}>
                        <AccionesFila acciones={[
                          { accion: "ver", Icono: desplegado ? ChevronUp : ChevronDown, etiqueta: desplegado ? "Ocultar factores y recomendación" : "Ver factores y recomendación",
                            "aria-expanded": desplegado, onClick: () => setAbierto(desplegado ? null : g.clave) },
                          d.medicion ? { accion: "agregar", Icono: ListPlus, etiqueta: ya ? "Ya está en el plan" : "Agregar al plan", disabled: ya, onClick: () => agregar(g) } : null,
                        ]} />
                      </td>
                    </tr>
                    {desplegado ? (
                      <tr className="border-b border-gray-100 bg-slate-50/60 text-[13px] text-slate-700">
                        <td colSpan={columnas} className="px-4 py-3">
                          <div className="max-w-3xl space-y-2 whitespace-normal">
                            <p className="font-semibold text-slate-800">Factores principales</p>
                            <ol className="list-decimal space-y-1 pl-5">
                              {g.principales.map((f) => (
                                <li key={f.clave}><span className="font-semibold text-slate-800">{f.nombre}:</span> {f.texto}</li>
                              ))}
                            </ol>
                            <p><span className="font-semibold text-slate-800">Recomendación:</span> {g.recomendacion}</p>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-3 text-[13px] text-slate-500">{d.nota}</p>
    </Seccion>
  );
}
