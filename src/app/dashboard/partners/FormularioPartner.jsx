"use client";

// Alta y edición de un partner (Dashboard › Ventas › Partners). (05/12/2026, estándar de editar: docs/estandar-editar.md)
// Antes era un formulario en un panel al lado de la lista; ahora va a página completa (/dashboard/partners/nuevo y
// /dashboard/partners/<id>/editar) con PaginaFormulario, secciones planas y la barra de Guardar abajo. Mismos campos,
// mismas validaciones (erroresPartner) y la misma llamada (POST /checador/partners o PUT /checador/partners/:id, con foto).
import { useState } from "react";
import { enqueueSnackbar } from "notistack";
import { TIPOS_PARTNER, erroresPartner, slugDe } from "@/lib/ventas/reglas.mjs";
import { pedir } from "@/lib/ventas/api";
import {
  BarraAccionesFormulario, CampoFormulario, CLASE_TEXTO_LARGO_LINEA, EncabezadoFormulario, PaginaFormulario, RENGLON_COMPLETO, SeccionFormulario,
} from "@/components/formulario";

export const NUEVO = { nombre: "", despacho: "", tipo: "contador", whatsapp: "", correo: "", ciudad: "", slug: "", comision_tipo: "porcentaje", comision_porcentaje: "15", comision_meses: "6", comision_monto: "", acceso_panel: true, activo: true, notas: "" };
export const aFormulario = (p) => ({
  nombre: p.nombre ?? "", despacho: p.despacho ?? "", tipo: p.tipo ?? "contador", whatsapp: p.whatsapp ?? "", correo: p.correo ?? "", ciudad: p.ciudad ?? "", slug: p.slug ?? "",
  comision_tipo: p.comision_tipo ?? "porcentaje", comision_porcentaje: p.comision_porcentaje ?? "", comision_meses: p.comision_meses ?? "", comision_monto: p.comision_monto ?? "",
  acceso_panel: Boolean(p.acceso_panel), activo: Boolean(p.activo), notas: p.notas ?? "",
});
const DOS = "md:col-span-2";
const ARCHIVO = "block w-full text-[13px] text-slate-700 file:mr-3 file:h-9 file:cursor-pointer file:rounded-xl file:border file:border-solid file:border-slate-200 file:bg-white file:px-3.5 file:text-[13px] file:font-semibold file:text-slate-700 hover:file:bg-slate-50";

/** id: el del partner al editar (null al crear). volver: { href, texto }. alGuardar(partner) después de guardar. */
export default function FormularioPartner({ inicial, id = null, nombre = null, volver, alGuardar, alCancelar }) {
  const [f, setF] = useState(inicial);
  const [foto, setFoto] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const set = (k) => (e) => { const v = e.target.type === "checkbox" ? e.target.checked : e.target.value; setF((x) => ({ ...x, [k]: v })); setErrores((x) => ({ ...x, [k]: undefined })); };
  const guardar = async (e) => {
    e.preventDefault();
    const errs = erroresPartner(f);
    setErrores(errs);
    if (Object.keys(errs).length) { document.getElementById(`partner-${Object.keys(errs)[0]}`)?.focus(); return; }
    setGuardando(true);
    try {
      const fd = new FormData();
      for (const [k, v] of Object.entries(f)) {
        if (k === "slug" && !v && !id) continue;
        fd.append(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v ?? ""));
      }
      if (foto) fd.append("foto", foto);
      const r = await pedir(id ? `/checador/partners/${id}` : "/checador/partners", { metodo: id ? "PUT" : "POST", formulario: fd });
      enqueueSnackbar(id ? "Partner guardado." : "Partner creado. Ya tiene su link.", { variant: "success" });
      await alGuardar(r.partner);
    } catch (err) {
      if (err.datos?.campo) setErrores({ [err.datos.campo]: err.message });
      else enqueueSnackbar(err.message, { variant: "error" });
    } finally { setGuardando(false); }
  };
  const campo = (k, etiqueta, props = {}, { obligatorio = false, className = "", nota = null, ayuda = null } = {}) => (
    <CampoFormulario id={`partner-${k}`} etiqueta={etiqueta} obligatorio={obligatorio} error={errores[k] || null} className={className} nota={nota} ayuda={ayuda}>
      {(c) => <input {...c} value={f[k]} onChange={set(k)} {...props} />}
    </CampoFormulario>
  );
  const nErrores = Object.values(errores).filter(Boolean).length;

  return (
    <PaginaFormulario data-pagina={id ? "editar-partner" : "nuevo-partner"}
      encabezado={<EncabezadoFormulario volver={volver} migas={id ? nombre : "Nuevo"} titulo={id ? "Editar partner" : "Nuevo partner"}
        subtitulo={id ? null : "Contador, consultor o cliente que recomienda ADAMIA. Al guardar ya tiene su link y su QR."} />}
      barra={<BarraAccionesFormulario cancelar={{ onClick: alCancelar }} principal={{ texto: "Guardar partner", type: "submit", form: "form-partner", cargando: guardando }}
        aviso={nErrores ? <span className="font-medium text-red-600">{`Faltan o hay que corregir ${nErrores} ${nErrores === 1 ? "dato" : "datos"}`}</span> : null} />}>
      <form id="form-partner" onSubmit={guardar} noValidate className="flex flex-col gap-6" aria-label={id ? "Editar partner" : "Nuevo partner"}>
        <SeccionFormulario titulo="Datos del partner" descripcion="Así aparece en su página pública: foto, despacho, WhatsApp y correo." columnas={3}>
          {campo("nombre", "Nombre", { maxLength: 150, placeholder: "C.P. Laura Méndez" }, { obligatorio: true })}
          {campo("despacho", "Despacho o negocio", { maxLength: 150 })}
          <CampoFormulario id="partner-tipo" etiqueta="Tipo">
            {(c) => <select {...c} value={f.tipo} onChange={set("tipo")}>{TIPOS_PARTNER.map((t) => <option key={t.clave} value={t.clave}>{t.nombre}</option>)}</select>}
          </CampoFormulario>
          {campo("whatsapp", "WhatsApp", { inputMode: "tel", placeholder: "33 4444 5566" })}
          {campo("correo", "Correo (con él entra a su panel)", { type: "email" })}
          {campo("ciudad", "Ciudad", { maxLength: 120 })}
          {campo("slug", "Link", { maxLength: 80, placeholder: slugDe(f.nombre) || "laura-mendez" }, { className: DOS, nota: `adamia.com.mx/p/${f.slug || slugDe(f.nombre) || "…"}` })}
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor="partner-foto" className="text-[13px] font-semibold text-slate-900">Foto (JPG, PNG o WebP, máx. 3 MB)</label>
            <input id="partner-foto" type="file" accept="image/jpeg,image/png,image/webp" className={ARCHIVO} onChange={(e) => setFoto(e.target.files?.[0] ?? null)} />
          </div>
        </SeccionFormulario>

        <SeccionFormulario titulo="Comisión" descripcion="Se programa cuando uno de sus prospectos pasa a Ganado." columnas={3}>
          <CampoFormulario id="partner-comision_tipo" etiqueta="Comisión">
            {(c) => (
              <select {...c} value={f.comision_tipo} onChange={set("comision_tipo")}>
                <option value="porcentaje">Porcentaje mensual por N meses</option>
                <option value="pago_unico">Pago único por cliente</option>
                <option value="meses_gratis">Meses gratis (cliente que recomienda)</option>
              </select>
            )}
          </CampoFormulario>
          {f.comision_tipo === "porcentaje" ? (
            <>
              {campo("comision_porcentaje", "Porcentaje", { inputMode: "decimal" })}
              {campo("comision_meses", "Meses", { inputMode: "numeric" })}
            </>
          ) : f.comision_tipo === "pago_unico"
            ? campo("comision_monto", "Monto (MXN)", { inputMode: "decimal" }, { className: DOS })
            : campo("comision_meses", "Meses gratis por cliente", { inputMode: "numeric" }, { className: DOS })}
        </SeccionFormulario>

        <SeccionFormulario titulo="Acceso y notas" columnas={3}>
          <CampoFormulario id="partner-acceso" etiqueta="Acceso a su panel">
            {(c) => (
              <select {...c} value={f.acceso_panel ? "1" : "0"} onChange={(e) => setF((x) => ({ ...x, acceso_panel: e.target.value === "1" }))}>
                <option value="1">Activo (entra con su correo)</option>
                <option value="0">Sin acceso</option>
              </select>
            )}
          </CampoFormulario>
          {id ? (
            <label htmlFor="partner-activo" className={`${DOS} flex cursor-pointer items-start gap-2.5 self-end pb-2 text-[13px] text-slate-900`}>
              <input id="partner-activo" type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-brand" checked={f.activo} onChange={set("activo")} />
              <span>Activo (si lo desactivas, su página deja de existir y no se le atribuye nada nuevo)</span>
            </label>
          ) : null}
          <CampoFormulario id="partner-notas" etiqueta="Notas internas" className={id ? RENGLON_COMPLETO : DOS}>
            {(c) => <textarea {...c} className={`${c.className} ${CLASE_TEXTO_LARGO_LINEA}`} value={f.notas} onChange={set("notas")} maxLength={1000} />}
          </CampoFormulario>
        </SeccionFormulario>
      </form>
    </PaginaFormulario>
  );
}
