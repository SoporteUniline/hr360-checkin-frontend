"use client";

// Encuestas de ciclo de vida (26/11/2026): ingreso a 30 y 90 días y salida al registrar la baja. Se encienden aquí y se
// mandan solas (job diario y al dar de baja), con liga personal y anónimas. API: GET /ciclo-vida · PUT /ciclo-vida/:ciclo.
// Homologación (01/12/2026, docs/homologacion.md): sección plana (SeccionFicha) con tabla estándar, una línea por encuesta;
// «cuándo se manda» en texto tenue recortado (completo en el tooltip) y el encendido como interruptor compacto en su columna.
import useSWR from "swr";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { CICLOS } from "@/lib/clima/inspeccion.mjs";
import {
  CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO, TARJETA_TABLA, TH, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { Cargando, codigoDe, errorDe, get, ruta } from "./ui";

const TITULO = "Encuestas de ciclo de vida";
const Seccion = ({ children, subtitulo = null }) => (
  <SeccionFicha titulo={TITULO} subtitulo={subtitulo} aria-label={TITULO} data-seccion-clima className="min-w-0 text-[13px]">
    {children}
  </SeccionFicha>
);
// Interruptor compacto (36×20) sobre el checkbox nativo: conserva role="switch", teclado y `check()`.
const INTERRUPTOR = [
  "relative h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-slate-300 align-middle transition-colors",
  "checked:bg-[#2563eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2",
  "before:absolute before:left-0.5 before:top-0.5 before:h-4 before:w-4 before:rounded-full before:bg-white before:shadow-sm",
  "before:transition-transform before:content-[''] checked:before:translate-x-4",
].join(" ");

export default function CicloVida({ idEmpresa }) {
  const { enqueueSnackbar } = useSnackbar();
  const c = useSWR(ruta("/ciclo-vida", idEmpresa), get, { shouldRetryOnError: false });
  if (c.error) return codigoDe(c.error) === "SIN_MIGRACION" ? null : <Seccion><p className="text-[13px] text-slate-600">{errorDe(c.error)}</p></Seccion>;
  if (!c.data) return <Seccion><Cargando /></Seccion>;
  const cambiar = async (ciclo, activo) => {
    c.mutate({ ...c.data, ciclos: c.data.ciclos.map((x) => (x.ciclo === ciclo ? { ...x, activo } : x)) }, false);
    try {
      await axios.put(ruta(`/ciclo-vida/${ciclo}`, idEmpresa), { activo });
      enqueueSnackbar(activo ? "Encendida: se mandará sola." : "Apagada.", { variant: "success" });
    } catch (e) {
      enqueueSnackbar(errorDe(e), { variant: "error" });
    }
    c.mutate();
  };
  return (
    <Seccion subtitulo={`Se mandan solas por correo con una liga personal. Son anónimas: las respuestas se juntan por trimestre y se ven al cerrar (con ${c.data.diasParaContestar} días para contestar).`}>
      <div className={TARJETA_TABLA}>
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse" aria-label="Lista de encuestas de ciclo de vida">
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th scope="col" className={TH_NOMBRE}>Encuesta</th>
                <th scope="col" className={TH}>Cuándo se manda</th>
                <th scope="col" className={`${TH} text-right`}>Preguntas</th>
                <th scope="col" className={`${TH} text-right`}>Duración</th>
                <th scope="col" className={`${TH} text-right`}>Enviadas</th>
                <th scope="col" className={TH}>Encuesta abierta</th>
                <th scope="col" className={TH}>Encendida</th>
              </tr>
            </thead>
            <tbody>
              {c.data.ciclos.map((x) => {
                const info = CICLOS[x.ciclo];
                const abierta = x.encuestas.find((e) => e.estado === "activa");
                return (
                  <tr key={x.ciclo} className={FILA} data-ciclo={x.ciclo}>
                    <td className={CELDA_NOMBRE}>{info.titulo}</td>
                    <td className={`max-w-[320px] truncate ${SECUNDARIO}`} title={info.cuando}>{info.cuando}</td>
                    <td className="text-right">{x.plantilla.preguntas}</td>
                    <td className="text-right">{x.plantilla.minutos} min</td>
                    <td className="text-right" title={`${x.enviadas} enviada${x.enviadas === 1 ? "" : "s"}`}>{x.enviadas}</td>
                    <td>
                      {abierta ? (
                        <span className="inline-flex items-center gap-2">
                          <span className={etiqueta("exito")}>Abierta</span>
                          <span className="max-w-[260px] truncate" title={`${abierta.nombre}: ${abierta.contestadas} de ${abierta.invitados}`}>
                            {abierta.nombre}: {abierta.contestadas} de {abierta.invitados}
                          </span>
                        </span>
                      ) : <span className={VACIO}>—</span>}
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        role="switch"
                        aria-checked={x.activo}
                        aria-label={`Envío automático: ${info.titulo}`}
                        title={x.activo ? "Encendida: se manda sola" : "Apagada"}
                        className={INTERRUPTOR}
                        checked={x.activo}
                        onChange={(e) => cambiar(x.ciclo, e.target.checked)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Seccion>
  );
}
