"use client";

// Formulario de un ebook (05/12/2026, docs/marketing-rh.md): nombre, correo, WhatsApp y empleados (opcionales), Aviso de
// privacidad (AceptoLegal + registrarAceptacion) y la casilla de noticias APARTE y desmarcada (NOTICIAS, la misma del sitio;
// la descarga nunca depende de ella). Guarda al prospecto con origen { tipo: "ebook", slug, utm_* }: las UTM se leen de la
// URL y se guardan en la sesión para que sobrevivan si la persona navega. Al enviar se muestra el botón de descarga
// (aunque el backend falle) y el backend manda el enlace por correo. Con cookies de publicidad: evento «descarga_ebook»
// del Pixel y, si está configurada, la conversión de Google Ads (src/lib/ebooks/eventos.js).
import { useEffect, useId, useState } from "react";
import AceptoLegal from "@/components/legal/AceptoLegal";
import { AVISO_PRIVACIDAD } from "@/lib/legal/documentos";
import { DOCS_AVISO, registrarAceptacion } from "@/lib/legal/aceptacion";
import { NOTICIAS, celularDeTextoLibre } from "@/lib/prospectos/reglas.mjs";
import { revisarLead } from "@/lib/recursos/reglas.mjs";
import { EMPLEADOS, cuerpoEbook, utmDe, utmFinal } from "@/lib/ebooks/catalogo.mjs";
import { eventoDescargaEbook } from "@/lib/ebooks/eventos";

const CLAVE_UTM = "adamia-utm";
const leerSesion = () => { try { return JSON.parse(sessionStorage.getItem(CLAVE_UTM) ?? "{}"); } catch { return {}; } };
const guardarSesion = (v) => { try { sessionStorage.setItem(CLAVE_UTM, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };

export default function FormularioEbook({ ebook }) {
  const id = useId();
  // (06/12/2026) Descargas extra (.xlsx o .docx) del catálogo; antes solo un Excel en archivos.xlsx.
  const extras = ebook.extras ?? (ebook.archivos?.xlsx ? [{ ruta: ebook.archivos.xlsx, texto: ebook.excel?.texto ?? "el Excel" }] : []);
  const [utm, setUtm] = useState({});
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [empleados, setEmpleados] = useState("");
  const [aviso, setAviso] = useState(false);
  const [noticias, setNoticias] = useState(false);
  const [tocado, setTocado] = useState(false);
  const [estado, setEstado] = useState("listo");
  useEffect(() => {
    const deUrl = utmDe(window.location.search);
    if (Object.keys(deUrl).length) guardarSesion(deUrl);
    setUtm(utmFinal(deUrl, leerSesion()));
  }, []);
  const celular = whatsapp.trim() ? celularDeTextoLibre(whatsapp) : null;
  const lead = revisarLead({ nombre, correo, aviso });
  const errWa = whatsapp.trim() && !celular ? "Revisa tu WhatsApp (10 dígitos) o déjalo vacío." : null;

  const enviar = async (ev) => {
    ev.preventDefault();
    setTocado(true);
    if (!lead.valido || errWa) return;
    setEstado("enviando");
    const backend = process.env.NEXT_PUBLIC_RUTA_BACKEND;
    if (backend) {
      registrarAceptacion({ contexto: "contacto", documentos: DOCS_AVISO, nombre: nombre.trim(), correo: correo.trim(), telefono: celular });
      try {
        const r = await fetch(`${backend}/checador/prospectos/publico`, {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify(cuerpoEbook({ nombre, correo, celular, empleados, noticias, slug: ebook.slug, utm, avisoVersion: AVISO_PRIVACIDAD.version, noticiasVersion: NOTICIAS.version })),
        });
        if (!r.ok) console.error("No se guardó la descarga del ebook:", r.status);
      } catch (error) {
        console.error("No se guardó la descarga del ebook:", error);
      }
    }
    eventoDescargaEbook(ebook.slug);
    setEstado("listo-descarga");
  };

  if (estado === "listo-descarga") {
    return (
      <div className="eb-form" role="status" data-estado="descargar">
        <h2>¡Listo! Tu ebook está aquí</h2>
        <a className="btn btn-primary" href={ebook.archivos.pdf} download={`adamia-${ebook.slug}.pdf`}>Descargar el ebook (PDF)</a>
        {extras.map((x) => <a key={x.ruta} className="btn btn-line-azul" href={x.ruta} download>Descargar {x.texto}</a>)}
        <p className="rec-nota">También te mandamos el enlace a <b>{correo.trim()}</b>.</p>
      </div>
    );
  }

  const err = (k, m) => (tocado && m ? <span id={`${id}-${k}`} className="rec-error">{m}</span> : null);
  return (
    <form className="eb-form" onSubmit={enviar} noValidate aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`}>Descárgalo gratis</h2>
      <div className="rec-campo"><label htmlFor={`${id}-n`}>Nombre</label>
        <input id={`${id}-n`} name="nombre" autoComplete="name" maxLength={150} value={nombre} onChange={(e) => setNombre(e.target.value)} aria-invalid={tocado && lead.errores.nombre ? true : undefined} />{err("en", lead.errores.nombre)}</div>
      <div className="rec-campo"><label htmlFor={`${id}-c`}>Correo</label>
        <input id={`${id}-c`} name="correo" type="email" inputMode="email" autoComplete="email" maxLength={255} placeholder="nombre@empresa.com" value={correo} onChange={(e) => setCorreo(e.target.value)} aria-invalid={tocado && lead.errores.correo ? true : undefined} />{err("ec", lead.errores.correo)}</div>
      <div className="rec-campo"><label htmlFor={`${id}-w`}>WhatsApp <span className="rec-nota">(opcional)</span></label>
        <input id={`${id}-w`} name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="33 1234 5678" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} aria-invalid={tocado && errWa ? true : undefined} />{err("ew", errWa)}</div>
      <div className="rec-campo"><label htmlFor={`${id}-e`}>¿Cuántas personas trabajan en tu empresa? <span className="rec-nota">(opcional)</span></label>
        <select id={`${id}-e`} value={empleados} onChange={(e) => setEmpleados(e.target.value)}><option value="">Prefiero no decir</option>{EMPLEADOS.map((x) => <option key={x} value={x}>{x}</option>)}</select></div>
      <AceptoLegal id={`${id}-a`} checked={aviso} onChange={setAviso} className="eb-acepto" />
      {err("ea", lead.errores.aviso)}
      {/* Aparte del aviso y desmarcada: es un permiso distinto (se guarda con su propia constancia). */}
      <label className="rec-chk" htmlFor={`${id}-x`}>
        <input id={`${id}-x`} type="checkbox" checked={noticias} onChange={(e) => setNoticias(e.target.checked)} />
        <span>{NOTICIAS.texto} <span className="rec-nota">(opcional)</span></span>
      </label>
      <button type="submit" className="btn btn-primary" disabled={estado === "enviando"}>{estado === "enviando" ? "Preparando…" : "Descargar gratis"}</button>
    </form>
  );
}
