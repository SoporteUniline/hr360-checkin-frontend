"use client";

// Tablas fiscales de la nómina formal (solo administradores de ADAMIA confirman). Cada valor con su cifra, vigencia,
// fuente (DOF, SAT, IMSS) y estado; «Confirmar» guarda que un contador lo cotejó contra la publicación oficial.
// Mientras haya valores del año por confirmar, ninguna empresa puede encender la nómina formal.
// Backend: GET /checador/nomina/tablas-fiscales · POST /checador/nomina/tablas-fiscales/confirmar
// (hr360-checkin-backend/docs/nomina-formal.md). Es una página, no una ventana; letra de 16 px o más y botones de 48 px.
// (28/11/2026, revisión de la contadora) Muestra quién confirmó cada valor (desde el código: la contadora de Uniline, con
// fecha y fuente; o desde aquí), los AVISOS DE VENCIMIENTO (90 días antes: salario mínimo el 1 de enero, UMA el 1 de
// febrero, ISR y subsidio cuando se publican), los años futuros ya cargados (cesantía y vejez 2027–2030) y el
// procedimiento anual. Secciones nuevas con el estilo ADAMIA (TarjetaAdamia + CajaBlanca + EtiquetaEstado).
import { useState } from "react";
import { CalendarClock, History } from "lucide-react";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { Aviso, BOTON, CAMPO, Etiqueta } from "@/components/nomina/PiezasFormal";
import TarjetaAdamia, { CajaBlanca } from "@/components/formulario/TarjetaAdamia";
import EtiquetaEstado from "@/components/formulario/EtiquetaEstado";
import { ESTADO_TABLA, ESTADO_VENCIMIENTO, agruparTablas, avisosVencimiento, fechaLarga, separarFuturos, textoConfirmacion, vigencia } from "@/lib/nomina/formal.mjs";

const get = (url) => axios.get(url).then((r) => r.data);
const mensaje = (e, d) => e?.response?.data?.error || d;

function Fuente({ fuente }) {
  if (!fuente) return null;
  return (
    <div className="grid gap-1 text-base text-slate-700">
      <p><b className="text-[#0B1033]">Fuente ({fuente.tipo}):</b> {fuente.referencia}</p>
      {fuente.url ? <a href={fuente.url} target="_blank" rel="noopener noreferrer" className="w-fit break-all font-bold text-[#1D3FB8] underline">Publicación oficial</a> : null}
      {(fuente.secundarias ?? []).length ? (
        <details>
          <summary className="cursor-pointer font-bold text-[#0B1033]">Fuentes secundarias ({fuente.secundarias.length})</summary>
          <ul className="mt-1 grid gap-1 pl-4">
            {fuente.secundarias.map((s) => <li key={s} className="break-all">{/^https:\/\//.test(s) ? <a href={s} target="_blank" rel="noopener noreferrer" className="underline">{s}</a> : s}</li>)}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

// Avisos de vencimiento: lo que falta cargar o confirmar antes de que una nómina lo necesite.
function Vencimientos({ lista }) {
  const avisos = avisosVencimiento(lista);
  return (
    <TarjetaAdamia idTitulo="titulo-vencimientos" titulo="Avisos de vencimiento" subtitulo="Con 90 días de anticipación. Sin la tabla vigente, la nómina formal de ese periodo no se calcula." icono={CalendarClock}>
      <CajaBlanca className="grid gap-3 p-4 lg:p-5" data-vencimientos>
        {avisos.length === 0 ? <p className="font-bold text-emerald-900">Todas las tablas están cargadas y confirmadas para los próximos 90 días.</p> : (
          <ul className="grid gap-3">
            {avisos.map((v) => {
              const e = ESTADO_VENCIMIENTO[v.estado] ?? ESTADO_VENCIMIENTO.por_vencer;
              return (
                <li key={v.serie} className="grid gap-1.5 border-b border-slate-100 pb-3 last:border-0 last:pb-0" data-vencimiento={v.serie}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-bold">{v.nombre}</h3>
                    <EtiquetaEstado tono={e.tono}>{e.texto}</EtiquetaEstado>
                  </div>
                  <p>{v.mensaje}</p>
                  {v.estado !== "cargada_por_confirmar" ? <p className="text-slate-700">Falta desde el {fechaLarga(v.falta_desde)} · Se carga en {v.carga}</p>
                    : <p className="text-slate-700">Por confirmar: {(v.por_confirmar ?? []).length} valor{(v.por_confirmar ?? []).length === 1 ? "" : "es"}.</p>}
                </li>
              );
            })}
          </ul>
        )}
      </CajaBlanca>
    </TarjetaAdamia>
  );
}

// Qué se publica, quién, cuándo y dónde se carga (backend docs/nomina-formal.md §11).
function Procedimiento({ lista }) {
  if (!lista?.length) return null;
  return (
    <TarjetaAdamia idTitulo="titulo-procedimiento" titulo="Cómo se actualizan cada año" subtitulo="Con la publicación oficial: cargar la fila del año nuevo, cotejarla con el contador y confirmarla" icono={History}>
      <CajaBlanca className="p-4 lg:p-5">
        <dl className="grid gap-3" data-procedimiento>
          {lista.map((v) => (
            <div key={v.serie} className="grid gap-0.5 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
              <dt className="font-bold">{v.nombre} · {v.cambia}</dt>
              <dd className="text-slate-700">{v.publica}. Se carga en {v.carga}.</dd>
            </div>
          ))}
        </dl>
      </CajaBlanca>
    </TarjetaAdamia>
  );
}

function Grupo({ g, i, data, confirmar }) {
  return (
    <section aria-labelledby={`grupo-${i}`} className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`grupo-${i}`} className="text-2xl font-bold">{g.grupo}</h2>
        {g.pendientes ? <Etiqueta tono="ambar">{g.pendientes} por confirmar</Etiqueta> : <Etiqueta tono="verde">Todo confirmado</Etiqueta>}
      </div>
      <ul className="grid gap-3">{g.valores.map((v) => <Valor key={v.clave} v={v} puede={data.puede_confirmar && data.disponible} alConfirmar={confirmar} />)}</ul>
    </section>
  );
}

function Valor({ v, puede, alConfirmar }) {
  const [nota, setNota] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const e = ESTADO_TABLA[v.estado] ?? ESTADO_TABLA.por_confirmar;
  return (
    <li className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5" data-valor={v.clave}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <h3 className="text-lg font-bold text-[#0B1033]">{v.nombre}</h3>
          <p className="text-base text-slate-700">Vigencia: {vigencia(v)}</p>
        </div>
        <Etiqueta tono={e.tono}>{e.texto}</Etiqueta>
      </div>
      <p className="break-words text-base text-[#0B1033]" data-cifra>{v.texto}</p>
      {v.nota ? <p className="text-base text-amber-900">{v.nota}</p> : null}
      <Fuente fuente={v.fuente} />
      {v.confirmacion ? (
        <div className="grid gap-1 text-base text-emerald-900" data-confirmacion={v.confirmacion.origen ?? "panel"}>
          <p>{textoConfirmacion(v.confirmacion)}</p>
          {v.confirmacion.fuente && v.confirmacion.nota ? <p className="text-slate-700">{v.confirmacion.nota}</p> : null}
        </div>
      ) : null}
      {puede && v.estado !== "confirmado" ? (
        <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="grid gap-1.5 text-base font-bold">
            Nota (opcional)
            <input className={CAMPO} value={nota} maxLength={300} placeholder="Quién lo cotejó y contra qué" onChange={(x) => setNota(x.target.value)} />
          </label>
          <button type="button" className={BOTON} disabled={ocupado} aria-label={`Confirmar ${v.nombre}`}
            onClick={async () => { setOcupado(true); await alConfirmar(v, nota); setOcupado(false); }}>
            Confirmar
          </button>
        </div>
      ) : null}
    </li>
  );
}

export default function TablasFiscalesPage() {
  const { enqueueSnackbar } = useSnackbar();
  const { data, error, isLoading, mutate } = useSWR("/checador/nomina/tablas-fiscales", get);

  const confirmar = async (v, nota) => {
    try {
      await axios.post("/checador/nomina/tablas-fiscales/confirmar", { clave: v.clave, huella: v.huella, nota: nota || null });
      enqueueSnackbar(`${v.nombre}: confirmado.`, { variant: "success" });
    } catch (e) {
      enqueueSnackbar(mensaje(e, "No se pudo confirmar."), { variant: "error" });
    } finally {
      await mutate();
    }
  };

  const grupos = agruparTablas(data?.valores ?? []);
  const { actuales, futuros } = separarFuturos(grupos, data?.anio);
  const pendientesFuturos = futuros.reduce((t, g) => t + g.pendientes, 0);
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-5 text-base text-[#0B1033]" data-pagina="tablas-fiscales">
      <header className="grid gap-2">
        <h1 className="text-3xl font-bold">Tablas fiscales de la nómina</h1>
        <p className="text-[17px] text-slate-700">UMA, salario mínimo, tarifa del ISR, subsidio para el empleo y cuotas del IMSS con su vigencia y su fuente. Confirma cada valor solo después de que un contador lo coteje contra la publicación oficial.</p>
      </header>
      {error ? <Aviso tono="rojo">{mensaje(error, "No se pudieron cargar las tablas.")}</Aviso> : isLoading || !data ? <p role="status">Cargando…</p> : (
        <>
          <Aviso tono={data.pendientes_anio ? "ambar" : "verde"} titulo={data.pendientes_anio ? `${data.pendientes_anio} valor${data.pendientes_anio === 1 ? "" : "es"} de ${data.anio} por confirmar` : `Las tablas de ${data.anio} están confirmadas`}>
            <p>{data.pendientes_anio ? "Mientras haya valores del año por confirmar, ninguna empresa puede encender la nómina formal." : "Las empresas ya pueden encender la nómina formal."}</p>
          </Aviso>
          {!data.puede_confirmar ? <Aviso tono="azul">Solo un administrador de ADAMIA puede confirmar valores.</Aviso> : null}
          {!data.disponible ? <Aviso tono="rojo">Falta correr la migración de la nómina formal: todavía no se pueden guardar confirmaciones.</Aviso> : null}
          {data.vencimientos ? <Vencimientos lista={data.vencimientos} /> : null}
          {data.revision ? (
            <Aviso tono="azul" titulo="Revisión de la contadora">
              <p>Los valores que confirmó en la «{data.revision.fuente}» vienen confirmados desde el sistema, con su huella: si una cifra cambia, vuelve a «Por confirmar».</p>
            </Aviso>
          ) : null}
          {actuales.map((g, i) => <Grupo key={g.grupo} g={g} i={i} data={data} confirmar={confirmar} />)}
          {futuros.length ? (
            <details className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4" data-futuros>
              <summary className="min-h-12 cursor-pointer content-center text-xl font-bold">Años futuros ya cargados ({futuros.length} tabla{futuros.length === 1 ? "" : "s"}, {pendientesFuturos} por confirmar)</summary>
              <div className="mt-3 grid gap-5">{futuros.map((g, i) => <Grupo key={g.grupo} g={g} i={actuales.length + i} data={data} confirmar={confirmar} />)}</div>
            </details>
          ) : null}
          {data.vencimientos ? <Procedimiento lista={data.vencimientos} /> : null}
        </>
      )}
    </div>
  );
}
