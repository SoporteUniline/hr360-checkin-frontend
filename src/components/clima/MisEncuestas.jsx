"use client";

// Mis encuestas: las encuestas abiertas para mí y contestar una pregunta por pantalla. La misma pantalla sirve para
//   - el empleado: /empleado/panel/encuestas (app del empleado);
//   - RH o el dueño que también son empleados: /panel/mis-encuestas (panel), con la empresa de cada encuesta.
// Quién contesta lo decide el servidor con la sesión; aquí solo va la empresa (validada contra la sesión).
import { useEffect } from "react";
import Link from "next/link";
import useSWR, { useSWRConfig } from "swr";
import { PencilLine } from "lucide-react";
import axios from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";
import { EncabezadoPagina } from "@/components/formulario";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { AVISO_CAMBIO_MINIMO, AVISO_PRIVACIDAD_CLIMA, fechaCorta } from "@/lib/clima/modelo.mjs";
import { RUTA_EMPLEADO, RUTA_PANEL, rutaEncuesta } from "@/lib/clima/pendientes.mjs";
import { BASE, Cargando, Vacio, codigoDe, errorDe, get } from "./ui";
import { LLAVE_MIS_ENCUESTAS } from "./AvisoEncuestas";
import Contestar from "./Contestar";
import EquipoClima, { ListaEquipo } from "./EquipoClima";
import MisAcciones from "./MisAcciones";
import PoliticaAcuse from "./PoliticaAcuse";

const AVISO_ANONIMA = `Tu opinión cuenta. ${AVISO_PRIVACIDAD_CLIMA}`;

// Aviso del cambio de regla (25/11/2026, aprobado por el dueño): quien contestó cuando se prometía «solo grupos de 5 o
// más» se entera aquí, sin correos nuevos. En el panel va como AvisoFicha (13 px, estándar de homologación).
function AvisoCambio({ enPanel = false }) {
  if (enPanel)
    return (
      <div data-aviso-cambio-clima>
        <AvisoFicha>{AVISO_CAMBIO_MINIMO}</AvisoFicha>
      </div>
    );
  return (
    <p role="note" data-aviso-cambio-clima className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[13.5px] text-amber-950">
      {AVISO_CAMBIO_MINIMO}
    </p>
  );
}

// Panel: errores y avisos en AvisoFicha (13 px) en lugar de la tarjeta punteada de la app del empleado.
function Estado({ enPanel, titulo, texto, volver = null, tono = "error" }) {
  if (!enPanel)
    return (
      <Vacio titulo={titulo} texto={texto}>
        {volver ? (
          <Link href={volver} className="font-semibold text-brand">
            Volver
          </Link>
        ) : null}
      </Vacio>
    );
  return (
    <AvisoFicha tono={tono} accion={volver ? { href: volver, texto: "Volver" } : null}>
      <strong className="font-semibold">{titulo}.</strong> {texto}
    </AvisoFicha>
  );
}

const tipoEncuesta = (e) => (e.tipo === "nom035" ? "NOM-035 · cuestionario oficial" : "Encuesta de clima");

// Panel (homologación 01/12/2026): las encuestas en una tabla estándar (una línea por encuesta, «Contestar» en la columna
// de acciones). Las contestadas siguen a la vista, con su etiqueta.
function TablaEncuestas({ base, pendientes, hechas, varias, nombreEmpresa }) {
  const filas = [...pendientes, ...hechas];
  const columnas = varias ? 6 : 5;
  return (
    <div className={TARJETA_TABLA}>
      <div className={DESPLAZA_TABLA}>
        <table className="w-full" data-mis-encuestas-tabla>
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th className={TH_NOMBRE}>Encuesta</th>
              {varias ? <th className={TH}>Empresa</th> : null}
              <th className={TH}>Tipo</th>
              <th className={TH}>Cierra</th>
              <th className={TH}>Estado</th>
              <th className={TH_ACCIONES}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {!filas.length ? (
              <tr>
                <td colSpan={columnas} className={SIN_DATOS}>
                  No tienes encuestas pendientes. Cuando tu empresa lance una, aparecerá aquí.
                </td>
              </tr>
            ) : (
              filas.map((e) => (
                <tr key={`${e.empresa}-${e.id}`} className={FILA}>
                  <td className={CELDA_NOMBRE}>
                    {e.contestada ? (
                      e.nombre
                    ) : (
                      <Link href={rutaEncuesta(base, e)} className="hover:text-[#2563eb] hover:underline">
                        {e.nombre}
                      </Link>
                    )}
                  </td>
                  {varias ? <td>{nombreEmpresa(e.empresa) ?? "—"}</td> : null}
                  <td>{tipoEncuesta(e)}</td>
                  <td>{fechaCorta(e.cierra_el)}</td>
                  <td>
                    <span className={etiqueta(e.contestada ? "exito" : "aviso")}>{e.contestada ? "Contestada" : "Por contestar"}</span>
                  </td>
                  <td className={CELDA_ACCIONES}>
                    {e.contestada ? null : (
                      <AccionesFila acciones={[{ accion: "contestar", etiqueta: "Contestar", Icono: PencilLine, href: rutaEncuesta(base, e) }]} />
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Lista({ base, enPanel, empresa }) {
  const { dataUser } = useAuth();
  const { data, error } = useSWR(LLAVE_MIS_ENCUESTAS, get, {
    shouldRetryOnError: false,
  });
  if (error)
    return codigoDe(error) === "SIN_FICHA" || codigoDe(error) === "FICHA_DUPLICADA" ? (
      <Estado enPanel={enPanel} titulo="No encontramos tu ficha de empleado" texto={errorDe(error)} />
    ) : (
      <Estado enPanel={enPanel} titulo="No se pudieron cargar tus encuestas" texto={errorDe(error)} />
    );
  if (!data) return <Cargando />;
  const pendientes = data.encuestas.filter((e) => !e.contestada);
  const hechas = data.encuestas.filter((e) => e.contestada);
  // Con fichas en varias empresas se dice de cuál es cada encuesta.
  const varias = new Set(data.encuestas.map((e) => e.empresa)).size > 1;
  const nombreEmpresa = (id) => dataUser?.empresas_detalle?.find((x) => Number(x.id_empresa) === Number(id))?.nombre;
  if (enPanel)
    return (
      <div className="space-y-5">
        <AvisoCambio enPanel />
        {!pendientes.length && hechas.length ? <p className="text-[13px] text-slate-500">No tienes encuestas pendientes.</p> : null}
        <TablaEncuestas base={base} pendientes={pendientes} hechas={hechas} varias={varias} nombreEmpresa={nombreEmpresa} />
        {/* Jefes: resultados de su equipo (encuestas cerradas). Responsables: sus acciones. No aparecen si no aplica. */}
        <ListaEquipo base={base} empresa={empresa} />
        <MisAcciones empresa={empresa} />
      </div>
    );
  return (
    <div className="space-y-4 p-4 pb-24">
      <h1 className="text-xl font-extrabold text-slate-900">Encuestas</h1>
      <p className="text-[14px] text-slate-600">{AVISO_ANONIMA}</p>
      <AvisoCambio />
      {!pendientes.length ? (
        <Vacio titulo="No tienes encuestas pendientes" texto="Cuando tu empresa lance una, aparecerá aquí." />
      ) : (
        <ul className="space-y-2">
          {pendientes.map((e) => (
            <li key={`${e.empresa}-${e.id}`} className="min-w-0">
              <Link
                href={rutaEncuesta(base, e)}
                className="block rounded-2xl border border-slate-200 bg-white p-4 hover:border-slate-300 active:bg-slate-50"
              >
                <p className="break-words text-[16px] font-bold text-slate-900">{e.nombre}</p>
                <p className="mt-1 text-[13px] text-slate-500">
                  {varias && nombreEmpresa(e.empresa) ? `${nombreEmpresa(e.empresa)} · ` : ""}
                  {tipoEncuesta(e)} · cierra el {fechaCorta(e.cierra_el)}
                </p>
                <span className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-brand px-4 text-sm font-bold text-white">
                  Contestar
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {hechas.length ? (
        <p className="text-[13px] text-slate-500">Ya contestaste: {hechas.map((e) => e.nombre).join(", ")}. ¡Gracias!</p>
      ) : null}
      {/* Jefes: resultados de su equipo (encuestas cerradas). Responsables: sus acciones. No aparecen si no aplica. */}
      <ListaEquipo base={base} empresa={empresa} />
      <MisAcciones empresa={empresa} />
      {/* NOM-035 (26/11/2026): la política de la empresa para leer y acusar de leído (solo la app del empleado). */}
      <PoliticaAcuse />
    </div>
  );
}

// Contestar ocupa toda la pantalla (encima del menú y de la barra de la app) para que se lea grande y nada tape
// «Anterior / Siguiente». «‹ Encuestas» regresa a la lista.
function PantallaCompleta({ base, titulo, children }) {
  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, []);
  return (
    <div className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-white" data-encuesta-pantalla-completa>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 py-2">
          <Link href={base} className="inline-flex min-h-11 shrink-0 items-center text-[17px] font-semibold text-brand">
            ‹ Encuestas
          </Link>
          <p className="min-w-0 flex-1 truncate text-right text-[15px] font-bold text-slate-700">{titulo}</p>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col">{children}</div>
    </div>
  );
}

function Encuesta({ id, empresa, base }) {
  const { mutate } = useSWRConfig();
  const sufijo = empresa ? `?empresa=${empresa}` : "";
  const { data, error } = useSWR(`${BASE}/encuestas/${id}${sufijo}`, get, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });
  const enPanel = base === RUTA_PANEL;
  if (error) return <Estado enPanel={enPanel} titulo="No se pudo abrir la encuesta" texto={errorDe(error)} volver={base} />;
  if (!data) return <Cargando />;
  if (data.contestada) return <Estado enPanel={enPanel} titulo="Ya contestaste esta encuesta" texto="¡Gracias por tu tiempo!" volver={base} tono="aviso" />;
  // Al enviar se actualiza la lista, el aviso y el número del menú (misma llave SWR).
  const enviar = (cuerpo) =>
    axios.post(`${BASE}/encuestas/${id}/respuestas${sufijo}`, cuerpo).then((r) => {
      mutate(LLAVE_MIS_ENCUESTAS);
      return r;
    });
  return (
    <PantallaCompleta base={base} titulo={data.encuesta.nombre}>
      <Contestar encuesta={data.encuesta} alEnviar={enviar} pantallaCompleta />
    </PantallaCompleta>
  );
}

// base: RUTA_EMPLEADO (app del empleado) o RUTA_PANEL (panel de RH o dueño). equipo: id de una medición para la vista
// del jefe (…/equipo/<id>).
export default function MisEncuestas({ id, empresa = null, base = RUTA_EMPLEADO, equipo = null }) {
  const enPanel = base === RUTA_PANEL;
  const contenido = equipo ? (
    <EquipoClima id={equipo} base={base} empresa={empresa} />
  ) : id ? (
    <Encuesta id={id} empresa={empresa} base={base} />
  ) : (
    <Lista base={base} enPanel={enPanel} empresa={empresa} />
  );
  if (!enPanel) return contenido;
  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo="Mis encuestas" descripcion={AVISO_ANONIMA} />
      {contenido}
    </div>
  );
}
