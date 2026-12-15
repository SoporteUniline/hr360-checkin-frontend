"use client";

// «Gente que Suma», la edición mensual de marketing (05/12/2026, docs/marketing-rh.md). Se prepara sola el primer martes
// (o con «Preparar la de este mes») y SIEMPRE espera tu aprobación: aquí se revisa la tendencia y su fuente, se editan los
// textos, «Nuevo en ADAMIA» y la pregunta rápida, se aprueba y envía, y se ven las respuestas.
import { useEffect, useState } from "react";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { fetcherWithToken } from "@/lib/fetcher";
import { borradorEdicion, cambiosEdicion, editable, enCursoMensual, erroresEdicion, estadoEdicion, textoMes } from "@/lib/newsletter/marketing.mjs";
import { fechaLarga } from "@/lib/newsletter/reglas.mjs";
import { Aviso, CAMPO, Insignia, PELIGRO, PRIMARIO, SECUNDARIO, TARJETA, pedir } from "./ui";

const AREA = `${CAMPO} min-h-24 py-3`;
const ESTADO_LEY = { vigente: "Vigente", aprobado_con_fecha: "Aprobado", en_discusion: "En discusión", propuesta: "Propuesta" };

function Campo({ id, etiqueta, error, children, ayuda }) {
  return (
    <div className="grid min-w-0 gap-1">
      <label htmlFor={id} className="font-bold">{etiqueta}</label>
      {children}
      {ayuda ? <p className="text-[#4B5563]">{ayuda}</p> : null}
      {error ? <p role="alert" className="font-bold text-[#B91C1C]">{error}</p> : null}
    </div>
  );
}

function Edicion({ resumen, listas, configuracion, suscriptores, alCambiar }) {
  const { data, mutate } = useSWR(`/checador/newsletter/marketing/${resumen.id}`, fetcherWithToken, { refreshInterval: enCursoMensual(resumen) ? 5000 : 0 });
  const e = data?.edicion;
  const c = e?.contenido;
  const [b, setB] = useState(() => borradorEdicion(c ?? {}));
  const [tocado, setTocado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [confirmar, setConfirmar] = useState(null);
  useEffect(() => { if (c) setB(borradorEdicion(c)); }, [c]);
  if (!e) return <p className="rounded-2xl border border-[#D8DEEB] bg-white p-6" role="status">Cargando la edición…</p>;
  const est = estadoEdicion(e);
  const puedeEditar = editable(e);
  const errores = erroresEdicion(b, { conEncuesta: Boolean(configuracion?.encuesta) });
  const cambios = c ? cambiosEdicion(b, c) : {};
  const hayCambios = Object.keys(cambios).length > 0;
  const set = (k) => (ev) => setB((x) => ({ ...x, [k]: ev.target.type === "checkbox" ? ev.target.checked : ev.target.value }));
  const accion = async (fn, exito) => {
    setOcupado(true);
    try { await fn(); enqueueSnackbar(exito, { variant: "success" }); setConfirmar(null); await mutate(); alCambiar(); } catch (err) { enqueueSnackbar(err.message, { variant: "error" }); } finally { setOcupado(false); }
  };
  const guardar = () => { setTocado(true); if (Object.keys(errores).length) return; accion(() => pedir(`/marketing/${e.id}`, { method: "PUT", body: JSON.stringify(cambios) }), "Cambios guardados."); };
  const r = data?.resultados;

  return (
    <section className={TARJETA} aria-labelledby="titulo-edicion" data-edicion={e.id}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-1">
          <h2 id="titulo-edicion" className="text-[1.25rem] font-bold">Gente que Suma · {textoMes(e.mes)}</h2>
          <p className="text-[#4B5563]">{e.generado_en ? `Preparada el ${fechaLarga(e.generado_en)}` : "Preparándose…"}{e.estado === "enviado" ? ` · ${e.enviados} enviados` : ""}</p>
        </div>
        <Insignia tono={est.tono}>{est.texto}</Insignia>
      </div>
      {e.error ? <Aviso tono="peligro" titulo="No se pudo preparar">{e.error}</Aviso> : null}
      {e.estado === "borrador" && !e.error ? <Aviso tono="info" titulo="Nunca se envía sola">Esta edición sale solo cuando presionas «Aprobar y enviar». Revisa la tendencia y su fuente antes.</Aviso> : null}

      {c ? (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Campo id="gqs-asunto" etiqueta="Asunto del correo" error={tocado && errores.asunto}>
              <input id="gqs-asunto" className={`${CAMPO} h-12`} value={b.asunto} maxLength={150} onChange={set("asunto")} disabled={!puedeEditar} />
            </Campo>
            <Campo id="gqs-intro" etiqueta="Introducción">
              <textarea id="gqs-intro" className={AREA} value={b.introduccion} maxLength={500} onChange={set("introduccion")} disabled={!puedeEditar} />
            </Campo>
          </div>

          <fieldset className="grid min-w-0 gap-3 rounded-xl border border-[#E5E9F2] p-4">
            <legend className="px-1 font-bold">Tendencia del mes</legend>
            {c.tendencia ? (
              <>
                <Campo id="gqs-tt" etiqueta="Título" error={tocado && errores.tendencia_titulo}><input id="gqs-tt" className={`${CAMPO} h-12`} value={b.tendencia_titulo} maxLength={140} onChange={set("tendencia_titulo")} disabled={!puedeEditar || b.quitar_tendencia} /></Campo>
                <Campo id="gqs-tx" etiqueta="Texto"><textarea id="gqs-tx" className={AREA} value={b.tendencia_texto} maxLength={700} onChange={set("tendencia_texto")} disabled={!puedeEditar || b.quitar_tendencia} /></Campo>
                <p className="break-words">Fuente: <a className="font-bold text-[#1E40C4] underline" href={c.tendencia.fuente_url} target="_blank" rel="noopener noreferrer">{c.tendencia.fuente_nombre || c.tendencia.fuente_url}</a> <Insignia tono={c.tendencia.tipo_fuente === "oficial" ? "exito" : "neutro"}>{c.tendencia.tipo_fuente === "oficial" ? "Oficial" : "Periodística"}</Insignia>{c.tendencia.fecha_fuente ? ` · ${c.tendencia.fecha_fuente}` : ""}</p>
                {c.tendencia.dato ? (
                  <div className="grid gap-2 rounded-xl bg-[#FFF8DB] p-4">
                    <p><b className="text-[1.5rem]">{c.tendencia.dato.cifra}</b> {c.tendencia.dato.texto}</p>
                    <p className="text-[#4B5563]">La cifra aparece tal cual en su fuente (se comprobó al prepararla); por eso no se edita, solo se puede quitar.</p>
                    {puedeEditar ? <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[#2C56E8]" checked={b.quitar_dato} onChange={set("quitar_dato")} /> Quitar el dato</label> : null}
                  </div>
                ) : <p className="text-[#4B5563]">Sin dato del mes (ninguna cifra se pudo comprobar en su fuente).</p>}
                {puedeEditar ? <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[#2C56E8]" checked={b.quitar_tendencia} onChange={set("quitar_tendencia")} /> Quitar toda la tendencia</label> : null}
              </>
            ) : <p className="text-[#4B5563]">Esta edición va sin tendencia: ninguna propuesta tuvo una fuente verificable (ver «Descartadas»).</p>}
          </fieldset>

          <fieldset className="grid min-w-0 gap-3 rounded-xl border border-[#E5E9F2] p-4">
            <legend className="px-1 font-bold">Lo que viene en la ley</legend>
            <p className="text-[#4B5563]">Sale de la Guía 2027 y de los boletines semanales verificados (no lo escribe la IA). Puedes quitar puntos.</p>
            <ul className="grid gap-2">
              {(c.ley ?? []).map((l, i) => (
                <li key={i} className="flex flex-col gap-2 rounded-lg border border-[#E5E9F2] p-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0 break-words"><Insignia tono={l.estado === "en_discusion" ? "alerta" : "exito"}>{ESTADO_LEY[l.estado] ?? "Vigente"}</Insignia> {l.texto}</span>
                  {puedeEditar ? <label className="flex shrink-0 items-center gap-2"><input type="checkbox" className="size-5 accent-[#B91C1C]" checked={b.ley_quitar.includes(i)} onChange={(ev) => setB((x) => ({ ...x, ley_quitar: ev.target.checked ? [...x.ley_quitar, i] : x.ley_quitar.filter((k) => k !== i) }))} /> Quitar</label> : null}
                </li>
              ))}
            </ul>
          </fieldset>

          <div className="grid gap-4 lg:grid-cols-2">
            <fieldset className="grid min-w-0 gap-3 rounded-xl border border-[#E5E9F2] p-4">
              <legend className="px-1 font-bold">Hazlo bien desde el principio</legend>
              <p><b>{c.recurso?.titulo}</b></p>
              <p className="text-[#4B5563]">{c.recurso?.texto}</p>
              {puedeEditar ? (
                <Campo id="gqs-rec" etiqueta="Cambiar por otro recurso">
                  <select id="gqs-rec" className={`${CAMPO} h-12`} value={b.recurso ?? ""} onChange={set("recurso")}>
                    <option value="">Dejar el actual</option>
                    {(listas?.recursos ?? []).map((x, i) => <option key={x.guia_slug} value={i}>{x.titulo}</option>)}
                  </select>
                </Campo>
              ) : null}
            </fieldset>
            <fieldset className="grid min-w-0 gap-3 rounded-xl border border-[#E5E9F2] p-4">
              <legend className="px-1 font-bold">Nuevo en ADAMIA</legend>
              {puedeEditar ? (
                <Campo id="gqs-nlista" etiqueta="Elegir de la lista">
                  <select id="gqs-nlista" className={`${CAMPO} h-12`} value="" onChange={(ev) => { const n = listas?.novedades?.[Number(ev.target.value)]; if (n) setB((x) => ({ ...x, novedad_titulo: n.titulo, novedad_texto: n.texto, novedad_ruta: n.ruta })); }}>
                    <option value="">Escribirla a mano…</option>
                    {(listas?.novedades ?? []).map((n, i) => <option key={n.ruta} value={i}>{n.titulo}</option>)}
                  </select>
                </Campo>
              ) : null}
              <Campo id="gqs-nt" etiqueta="Título" error={tocado && errores.novedad_titulo}><input id="gqs-nt" className={`${CAMPO} h-12`} value={b.novedad_titulo} maxLength={120} onChange={set("novedad_titulo")} disabled={!puedeEditar} /></Campo>
              <Campo id="gqs-nx" etiqueta="Texto" error={tocado && errores.novedad_texto}><textarea id="gqs-nx" className={AREA} value={b.novedad_texto} maxLength={300} onChange={set("novedad_texto")} disabled={!puedeEditar} /></Campo>
              <Campo id="gqs-nr" etiqueta="Página de adamia.com.mx" error={tocado && errores.novedad_ruta}><input id="gqs-nr" className={`${CAMPO} h-12`} value={b.novedad_ruta} maxLength={121} onChange={set("novedad_ruta")} disabled={!puedeEditar} placeholder="/funcionalidades/nomina" /></Campo>
            </fieldset>
          </div>

          <fieldset className="grid min-w-0 gap-3 rounded-xl border border-[#E5E9F2] p-4">
            <legend className="px-1 font-bold">Pregunta rápida</legend>
            {!configuracion?.encuesta ? <Aviso tono="alerta" titulo="Sin pregunta rápida">Falta correr la migración 20270111_marketing_rh.sql: no hay dónde guardar las respuestas.</Aviso>
              : !configuracion?.enlaces_firmados ? <Aviso tono="alerta" titulo="Sin enlaces firmados">Falta NEWSLETTER_TOKEN_SECRET (o JWT_SECRET) en el servidor: la pregunta saldría sin enlaces.</Aviso> : null}
            {configuracion?.encuesta ? (
              <>
                <Campo id="gqs-ep" etiqueta="Pregunta" error={tocado && errores.encuesta_pregunta}><input id="gqs-ep" className={`${CAMPO} h-12`} value={b.encuesta_pregunta} maxLength={160} onChange={set("encuesta_pregunta")} disabled={!puedeEditar || b.quitar_encuesta} /></Campo>
                <div className="grid gap-2 sm:grid-cols-2">
                  {b.encuesta_opciones.map((o, i) => (
                    <input key={i} aria-label={`Opción ${i + 1}`} className={`${CAMPO} h-12`} value={o} maxLength={60} placeholder={i < 2 ? `Opción ${i + 1}` : `Opción ${i + 1} (opcional)`} disabled={!puedeEditar || b.quitar_encuesta} onChange={(ev) => setB((x) => ({ ...x, encuesta_opciones: x.encuesta_opciones.map((y, k) => (k === i ? ev.target.value : y)) }))} />
                  ))}
                </div>
                {tocado && errores.encuesta_opciones ? <p role="alert" className="font-bold text-[#B91C1C]">{errores.encuesta_opciones}</p> : null}
                {puedeEditar && c.encuesta ? <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[#2C56E8]" checked={b.quitar_encuesta} onChange={set("quitar_encuesta")} /> Enviar sin pregunta</label> : null}
              </>
            ) : null}
            {r?.total ? (
              <div className="grid gap-2" aria-label="Respuestas">
                <p className="font-bold">Respuestas: {r.total}</p>
                {r.opciones.map((o) => (
                  <div key={o.texto} className="grid gap-1">
                    <span className="flex justify-between"><span>{o.texto}</span><b>{o.votos} · {o.porcentaje}%</b></span>
                    <span className="block h-3 rounded-full bg-[#EEF2FF]"><span className="block h-3 rounded-full bg-[#2C56E8]" style={{ width: `${o.porcentaje}%` }} /></span>
                  </div>
                ))}
              </div>
            ) : e.estado === "enviado" && c.encuesta ? <p className="text-[#4B5563]">Todavía no hay respuestas.</p> : null}
            {c.resultados_anteriores?.total ? <p className="text-[#4B5563]">Esta edición incluye los resultados de la pregunta anterior ({c.resultados_anteriores.total} respuestas).</p> : null}
          </fieldset>

          {puedeEditar ? (
            <div className="flex flex-wrap gap-3">
              <button type="button" className={PRIMARIO} onClick={guardar} disabled={ocupado || !hayCambios}>{ocupado ? "Guardando…" : "Guardar cambios"}</button>
              {hayCambios ? <button type="button" className={SECUNDARIO} onClick={() => setB(borradorEdicion(c))} disabled={ocupado}>Descartar cambios</button> : null}
            </div>
          ) : null}

          {["borrador", "programado"].includes(e.estado) && !e.error ? (
            confirmar === "enviar" ? (
              <div className="grid gap-3 rounded-xl border-2 border-[#2C56E8] bg-[#EFF6FF] p-4" role="group" aria-label="Confirmar envío">
                <p className="font-bold">¿Enviar Gente que Suma ahora a {Number(suscriptores).toLocaleString("es-MX")} suscriptores?</p>
                {!configuracion?.resend?.configurado ? <p className="font-bold text-[#B91C1C]">Falta configurar Resend: no se puede enviar.</p> : null}
                {hayCambios ? <p className="font-bold text-[#B91C1C]">Guarda o descarta tus cambios antes de enviar.</p> : null}
                <div className="flex flex-wrap gap-3">
                  <button type="button" className={PRIMARIO} disabled={ocupado || hayCambios || !configuracion?.resend?.configurado} onClick={() => accion(() => pedir(`/marketing/${e.id}/aprobar`, { method: "POST" }), "Aprobada. Enviando en lotes de 100…")}>{ocupado ? "Enviando…" : "Sí, enviar ahora"}</button>
                  <button type="button" className={SECUNDARIO} onClick={() => setConfirmar(null)} disabled={ocupado}>No, volver</button>
                </div>
              </div>
            ) : confirmar === "cancelar" ? (
              <div className="grid gap-3 rounded-xl border-2 border-[#B91C1C] bg-[#FEF2F2] p-4" role="group" aria-label="Confirmar cancelación">
                <p className="font-bold">¿Cancelar esta edición? No se enviará.</p>
                <div className="flex flex-wrap gap-3">
                  <button type="button" className={PELIGRO} disabled={ocupado} onClick={() => accion(() => pedir(`/marketing/${e.id}/cancelar`, { method: "POST" }), "Edición cancelada.")}>Sí, cancelar</button>
                  <button type="button" className={SECUNDARIO} onClick={() => setConfirmar(null)} disabled={ocupado}>No, volver</button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3">
                <button type="button" className={PRIMARIO} onClick={() => setConfirmar("enviar")}>Aprobar y enviar</button>
                <button type="button" className={PELIGRO} onClick={() => setConfirmar("cancelar")}>Cancelar esta edición</button>
              </div>
            )
          ) : null}

          {e.descartadas?.length ? (
            <details className="rounded-xl border border-[#E5E9F2] p-4">
              <summary className="min-h-12 cursor-pointer font-bold">Descartadas ({e.descartadas.length}): sin fuente, fuente caída o cifra que no está en su fuente</summary>
              <ul className="mt-2 grid gap-2">{e.descartadas.map((d, i) => <li key={i} className="break-words"><b>{d.titulo}</b>: {d.motivo}{d.fuente_url ? <> · <a className="text-[#1E40C4] underline" href={d.fuente_url} target="_blank" rel="noopener noreferrer">fuente</a></> : null}</li>)}</ul>
            </details>
          ) : null}
          {e.html ? (
            <div className="grid gap-2">
              <h3 className="text-[1.1rem] font-bold">Vista previa del correo</h3>
              <iframe title="Vista previa de Gente que Suma" srcDoc={e.html} sandbox="" className="h-[760px] w-full rounded-xl border border-[#D8DEEB] bg-white" />
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

export default function GenteQueSuma() {
  const { data, error, isLoading, mutate } = useSWR("/checador/newsletter/marketing", fetcherWithToken, {
    refreshInterval: (d) => ((d?.ediciones ?? []).some(enCursoMensual) ? 5000 : 0),
  });
  const [elegida, setElegida] = useState(null);
  const [generando, setGenerando] = useState(false);
  const ediciones = data?.ediciones ?? [];
  const actual = ediciones.find((x) => x.id === elegida) ?? ediciones[0] ?? null;
  const cfg = data?.configuracion;
  const mesActual = data?.proxima?.mes;
  const hayDelMes = ediciones.some((x) => x.mes === mesActual && !x.error);

  const generar = async () => {
    setGenerando(true);
    try { const r = await pedir("/marketing/generar", { method: "POST" }); enqueueSnackbar(r.mensaje, { variant: "info" }); setTimeout(() => mutate(), 1500); } catch (e) { enqueueSnackbar(e.message, { variant: "error" }); } finally { setGenerando(false); }
  };

  if (isLoading && !data) return <p className="rounded-2xl border border-[#D8DEEB] bg-white p-6" role="status">Cargando…</p>;
  if (error) return <Aviso tono="peligro" titulo="No se pudo cargar Gente que Suma">{error?.response?.data?.error || error.message}</Aviso>;

  return (
    <div className="grid min-w-0 gap-6" data-vista="gente-que-suma">
      <section className="grid gap-3" aria-label="Estado de la configuración">
        {!cfg?.resend?.configurado ? <Aviso tono="peligro" titulo="Falta configurar Resend">{cfg?.resend?.motivo || "Falta configurar Resend."} Sin Resend no se puede enviar.</Aviso> : null}
        {!cfg?.ia ? <Aviso tono="alerta" titulo="Falta la llave de la IA">Sin GEMINI_API_KEY no se puede preparar la edición.</Aviso> : null}
        {!cfg?.cron ? <Aviso tono="info" titulo="La preparación automática está apagada">En este servidor no corre la del primer martes (ENABLE_GENTE_QUE_SUMA_CRON). Puedes prepararla desde aquí.</Aviso> : null}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#D8DEEB] bg-white p-5"><p className="text-[#4B5563]">Suscriptores hoy</p><p className="text-[2rem] font-bold leading-tight">{Number(data?.suscriptores ?? 0).toLocaleString("es-MX")}</p></div>
          <div className="rounded-2xl border border-[#D8DEEB] bg-white p-5"><p className="text-[#4B5563]">Se prepara</p><p className="text-[1.25rem] font-bold leading-tight">Primer martes del mes, 8:00</p></div>
          <div className="rounded-2xl border border-[#D8DEEB] bg-white p-5"><p className="text-[#4B5563]">Se envía</p><p className="text-[1.25rem] font-bold leading-tight">Solo cuando la apruebas</p></div>
        </div>
      </section>
      {!hayDelMes ? (
        <section className={TARJETA}>
          <h2 className="text-[1.25rem] font-bold">Gente que Suma de {textoMes(mesActual)}</h2>
          <p className="text-[#4B5563]">Todavía no está preparada. Gemini busca una tendencia de RH con su fuente; la ley sale de la Guía 2027. Queda como borrador para que la revises.</p>
          <div><button type="button" className={PRIMARIO} onClick={generar} disabled={generando || !cfg?.ia}>{generando ? "Preparando…" : "Preparar la de este mes"}</button></div>
        </section>
      ) : null}
      {actual ? <Edicion key={actual.id} resumen={actual} listas={data?.listas} configuracion={cfg} suscriptores={data?.suscriptores ?? 0} alCambiar={() => mutate()} /> : null}
      {ediciones.length > 1 ? (
        <section className={TARJETA} aria-labelledby="titulo-ediciones">
          <h2 id="titulo-ediciones" className="text-[1.25rem] font-bold">Ediciones</h2>
          <ul className="grid gap-3">
            {ediciones.map((x) => { const s = estadoEdicion(x); return (
              <li key={x.id} className="flex flex-col gap-3 rounded-xl border border-[#E5E9F2] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="grid min-w-0 gap-1"><p className="break-words font-bold">{x.asunto || textoMes(x.mes)}</p><p className="text-[#374151]">{textoMes(x.mes)}{x.estado === "enviado" ? ` · ${x.enviados} enviados` : ""}</p></div>
                <div className="flex flex-wrap items-center gap-3"><Insignia tono={s.tono}>{s.texto}</Insignia><button type="button" className={SECUNDARIO} aria-pressed={actual?.id === x.id} onClick={() => setElegida(x.id)}>{actual?.id === x.id ? "Abierta arriba" : "Ver"}</button></div>
              </li>
            ); })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
