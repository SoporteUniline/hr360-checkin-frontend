"use client";

// Ficha del prospecto (Dashboard › Ventas): datos editables, etapa («Mover a…»), siguiente acción, tareas de
// seguimiento, consentimiento, comisión del partner e historial (notas, cambios de etapa, siguiente acción). Las
// conversaciones de WhatsApp se sumarán al mismo historial en fases siguientes (canales en la respuesta). (15/12/2026) Los
// correos e invitaciones de «Correos y reuniones» ya llegan al historial (tipos «correo» y «reunion») y el botón
// «Invitar a reunión» abre esa pantalla con el prospecto elegido.
// (05/12/2026, estándar de fichas: docs/estandar-fichas.md) EncabezadoFicha → FranjaDatos → AvisoFicha → secciones planas
// (SeccionFicha) de 13 px. «Datos» se ve como Campos y «✎ Editar» lo vuelve formulario (mismos campos, misma llamada).
// «Marcar No contactar» pide el motivo en una VentanaChica (antes, window.prompt).
import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { CalendarPlus, CheckCircle2, Mail, MessageCircle, Pencil, UserCheck, UserX } from "lucide-react";
import {
  CANALES, ETAPAS, NOMBRE_CANAL, NOMBRE_ETAPA, NOMBRE_RANGO, RANGOS, TONO_ETAPA, dinero, enlaceWhatsapp, fechaRelativa, iniciales, siguienteAccion, telefonoLegible,
  textoOrigenVenta, vencida,
} from "@/lib/ventas/reglas.mjs";
import { fechaCorta } from "@/lib/prospectos/reglas.mjs";
import { lector, pedir } from "@/lib/ventas/api";
import { AvisoFicha, Campo, Campos, EncabezadoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { CampoFormulario, CLASE_TEXTO_LARGO_LINEA, EstiloCampos } from "@/components/formulario";
import { TOKENS_ESTANDAR } from "@/components/formulario/estandar";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA, TH, TH_NOMBRE, CELDA_NOMBRE } from "@/components/tabla/estandar/estilos";
import { ENLACE, Etiqueta, SELECT_NATIVO, fechaDia, tonoOrigen } from "../piezas";
import { useMoverEtapa } from "../useMoverEtapa";
import { useNoContactar } from "../useNoContactar";

// (15/12/2026) «reunion» y «correo»: lo que se manda desde Correos y reuniones (docs/correos-reuniones.md).
const TIPO_HISTORIAL = { alta: "Alta", nota: "Nota", etapa: "Etapa", accion: "Siguiente acción", tarea: "Tarea", partner: "Partner", importacion: "Importación", edicion: "Edición", reunion: "Invitación a reunión", correo: "Correo enviado", propuesta: "Propuesta enviada" };
const aFormulario = (p) => ({
  empresa: p.empresa ?? "", contacto: p.nombre ?? "", puesto: p.puesto ?? "", whatsapp: p.celular ?? "", correo: p.correo ?? "",
  empleados_rango: p.empleados_rango ?? "", ubicacion: p.ubicacion ?? "", giro: p.giro ?? "", canal: p.canal ?? "otro", partner_id: p.partner_id ?? "",
  monto_estimado: p.monto_estimado ?? "", siguiente_accion: p.siguiente_accion ?? "", siguiente_fecha: p.siguiente_fecha ? String(p.siguiente_fecha).replace(" ", "T").slice(0, 16) : "",
  responsable: p.responsable ?? "", notas: p.notas ?? "", etiquetas: (p.etiquetas ?? []).join(", "),
});
const GRILLA = "grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2 lg:grid-cols-3";

export default function FichaProspecto({ params }) {
  const { id } = use(params);
  const { data, error, mutate } = useSWR(`/checador/ventas/prospectos/${id}`, lector);
  const p = data?.prospecto;
  const [f, setF] = useState(null);
  const [editando, setEditando] = useState(false);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [nota, setNota] = useState("");
  const [tarea, setTarea] = useState({ titulo: "", vence_en: "" });
  useEffect(() => { if (p) setF(aFormulario(p)); }, [p]);
  const partners = useMemo(() => data?.partners ?? [], [data]);
  const { mover, ventana } = useMoverEtapa({ partners, alCambiar: () => mutate() });
  const { cambiar: noContactar, ventana: ventanaNoContactar } = useNoContactar({ alCambiar: () => mutate() });

  if (error) return <AvisoFicha tono="error">{error.message}</AvisoFicha>;
  if (!data || !f) return <p className="m-0 py-12 text-center text-[13px] text-slate-500" role="status">Cargando…</p>;

  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrores((x) => ({ ...x, [k]: undefined })); };
  const original = aFormulario(p);
  const cambios = Object.fromEntries(Object.entries(f).filter(([k, v]) => String(v) !== String(original[k])));
  const hayCambios = Object.keys(cambios).length > 0;
  const editar = () => {
    setEditando(true);
    window.setTimeout(() => document.getElementById("ficha-empresa")?.focus(), 0);
  };
  const descartar = () => { setF(original); setErrores({}); setEditando(false); };
  const guardar = async (e) => {
    e.preventDefault();
    if (!hayCambios) { setEditando(false); return; }
    setGuardando(true);
    try {
      const cuerpo = { ...cambios, revision: p.revision };
      if ("siguiente_fecha" in cuerpo) cuerpo.siguiente_fecha = cuerpo.siguiente_fecha ? cuerpo.siguiente_fecha.replace("T", " ") : null;
      if ("etiquetas" in cuerpo) cuerpo.etiquetas = cuerpo.etiquetas.split(",").map((x) => x.trim()).filter(Boolean);
      if ("partner_id" in cuerpo) cuerpo.partner_id = cuerpo.partner_id ? Number(cuerpo.partner_id) : null;
      await pedir(`/checador/ventas/prospectos/${id}`, { metodo: "PATCH", cuerpo });
      enqueueSnackbar("Cambios guardados.", { variant: "success" });
      await mutate();
      setEditando(false);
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
  const hecha = async (t) => {
    try { await pedir(`/checador/ventas/tareas/${t.id}/hecha`, { metodo: "POST" }); mutate(); } catch (err) { enqueueSnackbar(err.message, { variant: "error" }); }
  };
  const campo = (k, etiqueta, props = {}, className = "") => (
    <CampoFormulario id={`ficha-${k}`} etiqueta={etiqueta} error={errores[k] || null} className={className}>
      {(c) => <input {...c} value={f[k]} onChange={set(k)} {...props} />}
    </CampoFormulario>
  );

  const nombre = p.empresa || p.nombre;
  const sig = siguienteAccion(p, data.ahora);
  const partner = partners.find((x) => Number(x.id) === Number(p.partner_id));
  const sinConsentimiento = !p.aviso_version && !p.consentimiento_contacto && (p.origen_tipo === "manual" || p.origen_tipo === "importacion");
  const menu = [
    p.correo ? { accion: "correo", etiqueta: "Escribir correo", Icono: Mail, onClick: () => { window.location.href = `mailto:${p.correo}`; } } : null,
    p.no_contactar
      ? { accion: "contactar", etiqueta: "Quitar «No contactar»", Icono: UserCheck, onClick: () => noContactar(p, false) }
      : { accion: "no-contactar", etiqueta: "Marcar «No contactar»", Icono: UserX, tono: "rojo", onClick: () => noContactar(p, true) },
  ].filter(Boolean);

  return (
    <div data-pagina="ficha-prospecto" className={`space-y-5 text-[13px] text-slate-800 ${TOKENS_ESTANDAR}`}>
      <EncabezadoFicha
        volver={{ href: "/dashboard/prospectos", texto: "Prospectos" }}
        migas={nombre}
        titulo={nombre}
        iniciales={iniciales(nombre)}
        estado={{ tono: TONO_ETAPA[p.etapa] ?? "neutro", texto: NOMBRE_ETAPA[p.etapa] ?? "Nuevo", dato: p.etapa }}
        subtitulo={[p.empresa ? p.nombre : null, p.puesto, p.ubicacion].filter(Boolean).join(" · ") || "Sin datos de contacto extra"}
        acciones={(
          <>
            <label htmlFor="ficha-mover" className="sr-only">Mover a…</label>
            <select id="ficha-mover" value="" onChange={(e) => mover(p, e.target.value)} className={SELECT_NATIVO}>
              <option value="">Mover a…</option>
              {ETAPAS.filter((x) => x.clave !== p.etapa).map((x) => <option key={x.clave} value={x.clave}>{x.nombre}</option>)}
            </select>
            {p.celular ? <BotonTexto variante="secundario" Icono={MessageCircle} href={enlaceWhatsapp(p.celular)} target="_blank" rel="noopener noreferrer">WhatsApp</BotonTexto> : null}
            {/* (15/12/2026) Abre Correos y reuniones con este prospecto ya elegido (si tiene correo y no es «No contactar»). */}
            {p.correo && !p.no_contactar ? <BotonTexto variante="secundario" Icono={CalendarPlus} href={`/dashboard/correos-reuniones?prospecto=${p.id}`} data-accion="invitar-reunion">Invitar a reunión</BotonTexto> : null}
            <BotonTexto variante="primario" Icono={Pencil} onClick={editar} disabled={editando}>Editar</BotonTexto>
          </>
        )}
        menu={menu}
      >
        <div className="flex flex-wrap gap-1.5">
          <Etiqueta tono={tonoOrigen(p)}>{textoOrigenVenta(p)}</Etiqueta>
          {p.acepta_noticias ? <Etiqueta tono="exito">Acepta noticias</Etiqueta> : null}
          {p.no_contactar ? <Etiqueta tono="error">No contactar</Etiqueta> : null}
          {(p.etiquetas ?? []).map((x) => <Etiqueta key={x}>{x}</Etiqueta>)}
        </div>
      </EncabezadoFicha>

      <FranjaDatos datos={[
        { etiqueta: "Etapa", valor: NOMBRE_ETAPA[p.etapa] ?? "Nuevo" },
        { etiqueta: "Siguiente acción", valor: <span className={sig.vencida ? "font-semibold text-peligro-texto" : ""} title={sig.texto}>{sig.texto}</span> },
        { etiqueta: "WhatsApp", valor: p.celular ? telefonoLegible(p.celular) : null },
        { etiqueta: "Empleados", valor: NOMBRE_RANGO[p.empleados_rango] ?? null },
        { etiqueta: "Partner", valor: p.partner_nombre ?? null, href: p.partner_id ? `/dashboard/partners/${p.partner_id}` : undefined },
        { etiqueta: "Monto estimado", valor: p.monto_estimado ? `${dinero(p.monto_estimado)} / mes` : null, destacado: true },
        { etiqueta: "Alta", valor: fechaDia(p.creado_en) },
      ]} />

      {p.etapa === "perdido" && p.motivo_perdido ? <AvisoFicha tono="error"><b>Motivo de pérdida:</b> {p.motivo_perdido}</AvisoFicha> : null}
      {p.no_contactar ? <AvisoFicha tono="error">{`No contactar desde ${fechaCorta(p.no_contactar_en)}${p.no_contactar_motivo ? `: ${p.no_contactar_motivo}` : ""}.`}</AvisoFicha> : null}
      {sinConsentimiento ? <AvisoFicha>Sin consentimiento de contacto registrado.</AvisoFicha> : null}

      <SeccionFicha titulo="Datos" primera onEditar={editando ? undefined : editar} data-seccion="datos">
        {editando ? (
          <EstiloCampos variante="linea">
            <form onSubmit={guardar} aria-label="Datos" className="flex flex-col gap-5" noValidate>
              <div className={GRILLA}>
                {campo("empresa", "Empresa", { maxLength: 150 })}
                {campo("contacto", "Contacto", { maxLength: 150 })}
                {campo("puesto", "Puesto", { maxLength: 100 })}
                {campo("whatsapp", "WhatsApp", { inputMode: "tel", placeholder: telefonoLegible(p.celular) })}
                {campo("correo", "Correo", { type: "email" })}
                <CampoFormulario id="ficha-empleados_rango" etiqueta="Empleados">
                  {(c) => (
                    <select {...c} value={f.empleados_rango} onChange={set("empleados_rango")}>
                      <option value="">Sin dato</option>
                      {RANGOS.map((r) => <option key={r.clave} value={r.clave}>{r.nombre}</option>)}
                    </select>
                  )}
                </CampoFormulario>
                {campo("ubicacion", "Ciudad / estado", { maxLength: 150 })}
                {campo("giro", "Giro", { maxLength: 100 })}
                <CampoFormulario id="ficha-canal" etiqueta="Origen">
                  {(c) => <select {...c} value={f.canal} onChange={set("canal")}>{CANALES.map((x) => <option key={x.clave} value={x.clave}>{x.nombre}</option>)}</select>}
                </CampoFormulario>
                <CampoFormulario id="ficha-partner_id" etiqueta="Partner" ayuda="El primero que lo trajo se queda; cámbialo solo si te equivocaste." error={errores.partner_id || null}>
                  {(c) => (
                    <select {...c} value={f.partner_id} onChange={set("partner_id")}>
                      <option value="">—</option>
                      {partners.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                    </select>
                  )}
                </CampoFormulario>
                {campo("monto_estimado", "Monto estimado al mes (MXN)", { inputMode: "decimal" })}
                {campo("responsable", "Responsable", { maxLength: 150 })}
                {campo("siguiente_accion", "Siguiente acción", { maxLength: 200 })}
                {campo("siguiente_fecha", "Fecha", { type: "datetime-local" })}
                {campo("etiquetas", "Etiquetas (separadas por coma)", { maxLength: 300 })}
                <CampoFormulario id="ficha-notas" etiqueta="Notas" className="md:col-span-2 lg:col-span-3">
                  {(c) => <textarea {...c} className={`${c.className} ${CLASE_TEXTO_LARGO_LINEA}`} value={f.notas} onChange={set("notas")} maxLength={5000} />}
                </CampoFormulario>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {hayCambios ? <span data-chico className="mr-auto text-[12.5px] font-medium text-amber-700">Tienes cambios sin guardar</span> : null}
                <BotonTexto variante="secundario" Icono={false} onClick={descartar}>Descartar</BotonTexto>
                <BotonTexto variante="primario" Icono={false} type="submit" disabled={guardando || !hayCambios}>{guardando ? "Guardando…" : "Guardar cambios"}</BotonTexto>
              </div>
            </form>
          </EstiloCampos>
        ) : (
          <Campos>
            <Campo etiqueta="Empresa" valor={p.empresa} />
            <Campo etiqueta="Contacto" valor={p.nombre} />
            <Campo etiqueta="Puesto" valor={p.puesto} />
            <Campo etiqueta="WhatsApp" valor={p.celular ? telefonoLegible(p.celular) : null} />
            <Campo etiqueta="Correo" valor={p.correo ? <a href={`mailto:${p.correo}`} className={ENLACE}>{p.correo}</a> : null} />
            <Campo etiqueta="Empleados" valor={NOMBRE_RANGO[p.empleados_rango]} />
            <Campo etiqueta="Ciudad / estado" valor={p.ubicacion} />
            <Campo etiqueta="Giro" valor={p.giro} />
            <Campo etiqueta="Origen" valor={NOMBRE_CANAL[p.canal] ?? textoOrigenVenta(p)} />
            <Campo etiqueta="Partner" valor={partner?.nombre ?? p.partner_nombre} />
            <Campo etiqueta="Monto estimado al mes" valor={p.monto_estimado ? dinero(p.monto_estimado) : null} />
            <Campo etiqueta="Responsable" valor={p.responsable} />
            <Campo etiqueta="Siguiente acción" valor={p.siguiente_accion} />
            <Campo etiqueta="Fecha" valor={p.siguiente_fecha ? fechaCorta(p.siguiente_fecha) : null} />
            <Campo etiqueta="Etiquetas" valor={(p.etiquetas ?? []).join(", ")} />
            <Campo etiqueta="Notas" valor={p.notas ? <span className="whitespace-pre-line">{p.notas}</span> : null} />
            {p.utm_source || p.utm_campaign ? <Campo etiqueta="UTM" valor={[p.utm_source, p.utm_medium, p.utm_campaign].filter(Boolean).join(" · ")} /> : null}
          </Campos>
        )}
      </SeccionFicha>

      <SeccionFicha titulo="Seguimientos" subtitulo={data.tareas.length ? null : "Sin seguimientos. Al pasar a Propuesta se crean a los 2, 5 y 10 días."} data-seccion="seguimientos">
        {data.tareas.length ? (
          <ul className="m-0 mb-4 list-none divide-y divide-slate-100 rounded-xl border border-slate-200 p-0">
            {data.tareas.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5">
                <span className={`min-w-0 flex-1 truncate ${t.hecha_en ? "text-slate-500 line-through" : "font-semibold text-slate-800"}`}>{t.titulo}</span>
                <span className={`tabular-nums ${!t.hecha_en && vencida(t.vence_en, data.ahora) ? "font-semibold text-peligro-texto" : "text-slate-600"}`}>{t.hecha_en ? `Hecha por ${t.hecha_por || "—"}` : fechaRelativa(t.vence_en, data.ahora)}</span>
                {!t.hecha_en ? <BotonTexto variante="secundario" Icono={CheckCircle2} onClick={() => hecha(t)}>Marcar hecha</BotonTexto> : null}
              </li>
            ))}
          </ul>
        ) : null}
        <EstiloCampos variante="linea">
          <form onSubmit={agregarTarea} className="grid grid-cols-1 items-end gap-x-5 gap-y-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]" aria-label="Nuevo seguimiento">
            <CampoFormulario id="tarea-titulo" etiqueta="Nuevo seguimiento">
              {(c) => <input {...c} value={tarea.titulo} onChange={(e) => setTarea((x) => ({ ...x, titulo: e.target.value }))} placeholder="Llamar para cerrar" maxLength={200} />}
            </CampoFormulario>
            <CampoFormulario id="tarea-fecha" etiqueta="Fecha del seguimiento">
              {(c) => <input {...c} type="datetime-local" value={tarea.vence_en} onChange={(e) => setTarea((x) => ({ ...x, vence_en: e.target.value }))} />}
            </CampoFormulario>
            <BotonTexto variante="secundario" Icono={false} type="submit" disabled={!tarea.titulo.trim() || !tarea.vence_en}>Agregar seguimiento</BotonTexto>
          </form>
        </EstiloCampos>
      </SeccionFicha>

      <SeccionFicha titulo="Historial" data-seccion="historial">
        <EstiloCampos variante="linea">
          <form onSubmit={agregarNota} className="mb-4 grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto]" aria-label="Agregar nota">
            <CampoFormulario id="nota-nueva" etiqueta="Agregar nota">
              {(c) => <textarea {...c} className={`${c.className} ${CLASE_TEXTO_LARGO_LINEA}`} value={nota} onChange={(e) => setNota(e.target.value)} maxLength={2000} placeholder="Qué platicaron, qué le preocupa…" />}
            </CampoFormulario>
            <BotonTexto variante="primario" Icono={false} type="submit" disabled={!nota.trim()}>Guardar nota</BotonTexto>
          </form>
        </EstiloCampos>
        <ol className="m-0 grid list-none gap-3 p-0">
          {data.historial.map((h) => (
            <li key={h.id} className="grid gap-0.5 border-l-2 border-slate-200 pl-3">
              <p className="m-0 font-semibold text-slate-900">{h.tipo === "etapa" ? `${NOMBRE_ETAPA[h.de_etapa] ?? "Nuevo"} → ${NOMBRE_ETAPA[h.a_etapa] ?? h.a_etapa}` : TIPO_HISTORIAL[h.tipo] ?? h.tipo}</p>
              {h.texto ? <p className="m-0 whitespace-pre-line break-words text-slate-700">{h.texto}</p> : null}
              <p className="m-0 text-slate-500">{`${fechaCorta(h.creado_en)}${h.por ? ` · ${h.por}` : ""}`}</p>
            </li>
          ))}
          <li className="grid gap-0.5 border-l-2 border-slate-100 pl-3 text-slate-500">
            <p className="m-0">{`Prospecto desde ${fechaCorta(p.creado_en)}${p.envios > 1 ? ` · dejó sus datos ${p.envios} veces` : ""}.`}</p>
            {!data.canales?.whatsapp ? <p className="m-0">Próximamente: aquí también verás sus conversaciones de WhatsApp. Los correos y las invitaciones enviados desde «Correos y reuniones» ya aparecen arriba.</p> : null}
          </li>
        </ol>
      </SeccionFicha>

      <SeccionFicha titulo="Consentimiento" data-seccion="consentimiento"
        acciones={<BotonTexto variante={p.no_contactar ? "secundario" : "peligro"} Icono={p.no_contactar ? UserCheck : UserX} onClick={() => noContactar(p, !p.no_contactar)}>{p.no_contactar ? "Quitar «No contactar»" : "Marcar «No contactar»"}</BotonTexto>}>
        <div className="grid gap-1 text-slate-800">
          {p.aviso_version ? <p className="m-0">{`Aceptó el aviso de privacidad (versión ${p.aviso_version}) el ${fechaCorta(p.aviso_aceptado_en)}.`}</p> : null}
          {p.consentimiento_contacto ? <p className="m-0">{`Dio sus datos para que lo contacten · registrado por ${p.consentimiento_por || "—"} el ${fechaCorta(p.consentimiento_contacto_en)}.`}</p> : null}
          {!p.aviso_version && !p.consentimiento_contacto && p.origen_tipo !== "manual" && p.origen_tipo !== "importacion" ? <p className="m-0">Llegó por el formulario del sitio (aceptó el aviso de privacidad).</p> : null}
          {sinConsentimiento ? <p className="m-0 font-semibold text-amber-700">Sin consentimiento de contacto registrado.</p> : null}
          {p.no_contactar ? <p className="m-0 font-semibold text-peligro-texto">{`No contactar desde ${fechaCorta(p.no_contactar_en)}${p.no_contactar_motivo ? `: ${p.no_contactar_motivo}` : ""}.`}</p> : null}
          <p className="m-0">{p.acepta_noticias ? `Acepta noticias desde ${fechaCorta(p.noticias_aceptado_en)}.` : p.noticias_baja_en ? `Se dio de baja de noticias el ${fechaCorta(p.noticias_baja_en)}.` : "No aceptó noticias."}</p>
        </div>
      </SeccionFicha>

      {data.comisiones.length ? (
        <SeccionFicha titulo="Comisión del partner" data-seccion="comision"
          acciones={p.partner_id ? <Link href={`/dashboard/partners/${p.partner_id}`} className={ENLACE}>Ver partner</Link> : null}>
          <div className={TARJETA_TABLA}>
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse">
                <thead><tr className={FILA_ENCABEZADO}><th scope="col" className={TH_NOMBRE}>Concepto</th><th scope="col" className={`${TH} text-right`}>Monto</th><th scope="col" className={TH}>Estado</th></tr></thead>
                <tbody>
                  {data.comisiones.map((c) => (
                    <tr key={c.id} className={FILA}>
                      <td className={CELDA_NOMBRE}>{c.concepto}</td>
                      <td className="text-right tabular-nums">{c.tipo === "meses_gratis" ? `${c.meses_gratis} mes(es)` : dinero(c.monto)}</td>
                      <td><Etiqueta tono={c.estado === "pagada" ? "exito" : c.estado === "cancelada" ? "neutro" : "info"}>{c.estado}</Etiqueta></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </SeccionFicha>
      ) : null}
      {ventana}
      {ventanaNoContactar}
    </div>
  );
}
