"use client";

// Ficha del prospecto (Dashboard › Ventas): datos editables, etapa («Mover a…»), siguiente acción, tareas de
// seguimiento, consentimiento, comisión del partner e historial (notas, cambios de etapa, siguiente acción). Las
// conversaciones de WhatsApp y los correos se sumarán al mismo historial en fases siguientes (canales en la respuesta).
import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { CANALES, ETAPAS, NOMBRE_ETAPA, RANGOS, dinero, enlaceWhatsapp, fechaRelativa, telefonoLegible, textoOrigenVenta, vencida } from "@/lib/ventas/reglas.mjs";
import { fechaCorta } from "@/lib/prospectos/reglas.mjs";
import { lector, pedir } from "@/lib/ventas/api";
import { AREA, CAMPO, Campo, Etiqueta, EtiquetaEtapa, PRIMARIO, SECUNDARIO, TARJETA } from "../piezas";
import { useMoverEtapa } from "../useMoverEtapa";

const TIPO_HISTORIAL = { alta: "Alta", nota: "Nota", etapa: "Etapa", accion: "Siguiente acción", tarea: "Tarea", partner: "Partner", importacion: "Importación", edicion: "Edición" };
const aFormulario = (p) => ({
  empresa: p.empresa ?? "", contacto: p.nombre ?? "", puesto: p.puesto ?? "", whatsapp: p.celular ?? "", correo: p.correo ?? "",
  empleados_rango: p.empleados_rango ?? "", ubicacion: p.ubicacion ?? "", giro: p.giro ?? "", canal: p.canal ?? "otro", partner_id: p.partner_id ?? "",
  monto_estimado: p.monto_estimado ?? "", siguiente_accion: p.siguiente_accion ?? "", siguiente_fecha: p.siguiente_fecha ? String(p.siguiente_fecha).replace(" ", "T").slice(0, 16) : "",
  responsable: p.responsable ?? "", notas: p.notas ?? "", etiquetas: (p.etiquetas ?? []).join(", "),
});

export default function FichaProspecto({ params }) {
  const { id } = use(params);
  const { data, error, mutate } = useSWR(`/checador/ventas/prospectos/${id}`, lector);
  const p = data?.prospecto;
  const [f, setF] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [nota, setNota] = useState("");
  const [tarea, setTarea] = useState({ titulo: "", vence_en: "" });
  useEffect(() => { if (p) setF(aFormulario(p)); }, [p]);
  const partners = useMemo(() => data?.partners ?? [], [data]);
  const { mover, ventana } = useMoverEtapa({ partners, alCambiar: () => mutate() });

  if (error) return <p role="alert" className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-base font-bold text-[#991B1B]">{error.message}</p>;
  if (!data || !f) return <p className={`${TARJETA} p-6 text-base text-[#4B5563]`} role="status">Cargando…</p>;

  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrores((x) => ({ ...x, [k]: undefined })); };
  const original = aFormulario(p);
  const cambios = Object.fromEntries(Object.entries(f).filter(([k, v]) => String(v) !== String(original[k])));
  const guardar = async (e) => {
    e.preventDefault();
    if (!Object.keys(cambios).length) return;
    setGuardando(true);
    try {
      const cuerpo = { ...cambios, revision: p.revision };
      if ("siguiente_fecha" in cuerpo) cuerpo.siguiente_fecha = cuerpo.siguiente_fecha ? cuerpo.siguiente_fecha.replace("T", " ") : null;
      if ("etiquetas" in cuerpo) cuerpo.etiquetas = cuerpo.etiquetas.split(",").map((x) => x.trim()).filter(Boolean);
      if ("partner_id" in cuerpo) cuerpo.partner_id = cuerpo.partner_id ? Number(cuerpo.partner_id) : null;
      await pedir(`/checador/ventas/prospectos/${id}`, { metodo: "PATCH", cuerpo });
      enqueueSnackbar("Cambios guardados.", { variant: "success" });
      await mutate();
    } catch (err) {
      if (err.datos?.campo) setErrores({ [err.datos.campo]: err.message });
      else enqueueSnackbar(err.message, { variant: "error" });
    } finally { setGuardando(false); }
  };
  const agregarNota = async (e) => {
    e.preventDefault();
    if (!nota.trim()) return;
    try {
      await pedir(`/checador/ventas/prospectos/${id}/notas`, { metodo: "POST", cuerpo: { texto: nota } });
      setNota("");
      mutate();
    } catch (err) { enqueueSnackbar(err.message, { variant: "error" }); }
  };
  const agregarTarea = async (e) => {
    e.preventDefault();
    try {
      await pedir(`/checador/ventas/prospectos/${id}/tareas`, { metodo: "POST", cuerpo: { titulo: tarea.titulo, vence_en: tarea.vence_en.replace("T", " ") } });
      setTarea({ titulo: "", vence_en: "" });
      mutate();
    } catch (err) { enqueueSnackbar(err.message, { variant: "error" }); }
  };
  const noContactar = async (valor) => {
    const motivo = valor ? window.prompt("¿Por qué no hay que contactarlo? (opcional)", "") : null;
    if (valor && motivo === null) return;
    try {
      await pedir(`/checador/ventas/prospectos/${id}`, { metodo: "PATCH", cuerpo: { no_contactar: valor, ...(valor ? { no_contactar_motivo: motivo || null } : {}) } });
      enqueueSnackbar(valor ? "Marcado «No contactar»." : "Se quitó «No contactar».", { variant: "success" });
      mutate();
    } catch (err) { enqueueSnackbar(err.message, { variant: "error" }); }
  };
  const hecha = async (t) => {
    try { await pedir(`/checador/ventas/tareas/${t.id}/hecha`, { metodo: "POST" }); mutate(); } catch (err) { enqueueSnackbar(err.message, { variant: "error" }); }
  };
  const campo = (k, etiqueta, props = {}) => (
    <Campo etiqueta={etiqueta} id={`ficha-${k}`} error={errores[k]}>
      <input id={`ficha-${k}`} className={CAMPO} value={f[k]} onChange={set(k)} aria-invalid={errores[k] ? true : undefined} {...props} />
    </Campo>
  );

  return (
    <div data-pagina="ficha-prospecto" className="grid min-w-0 gap-6 text-base text-[#0B1033]">
      <header className="grid gap-3">
        <p><Link href="/dashboard/prospectos" className="inline-flex min-h-12 items-center font-bold text-[#1E40C4] underline underline-offset-4">← Prospectos</Link></p>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid gap-1">
            <h1 className="text-[1.75rem] font-bold leading-tight break-words">{p.empresa || p.nombre}</h1>
            <p className="text-[#4B5563]">{[p.empresa ? p.nombre : null, p.puesto, p.ubicacion].filter(Boolean).join(" · ") || "Sin datos de contacto extra"}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <EtiquetaEtapa etapa={p.etapa} />
              <Etiqueta tono={p.canal === "partner" ? "partner" : "info"}>{textoOrigenVenta(p)}</Etiqueta>
              {p.acepta_noticias ? <Etiqueta tono="exito">Acepta noticias</Etiqueta> : null}
              {p.no_contactar ? <Etiqueta tono="error">No contactar</Etiqueta> : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {p.celular ? <a href={enlaceWhatsapp(p.celular)} target="_blank" rel="noopener noreferrer" className={SECUNDARIO}>WhatsApp</a> : null}
            {p.correo ? <a href={`mailto:${p.correo}`} className={SECUNDARIO}>Correo</a> : null}
            <label htmlFor="ficha-mover" className="sr-only">Mover a…</label>
            <select id="ficha-mover" value="" onChange={(e) => mover(p, e.target.value)} className={`${CAMPO} w-auto font-bold`}>
              <option value="">Mover a…</option>
              {ETAPAS.filter((x) => x.clave !== p.etapa).map((x) => <option key={x.clave} value={x.clave}>{x.nombre}</option>)}
            </select>
          </div>
        </div>
        {p.etapa === "perdido" && p.motivo_perdido ? <p className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-[#991B1B]"><b>Motivo de pérdida:</b> {p.motivo_perdido}</p> : null}
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <form onSubmit={guardar} className={`${TARJETA} grid content-start gap-4 p-5 sm:grid-cols-2`} aria-label="Datos">
          <h2 className="text-[1.25rem] font-bold sm:col-span-2">Datos</h2>
          <div className="sm:col-span-2">{campo("empresa", "Empresa", { maxLength: 150 })}</div>
          {campo("contacto", "Contacto", { maxLength: 150 })}
          {campo("puesto", "Puesto", { maxLength: 100 })}
          {campo("whatsapp", "WhatsApp", { inputMode: "tel", placeholder: telefonoLegible(p.celular) })}
          {campo("correo", "Correo", { type: "email" })}
          <Campo etiqueta="Empleados" id="ficha-empleados_rango">
            <select id="ficha-empleados_rango" className={CAMPO} value={f.empleados_rango} onChange={set("empleados_rango")}>
              <option value="">Sin dato</option>
              {RANGOS.map((r) => <option key={r.clave} value={r.clave}>{r.nombre}</option>)}
            </select>
          </Campo>
          {campo("ubicacion", "Ciudad / estado", { maxLength: 150 })}
          {campo("giro", "Giro", { maxLength: 100 })}
          <Campo etiqueta="Origen" id="ficha-canal">
            <select id="ficha-canal" className={CAMPO} value={f.canal} onChange={set("canal")}>
              {CANALES.map((c) => <option key={c.clave} value={c.clave}>{c.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Partner" id="ficha-partner_id" ayuda="El primero que lo trajo se queda; cámbialo solo si te equivocaste.">
            <select id="ficha-partner_id" className={CAMPO} value={f.partner_id} onChange={set("partner_id")}>
              <option value="">—</option>
              {partners.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
            </select>
          </Campo>
          {campo("monto_estimado", "Monto estimado al mes (MXN)", { inputMode: "decimal" })}
          {campo("responsable", "Responsable", { maxLength: 150 })}
          {campo("siguiente_accion", "Siguiente acción", { maxLength: 200 })}
          {campo("siguiente_fecha", "Fecha", { type: "datetime-local" })}
          <div className="sm:col-span-2">{campo("etiquetas", "Etiquetas (separadas por coma)", { maxLength: 300 })}</div>
          <div className="sm:col-span-2">
            <Campo etiqueta="Notas" id="ficha-notas"><textarea id="ficha-notas" className={AREA} value={f.notas} onChange={set("notas")} maxLength={5000} /></Campo>
          </div>
          {p.utm_source || p.utm_campaign ? <p className="text-[#4B5563] sm:col-span-2">{`UTM: ${[p.utm_source, p.utm_medium, p.utm_campaign].filter(Boolean).join(" · ")}`}</p> : null}
          <div className="flex flex-wrap justify-end gap-3 sm:col-span-2">
            <button type="button" className={SECUNDARIO} disabled={!Object.keys(cambios).length} onClick={() => setF(original)}>Descartar</button>
            <button type="submit" className={PRIMARIO} disabled={guardando || !Object.keys(cambios).length}>{guardando ? "Guardando…" : "Guardar cambios"}</button>
          </div>
        </form>

        <div className="grid content-start gap-6">
          <section className={`${TARJETA} grid gap-3 p-5`} aria-label="Seguimientos">
            <h2 className="text-[1.25rem] font-bold">Seguimientos</h2>
            {data.tareas.length ? (
              <ul className="grid gap-2">
                {data.tareas.map((t) => (
                  <li key={t.id} className="grid gap-2 rounded-xl border border-[#E5E9F2] p-3">
                    <p className={t.hecha_en ? "text-[#4B5563] line-through" : "font-bold"}>{t.titulo}</p>
                    <p className={!t.hecha_en && vencida(t.vence_en, data.ahora) ? "font-bold text-[#B91C1C]" : "text-[#374151]"}>{t.hecha_en ? `Hecha por ${t.hecha_por || "—"}` : fechaRelativa(t.vence_en, data.ahora)}</p>
                    {!t.hecha_en ? <button type="button" className={SECUNDARIO} onClick={() => hecha(t)}>Marcar hecha</button> : null}
                  </li>
                ))}
              </ul>
            ) : <p className="text-[#4B5563]">Sin seguimientos. Al pasar a Propuesta se crean a los 2, 5 y 10 días.</p>}
            <form onSubmit={agregarTarea} className="grid gap-2">
              <label htmlFor="tarea-titulo" className="font-bold">Nuevo seguimiento</label>
              <input id="tarea-titulo" className={CAMPO} value={tarea.titulo} onChange={(e) => setTarea((x) => ({ ...x, titulo: e.target.value }))} placeholder="Llamar para cerrar" maxLength={200} />
              <label htmlFor="tarea-fecha" className="sr-only">Fecha del seguimiento</label>
              <input id="tarea-fecha" type="datetime-local" className={CAMPO} value={tarea.vence_en} onChange={(e) => setTarea((x) => ({ ...x, vence_en: e.target.value }))} />
              <button type="submit" className={SECUNDARIO} disabled={!tarea.titulo.trim() || !tarea.vence_en}>Agregar seguimiento</button>
            </form>
          </section>

          <section className={`${TARJETA} grid gap-2 p-5`} aria-label="Consentimiento">
            <h2 className="text-[1.25rem] font-bold">Consentimiento</h2>
            {p.aviso_version ? <p>{`Aceptó el aviso de privacidad (versión ${p.aviso_version}) el ${fechaCorta(p.aviso_aceptado_en)}.`}</p> : null}
            {p.consentimiento_contacto ? <p>{`Dio sus datos para que lo contacten · registrado por ${p.consentimiento_por || "—"} el ${fechaCorta(p.consentimiento_contacto_en)}.`}</p> : null}
            {!p.aviso_version && !p.consentimiento_contacto && p.origen_tipo !== "manual" && p.origen_tipo !== "importacion" ? <p>Llegó por el formulario del sitio (aceptó el aviso de privacidad).</p> : null}
            {!p.aviso_version && !p.consentimiento_contacto && (p.origen_tipo === "manual" || p.origen_tipo === "importacion") ? <p className="font-bold text-[#92400E]">Sin consentimiento de contacto registrado.</p> : null}
            {p.no_contactar ? <p className="font-bold text-[#991B1B]">{`No contactar desde ${fechaCorta(p.no_contactar_en)}${p.no_contactar_motivo ? `: ${p.no_contactar_motivo}` : ""}.`}</p> : null}
            <button type="button" className={SECUNDARIO} onClick={() => noContactar(!p.no_contactar)}>{p.no_contactar ? "Quitar «No contactar»" : "Marcar «No contactar»"}</button>
            <p>{p.acepta_noticias ? `Acepta noticias desde ${fechaCorta(p.noticias_aceptado_en)}.` : p.noticias_baja_en ? `Se dio de baja de noticias el ${fechaCorta(p.noticias_baja_en)}.` : "No aceptó noticias."}</p>
          </section>

          {data.comisiones.length ? (
            <section className={`${TARJETA} grid gap-2 p-5`} aria-label="Comisión del partner">
              <h2 className="text-[1.25rem] font-bold">Comisión del partner</h2>
              <ul className="grid gap-1">
                {data.comisiones.map((c) => (
                  <li key={c.id} className="flex flex-wrap justify-between gap-2">
                    <span>{c.concepto}</span>
                    <span className="font-bold">{c.tipo === "meses_gratis" ? `${c.meses_gratis} mes(es)` : dinero(c.monto)} · {c.estado}</span>
                  </li>
                ))}
              </ul>
              {p.partner_id ? <Link href={`/dashboard/partners?partner=${p.partner_id}`} className={SECUNDARIO}>Ver partner</Link> : null}
            </section>
          ) : null}
        </div>
      </div>

      <section className={`${TARJETA} grid gap-4 p-5`} aria-label="Historial">
        <h2 className="text-[1.25rem] font-bold">Historial</h2>
        <form onSubmit={agregarNota} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <Campo etiqueta="Agregar nota" id="nota-nueva"><textarea id="nota-nueva" className={AREA} value={nota} onChange={(e) => setNota(e.target.value)} maxLength={2000} placeholder="Qué platicaron, qué le preocupa…" /></Campo>
          <button type="submit" className={PRIMARIO} disabled={!nota.trim()}>Guardar nota</button>
        </form>
        <ol className="grid gap-3">
          {data.historial.map((h) => (
            <li key={h.id} className="grid gap-1 border-l-4 border-[#C7CEDD] pl-4">
              <p className="font-bold">{h.tipo === "etapa" ? `${NOMBRE_ETAPA[h.de_etapa] ?? "Nuevo"} → ${NOMBRE_ETAPA[h.a_etapa] ?? h.a_etapa}` : TIPO_HISTORIAL[h.tipo] ?? h.tipo}</p>
              {h.texto ? <p className="break-words whitespace-pre-line">{h.texto}</p> : null}
              <p className="text-[#4B5563]">{`${fechaCorta(h.creado_en)}${h.por ? ` · ${h.por}` : ""}`}</p>
            </li>
          ))}
          <li className="grid gap-1 border-l-4 border-[#E5E9F2] pl-4 text-[#4B5563]">
            <p>{`Prospecto desde ${fechaCorta(p.creado_en)}${p.envios > 1 ? ` · dejó sus datos ${p.envios} veces` : ""}.`}</p>
            {!data.canales?.whatsapp ? <p>Próximamente: aquí también verás sus conversaciones de WhatsApp y los correos.</p> : null}
          </li>
        </ol>
      </section>
      {ventana}
    </div>
  );
}
