"use client";

// Formulario «Diagnóstico Ley 2027 gratis · 15 min» de la página de un partner (docs/ventas-partners.md).
// Al abrir la página: cuenta la visita (sin datos personales) y guarda la cookie funcional «adamia_partner» con SOLO el
// slug durante 90 días, si no había otra (gana el primer partner). Al enviar: constancia del aviso de privacidad y el
// prospecto con origen «partner» (el backend lo pone a nombre del partner). La casilla de noticias es aparte y opcional.
// `sitio_web` es una trampa para robots (oculta para las personas).
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AVISO_PRIVACIDAD } from "@/lib/legal/documentos";
import { DOCS_AVISO, registrarAceptacion } from "@/lib/legal/aceptacion";
import { NOTICIAS } from "@/lib/prospectos/reglas.mjs";
import { RANGOS, cookiePartner, cuerpoPartner, enlaceWhatsapp, erroresPartnerPublico, utmDe } from "@/lib/ventas/reglas.mjs";

const CAMPO = "h-12 w-full rounded-xl border border-[#C9CDE0] bg-white px-4 text-[1rem] text-[#0B1033] outline-none focus-visible:border-[#2C56E8] focus-visible:ring-[3px] focus-visible:ring-[#2C56E8]/30 aria-[invalid=true]:border-[#DC2626]";
const TITULOS = "var(--font-outfit), Outfit, var(--font-adamia), system-ui, sans-serif";

export default function FormularioPartner({ slug, nombrePartner, whatsappAdamia, correoAdamia }) {
  const backend = process.env.NEXT_PUBLIC_RUTA_BACKEND;
  const [f, setF] = useState({ nombre: "", empresa: "", whatsapp: "", correo: "", empleados: "26-50", aviso: false, noticias: false, sitio_web: "" });
  const [errores, setErrores] = useState({});
  const [estado, setEstado] = useState("listo"); // listo | enviando | gracias | error
  const contado = useRef(false);

  useEffect(() => {
    if (contado.current) return;
    contado.current = true;
    try {
      const c = cookiePartner(slug, document.cookie, { seguro: window.location.protocol === "https:" });
      if (c) document.cookie = c;
    } catch { /* sin cookies: la página funciona igual */ }
    if (backend) fetch(`${backend}/checador/partners/publico/${encodeURIComponent(slug)}/visita`, { method: "POST", keepalive: true }).catch(() => {});
  }, [backend, slug]);

  const set = (k) => (e) => {
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setF((x) => ({ ...x, [k]: v }));
    setErrores((x) => ({ ...x, [k]: undefined }));
  };
  const enviar = async (e) => {
    e.preventDefault();
    const errs = erroresPartnerPublico(f);
    setErrores(errs);
    if (Object.keys(errs).length) { document.getElementById(`pp-${Object.keys(errs)[0]}`)?.focus(); return; }
    setEstado("enviando");
    const cuerpo = cuerpoPartner({ ...f, slug, avisoVersion: AVISO_PRIVACIDAD.version, noticiasVersion: NOTICIAS.version, utm: utmDe(window.location.search), sitioWeb: f.sitio_web });
    registrarAceptacion({ contexto: "contacto", documentos: DOCS_AVISO, nombre: cuerpo.nombre, correo: cuerpo.correo || undefined, telefono: cuerpo.celular || undefined });
    try {
      const r = await fetch(`${backend}/checador/prospectos/publico`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo) });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        if (r.status === 400 && j.error) { setErrores({ general: j.error }); setEstado("listo"); return; }
        throw new Error(String(r.status));
      }
      setEstado("gracias");
    } catch {
      setEstado("error");
    }
  };

  if (estado === "gracias") {
    return (
      <section aria-live="polite" className="grid gap-3 rounded-2xl border border-[#E6E8F0] bg-white p-6">
        <h2 className="text-[1.4rem] font-bold" style={{ fontFamily: TITULOS }}>¡Listo! Te contactamos pronto</h2>
        <p className="text-[1.05rem] text-[#4B5270]">Recibimos tu solicitud de diagnóstico. Te escribimos por WhatsApp en horario laboral para agendar los 15 minutos.</p>
        <p className="text-[1rem] text-[#4B5270]">{`${nombrePartner} sabrá que tu empresa pidió el diagnóstico.`}</p>
      </section>
    );
  }
  const err = (k) => (errores[k] ? <p id={`pp-${k}-error`} role="alert" className="text-[0.95rem] font-bold text-[#B91C1C]">{errores[k]}</p> : null);
  const input = (k, props) => (
    <div className="grid gap-1">
      <input id={`pp-${k}`} className={CAMPO} value={f[k]} onChange={set(k)} aria-invalid={errores[k] ? true : undefined} aria-describedby={errores[k] ? `pp-${k}-error` : undefined} {...props} />
      {err(k)}
    </div>
  );
  return (
    <form onSubmit={enviar} noValidate aria-labelledby="pp-titulo" className="relative grid gap-3 rounded-2xl border border-[#E6E8F0] bg-white p-6 shadow-[0_30px_60px_-30px_rgba(11,16,51,.25)]">
      <h2 id="pp-titulo" className="text-[1.4rem] font-bold" style={{ fontFamily: TITULOS }}>Diagnóstico Ley 2027 gratis · 15 min</h2>
      <p className="text-[1rem] text-[#4B5270]">Te decimos qué te falta para cumplir y cuánto te costaría con ADAMIA.</p>
      <label htmlFor="pp-nombre" className="sr-only">Tu nombre</label>
      {input("nombre", { placeholder: "Tu nombre", autoComplete: "name", maxLength: 150 })}
      <label htmlFor="pp-empresa" className="sr-only">Empresa</label>
      {input("empresa", { placeholder: "Empresa", autoComplete: "organization", maxLength: 150 })}
      <label htmlFor="pp-whatsapp" className="sr-only">WhatsApp</label>
      {input("whatsapp", { placeholder: "WhatsApp", inputMode: "tel", autoComplete: "tel" })}
      <label htmlFor="pp-correo" className="sr-only">Correo (opcional)</label>
      {input("correo", { placeholder: "Correo (opcional)", type: "email", inputMode: "email", autoComplete: "email", maxLength: 255 })}
      <label htmlFor="pp-empleados" className="sr-only">Empleados</label>
      <select id="pp-empleados" className={CAMPO} value={f.empleados} onChange={set("empleados")}>
        {RANGOS.map((r) => <option key={r.clave} value={r.clave}>{`${r.nombre} empleados`}</option>)}
      </select>
      {/* Trampa para robots: las personas no la ven ni la llenan. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="pp-sitio">Sitio web</label>
        <input id="pp-sitio" tabIndex={-1} autoComplete="off" value={f.sitio_web} onChange={set("sitio_web")} />
      </div>
      <label htmlFor="pp-aviso" className="flex cursor-pointer items-start gap-3 text-[0.95rem] text-[#4B5270]">
        <input id="pp-aviso" type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#2C56E8]" checked={f.aviso} onChange={set("aviso")} aria-invalid={errores.aviso ? true : undefined} />
        <span>He leído y acepto el <Link href="/aviso-privacidad" target="_blank" className="font-semibold text-[#2C56E8] underline underline-offset-2">Aviso de privacidad</Link>.</span>
      </label>
      {err("aviso")}
      <label htmlFor="pp-noticias" className="flex cursor-pointer items-start gap-3 text-[0.95rem] text-[#4B5270]">
        <input id="pp-noticias" type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#2C56E8]" checked={f.noticias} onChange={set("noticias")} />
        <span>{`${NOTICIAS.texto} (opcional)`}</span>
      </label>
      {errores.general ? <p role="alert" className="font-bold text-[#B91C1C]">{errores.general}</p> : null}
      {estado === "error" ? (
        <p role="alert" className="text-[0.95rem] font-bold text-[#B91C1C]">
          No pudimos enviar tu solicitud. Intenta de nuevo o <a className="underline" href={enlaceWhatsapp(whatsappAdamia, "Hola ADAMIA, quiero mi diagnóstico Ley 2027.")} target="_blank" rel="noopener noreferrer">escríbenos por WhatsApp</a>.
        </p>
      ) : null}
      <button type="submit" disabled={estado === "enviando"} className="inline-flex min-h-[52px] w-full items-center justify-center rounded-xl bg-[#2C56E8] px-6 text-[1.05rem] font-bold text-white hover:bg-[#1F44C8] disabled:opacity-60">
        {estado === "enviando" ? "Enviando…" : "Agendar mi diagnóstico"}
      </button>
      <p className="text-[0.9rem] text-[#6B7280]">{`Te contacta ADAMIA. ${nombrePartner} verá el nombre de tu empresa y el avance de tu solicitud, no tu teléfono ni tu correo.`}</p>
      <p className="text-[0.9rem] text-[#6B7280]">
        ¿Dudas? <a className="font-semibold text-[#2C56E8] underline underline-offset-2" href={enlaceWhatsapp(whatsappAdamia)} target="_blank" rel="noopener noreferrer">WhatsApp de ADAMIA</a> · <a className="font-semibold text-[#2C56E8] underline underline-offset-2" href={`mailto:${correoAdamia}`}>{correoAdamia}</a> · <Link className="font-semibold text-[#2C56E8] underline underline-offset-2" href="/contacto">Contacto</Link>
      </p>
    </form>
  );
}
