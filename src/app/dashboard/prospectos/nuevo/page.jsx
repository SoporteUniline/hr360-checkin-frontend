"use client";

// Nuevo prospecto (Dashboard › Ventas). Solo empresa y un medio de contacto (WhatsApp o correo) son obligatorios; lo
// demás se completa después. Si ya existe por WhatsApp o correo avisa antes de guardar y ofrece abrir el existente.
// Consentimiento capturado a mano: «Me dio sus datos para que lo contacte» y, aparte, noticias (constancias en el
// backend con fecha, versión y quién lo capturó). docs/ventas-partners.md.
// (05/12/2026, estándar de editar: docs/estandar-editar.md) PaginaFormulario + EncabezadoFormulario + secciones planas
// con CampoFormulario (13 px, campos en línea de 36 px) y la barra de Guardar/Cancelar abajo. Mismas reglas y llamada.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { NOTICIAS } from "@/lib/prospectos/reglas.mjs";
import { CANALES, CONTACTO_MANUAL, ETAPAS, RANGOS, celularVenta, correoVenta, cuerpoAlta, erroresAlta } from "@/lib/ventas/reglas.mjs";
import { lector, pedir } from "@/lib/ventas/api";
import {
  BarraAccionesFormulario, CampoFormulario, CLASE_TEXTO_LARGO_LINEA, EncabezadoFormulario, Nota, PaginaFormulario, RENGLON_COMPLETO, SeccionFormulario,
} from "@/components/formulario";
import { ENLACE } from "../piezas";

const INICIAL = {
  empresa: "", contacto: "", puesto: "", whatsapp: "", correo: "", empleados_rango: "", ubicacion: "", giro: "", canal: "otro", partner_id: "",
  siguiente_accion: "", siguiente_fecha: "", monto_estimado: "", responsable: "", notas: "", etiquetas: "", etapa: "nuevo", motivo_perdido: "",
  utm_source: "", utm_medium: "", utm_campaign: "", consentimiento_contacto: true, acepta_noticias: false,
};
const DOS = "md:col-span-2";
const CASILLA = "mt-0.5 h-4 w-4 shrink-0 accent-brand";

function AvisoDuplicado({ dup }) {
  if (!dup) return null;
  return (
    <div role="alert" className={`${RENGLON_COMPLETO} flex flex-col gap-1 rounded-xl border border-amber-200 bg-estado-aviso px-4 py-2.5 text-[13px] text-amber-900`}>
      <p className="m-0 font-semibold">{`Ya existe: ${dup.empresa || dup.nombre} (mismo ${dup.por === "correo" ? "correo" : "WhatsApp"}).`}</p>
      <p className="m-0">Para no duplicarlo, abre el existente y agrega ahí lo nuevo. <Link href={`/dashboard/prospectos/${dup.id}`} className={ENLACE}>Abrir el existente</Link></p>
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

  const campo = (k, etiqueta, props = {}, { obligatorio = false, className = "" } = {}) => (
    <CampoFormulario id={`alta-${k}`} etiqueta={etiqueta} obligatorio={obligatorio} error={errores[k] || null} className={className}>
      {(c) => <input {...c} value={f[k]} onChange={set(k)} {...props} />}
    </CampoFormulario>
  );
  const nErrores = Object.values(errores).filter(Boolean).length;

  return (
    <PaginaFormulario data-pagina="nuevo-prospecto"
      encabezado={<EncabezadoFormulario volver={{ href: "/dashboard/prospectos", texto: "Prospectos" }} migas="Nuevo" titulo="Nuevo prospecto"
        subtitulo="Solo empresa y un medio de contacto son obligatorios. Lo demás lo completas después." />}
      barra={<BarraAccionesFormulario cancelar={{ onClick: () => router.push("/dashboard/prospectos") }}
        principal={{ texto: "Guardar", type: "submit", form: "form-nuevo-prospecto", cargando: guardando }}
        aviso={nErrores ? <span className="font-medium text-red-600">{`Faltan o hay que corregir ${nErrores} ${nErrores === 1 ? "dato" : "datos"}`}</span> : null} />}>
      {data && data.crm_disponible === false ? <Nota tono="aviso" role="status">{data.aviso}</Nota> : null}
      <form id="form-nuevo-prospecto" onSubmit={guardar} noValidate className="flex flex-col gap-6">
        <SeccionFormulario titulo="Empresa y contacto" descripcion="Si ya existe por WhatsApp o correo, te avisa antes de duplicarlo." columnas={3}>
          {campo("empresa", "Empresa", { maxLength: 150, autoComplete: "organization" }, { obligatorio: true })}
          {campo("contacto", "Contacto", { maxLength: 150, autoComplete: "name" })}
          {campo("puesto", "Puesto", { maxLength: 100 })}
          {campo("whatsapp", "WhatsApp", { inputMode: "tel", autoComplete: "tel", onBlur: revisarDuplicado, placeholder: "33 1111 2233" }, { obligatorio: true })}
          {campo("correo", "Correo", { type: "email", inputMode: "email", autoComplete: "email", onBlur: revisarDuplicado })}
          <CampoFormulario id="alta-empleados_rango" etiqueta="Empleados">
            {(c) => (
              <select {...c} value={f.empleados_rango} onChange={set("empleados_rango")}>
                <option value="">Sin dato</option>
                {RANGOS.map((r) => <option key={r.clave} value={r.clave}>{r.nombre}</option>)}
              </select>
            )}
          </CampoFormulario>
          <AvisoDuplicado dup={dup} />
          {campo("ubicacion", "Ciudad / estado", { maxLength: 150, placeholder: "Zapopan, Jalisco" })}
          {campo("giro", "Giro", { maxLength: 100, placeholder: "Taller mecánico, restaurante…" }, { className: DOS })}
        </SeccionFormulario>

        <SeccionFormulario titulo="Venta" descripcion="De dónde llegó, en qué etapa va y qué sigue." columnas={3}>
          <CampoFormulario id="alta-canal" etiqueta="Origen">
            {(c) => <select {...c} value={f.canal} onChange={set("canal")}>{CANALES.map((x) => <option key={x.clave} value={x.clave}>{x.nombre}</option>)}</select>}
          </CampoFormulario>
          <CampoFormulario id="alta-partner_id" etiqueta="Partner que lo refirió" error={errores.partner_id || null}>
            {(c) => (
              <select {...c} value={f.partner_id} onChange={set("partner_id")}>
                <option value="">—</option>
                {partners.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            )}
          </CampoFormulario>
          <CampoFormulario id="alta-etapa" etiqueta="Etapa">
            {(c) => <select {...c} value={f.etapa} onChange={set("etapa")}>{ETAPAS.map((x) => <option key={x.clave} value={x.clave}>{x.nombre}</option>)}</select>}
          </CampoFormulario>
          {f.etapa === "perdido" ? campo("motivo_perdido", "Motivo de pérdida", { maxLength: 300 }, { obligatorio: true, className: RENGLON_COMPLETO }) : null}
          {campo("siguiente_accion", "Siguiente acción", { maxLength: 200, placeholder: "Llamar para agendar diagnóstico" }, { className: DOS })}
          {campo("siguiente_fecha", "Fecha", { type: "datetime-local" })}
          {campo("monto_estimado", "Monto estimado al mes (MXN)", { inputMode: "decimal", placeholder: "1800" })}
          {campo("responsable", "Responsable", { maxLength: 150 })}
          {campo("etiquetas", "Etiquetas (separadas por coma)", { maxLength: 300, placeholder: "ley 2027, nómina" })}
          <CampoFormulario id="alta-notas" etiqueta="Notas" className={RENGLON_COMPLETO}>
            {(c) => <textarea {...c} className={`${c.className} ${CLASE_TEXTO_LARGO_LINEA}`} maxLength={5000} value={f.notas} onChange={set("notas")} placeholder="Usa tarjetas de papel; le preocupa la Ley 2027." />}
          </CampoFormulario>
        </SeccionFormulario>

        <SeccionFormulario titulo="Campaña (UTM)" descripcion="Opcional: de qué anuncio o campaña llegó." columnas={3}>
          {campo("utm_source", "utm_source", { maxLength: 100 })}
          {campo("utm_medium", "utm_medium", { maxLength: 100 })}
          {campo("utm_campaign", "utm_campaign", { maxLength: 150 })}
        </SeccionFormulario>

        <SeccionFormulario titulo="Consentimiento" columnas={1}
          descripcion="Capturado a mano: marca cómo te dio sus datos. Los que llegan por formulario o link de partner ya traen su aceptación con fecha y versión del aviso.">
          <label htmlFor="alta-consentimiento" className="flex cursor-pointer items-start gap-2.5 text-[13px] text-slate-900">
            <input id="alta-consentimiento" type="checkbox" className={CASILLA} checked={f.consentimiento_contacto} onChange={set("consentimiento_contacto")} />
            <span>{CONTACTO_MANUAL.texto}</span>
          </label>
          <label htmlFor="alta-noticias" className="flex cursor-pointer items-start gap-2.5 text-[13px] text-slate-900">
            <input id="alta-noticias" type="checkbox" className={CASILLA} checked={f.acepta_noticias} onChange={set("acepta_noticias")} />
            <span>Aceptó recibir noticias y promociones (newsletter). Solo si te lo dijo; pide su correo.</span>
          </label>
          {errores.correo && f.acepta_noticias ? <p data-chico className="m-0 text-[12.5px] font-medium text-red-600">{errores.correo}</p> : null}
        </SeccionFormulario>
      </form>
    </PaginaFormulario>
  );
}
