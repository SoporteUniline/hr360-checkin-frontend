"use client";

// Nuevo prospecto (Dashboard › Ventas). Solo empresa y un medio de contacto (WhatsApp o correo) son obligatorios; lo
// demás se completa después. Si ya existe por WhatsApp o correo avisa antes de guardar y ofrece abrir el existente.
// Consentimiento capturado a mano: «Me dio sus datos para que lo contacte» y, aparte, noticias (constancias en el
// backend con fecha, versión y quién lo capturó). docs/ventas-partners.md.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { NOTICIAS } from "@/lib/prospectos/reglas.mjs";
import { CANALES, CONTACTO_MANUAL, ETAPAS, RANGOS, celularVenta, correoVenta, cuerpoAlta, erroresAlta } from "@/lib/ventas/reglas.mjs";
import { lector, pedir } from "@/lib/ventas/api";
import { AREA, CAMPO, Campo, PRIMARIO, SECUNDARIO, TARJETA } from "../piezas";

const INICIAL = {
  empresa: "", contacto: "", puesto: "", whatsapp: "", correo: "", empleados_rango: "", ubicacion: "", giro: "", canal: "otro", partner_id: "",
  siguiente_accion: "", siguiente_fecha: "", monto_estimado: "", responsable: "", notas: "", etiquetas: "", etapa: "nuevo", motivo_perdido: "",
  utm_source: "", utm_medium: "", utm_campaign: "", consentimiento_contacto: true, acepta_noticias: false,
};

function AvisoDuplicado({ dup }) {
  if (!dup) return null;
  return (
    <div role="alert" className="grid gap-2 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-[#92400E]">
      <p className="font-bold">{`Ya existe: ${dup.empresa || dup.nombre} (mismo ${dup.por === "correo" ? "correo" : "WhatsApp"}).`}</p>
      <p>Para no duplicarlo, abre el existente y agrega ahí lo nuevo.</p>
      <Link href={`/dashboard/prospectos/${dup.id}`} className={`${PRIMARIO} justify-self-start`}>Abrir el existente</Link>
    </div>
  );
}

export default function NuevoProspecto() {
  const router = useRouter();
  const [f, setF] = useState(INICIAL);
  const [errores, setErrores] = useState({});
  const [dup, setDup] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const { data } = useSWR("/checador/ventas/prospectos?por_pagina=1", lector);
  const partners = (data?.partners ?? []).filter((p) => p.activo);

  const set = (k) => (e) => {
    const v = e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e;
    setF((x) => ({ ...x, [k]: v, ...(k === "partner_id" && v ? { canal: "partner" } : {}) }));
    setErrores((x) => ({ ...x, [k]: undefined }));
  };
  // Al salir del WhatsApp o del correo: ¿ya existe?
  const revisarDuplicado = async () => {
    const cel = celularVenta(f.whatsapp);
    const cor = correoVenta(f.correo);
    if (!cel && !cor) { setDup(null); return; }
    try {
      const q = new URLSearchParams();
      if (cel) q.set("whatsapp", cel);
      if (cor) q.set("correo", cor);
      const r = await pedir(`/checador/ventas/prospectos/duplicado?${q}`);
      setDup(r.duplicado ?? null);
    } catch { /* la revisión es una ayuda: si falla, el servidor vuelve a revisar al guardar */ }
  };
  useEffect(() => { setDup(null); }, [f.whatsapp, f.correo]);

  const guardar = async (e) => {
    e.preventDefault();
    const errs = erroresAlta(f);
    setErrores(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`alta-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    setGuardando(true);
    try {
      const r = await pedir("/checador/ventas/prospectos", { metodo: "POST", cuerpo: cuerpoAlta(f, { noticiasVersion: NOTICIAS.version }) });
      enqueueSnackbar("Prospecto guardado.", { variant: "success" });
      router.push(`/dashboard/prospectos/${r.id}`);
    } catch (err) {
      if (err.datos?.duplicado) setDup(err.datos.duplicado);
      else if (err.datos?.campo) setErrores({ [err.datos.campo]: err.message });
      else enqueueSnackbar(err.message, { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };

  const campo = (k, etiqueta, props = {}) => (
    <Campo etiqueta={etiqueta} id={`alta-${k}`} error={errores[k]}>
      <input id={`alta-${k}`} className={CAMPO} value={f[k]} onChange={set(k)} aria-invalid={errores[k] ? true : undefined} {...props} />
    </Campo>
  );

  return (
    <form data-pagina="nuevo-prospecto" onSubmit={guardar} noValidate className="grid min-w-0 gap-6 text-base text-[#0B1033]">
      <header className="grid gap-1">
        <p><Link href="/dashboard/prospectos" className="inline-flex min-h-12 items-center font-bold text-[#1E40C4] underline underline-offset-4">← Prospectos</Link></p>
        <h1 className="text-[1.75rem] font-bold leading-tight">Nuevo prospecto</h1>
        <p className="text-[#4B5563]">Solo empresa y un medio de contacto son obligatorios. Lo demás lo completas después.</p>
      </header>
      {data && data.crm_disponible === false ? <p role="status" className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 font-bold text-[#92400E]">{data.aviso}</p> : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className={`${TARJETA} grid gap-4 p-5 sm:grid-cols-2`} aria-label="Datos del prospecto">
          <div className="sm:col-span-2">{campo("empresa", "Empresa *", { maxLength: 150, autoComplete: "organization" })}</div>
          {campo("contacto", "Contacto", { maxLength: 150, autoComplete: "name" })}
          {campo("puesto", "Puesto", { maxLength: 100 })}
          {campo("whatsapp", "WhatsApp *", { inputMode: "tel", autoComplete: "tel", onBlur: revisarDuplicado, placeholder: "33 1111 2233" })}
          {campo("correo", "Correo", { type: "email", inputMode: "email", autoComplete: "email", onBlur: revisarDuplicado })}
          <div className="sm:col-span-2"><AvisoDuplicado dup={dup} /></div>
          <Campo etiqueta="Empleados" id="alta-empleados_rango">
            <select id="alta-empleados_rango" className={CAMPO} value={f.empleados_rango} onChange={set("empleados_rango")}>
              <option value="">Sin dato</option>
              {RANGOS.map((r) => <option key={r.clave} value={r.clave}>{r.nombre}</option>)}
            </select>
          </Campo>
          {campo("ubicacion", "Ciudad / estado", { maxLength: 150, placeholder: "Zapopan, Jalisco" })}
          {campo("giro", "Giro", { maxLength: 100, placeholder: "Taller mecánico, restaurante…" })}
          <Campo etiqueta="Origen" id="alta-canal">
            <select id="alta-canal" className={CAMPO} value={f.canal} onChange={set("canal")}>
              {CANALES.map((c) => <option key={c.clave} value={c.clave}>{c.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Partner que lo refirió" id="alta-partner_id" error={errores.partner_id}>
            <select id="alta-partner_id" className={CAMPO} value={f.partner_id} onChange={set("partner_id")} aria-invalid={errores.partner_id ? true : undefined}>
              <option value="">—</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </Campo>
          {campo("monto_estimado", "Monto estimado al mes (MXN)", { inputMode: "decimal", placeholder: "1800" })}
          {campo("siguiente_accion", "Siguiente acción", { maxLength: 200, placeholder: "Llamar para agendar diagnóstico" })}
          {campo("siguiente_fecha", "Fecha", { type: "datetime-local" })}
          {campo("responsable", "Responsable", { maxLength: 150 })}
          <Campo etiqueta="Etapa" id="alta-etapa">
            <select id="alta-etapa" className={CAMPO} value={f.etapa} onChange={set("etapa")}>
              {ETAPAS.map((x) => <option key={x.clave} value={x.clave}>{x.nombre}</option>)}
            </select>
          </Campo>
          {f.etapa === "perdido" ? campo("motivo_perdido", "Motivo de pérdida *", { maxLength: 300 }) : null}
          <div className="sm:col-span-2">{campo("etiquetas", "Etiquetas (separadas por coma)", { maxLength: 300, placeholder: "ley 2027, nómina" })}</div>
          <div className="sm:col-span-2">
            <Campo etiqueta="Notas" id="alta-notas">
              <textarea id="alta-notas" className={AREA} maxLength={5000} value={f.notas} onChange={set("notas")} placeholder="Usa tarjetas de papel; le preocupa la Ley 2027." />
            </Campo>
          </div>
          <details className="sm:col-span-2">
            <summary className="inline-flex min-h-12 cursor-pointer items-center font-bold text-[#1F44C8]">UTM (campaña)</summary>
            <div className="grid gap-4 pt-2 sm:grid-cols-3">
              {campo("utm_source", "utm_source", { maxLength: 100 })}
              {campo("utm_medium", "utm_medium", { maxLength: 100 })}
              {campo("utm_campaign", "utm_campaign", { maxLength: 150 })}
            </div>
          </details>
        </section>

        <aside className={`${TARJETA} grid content-start gap-3 p-5`} aria-label="Consentimiento">
          <h2 className="text-[1.25rem] font-bold">Consentimiento</h2>
          <p className="text-[#4B5563]">Capturado a mano: marca cómo te dio sus datos. Los que llegan por formulario o link de partner ya traen su aceptación con fecha y versión del aviso.</p>
          <label htmlFor="alta-consentimiento" className="flex cursor-pointer items-start gap-3">
            <input id="alta-consentimiento" type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#2C56E8]" checked={f.consentimiento_contacto} onChange={set("consentimiento_contacto")} />
            <span>{CONTACTO_MANUAL.texto}</span>
          </label>
          <label htmlFor="alta-noticias" className="flex cursor-pointer items-start gap-3">
            <input id="alta-noticias" type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#2C56E8]" checked={f.acepta_noticias} onChange={set("acepta_noticias")} />
            <span>Aceptó recibir noticias y promociones (newsletter). Solo si te lo dijo; pide su correo.</span>
          </label>
          <p className="text-[#4B5563]">Si ya existe por teléfono o correo, te avisa antes de duplicarlo.</p>
        </aside>
      </div>

      <div className="flex flex-wrap justify-end gap-3">
        <Link href="/dashboard/prospectos" className={SECUNDARIO}>Cancelar</Link>
        <button type="submit" className={PRIMARIO} disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</button>
      </div>
    </form>
  );
}
