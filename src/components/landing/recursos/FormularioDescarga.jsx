"use client";

// Formulario de descarga de una plantilla de /blog/recursos (05/12/2026, docs/marketing-rh.md): nombre, correo, Aviso de
// privacidad (obligatorio) y la casilla de noticias APARTE, desmarcada y opcional, con el mismo texto que el formulario de
// prospectos (NOTICIAS). Guarda al prospecto con origen «recurso:<slug>» (el backend manda el enlace por correo), deja la
// constancia del aviso y empieza la descarga. Si el backend no responde, la descarga sigue igual (nunca se castiga a la
// persona por un error nuestro). El nombre y el correo se recuerdan en este navegador para la siguiente descarga.
import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { AVISO_PRIVACIDAD } from "@/lib/legal/documentos";
import { DOCS_AVISO, registrarAceptacion } from "@/lib/legal/aceptacion";
import { NOTICIAS, cuerpoDescarga, revisarLead } from "@/lib/recursos/reglas.mjs";

const CLAVE = "adamia-recursos-contacto";
const leerGuardado = () => { try { return JSON.parse(localStorage.getItem(CLAVE) ?? "{}"); } catch { return {}; } };
const guardar = (v) => { try { localStorage.setItem(CLAVE, JSON.stringify(v)); } catch { /* sin almacenamiento: no pasa nada */ } };

export default function FormularioDescarga({ recurso }) {
  const id = useId();
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [aviso, setAviso] = useState(false);
  const [noticias, setNoticias] = useState(false);
  const [tocado, setTocado] = useState(false);
  const [estado, setEstado] = useState("listo");
  useEffect(() => { const g = leerGuardado(); if (g.nombre) setNombre(g.nombre); if (g.correo) setCorreo(g.correo); }, []);
  const { valido, errores } = revisarLead({ nombre, correo, aviso });

  const descargar = () => {
    const a = document.createElement("a");
    a.href = recurso.archivo;
    a.download = recurso.archivo.split("/").pop();
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const enviar = async (e) => {
    e.preventDefault();
    setTocado(true);
    if (!valido) return;
    setEstado("enviando");
    guardar({ nombre: nombre.trim(), correo: correo.trim() });
    const backend = process.env.NEXT_PUBLIC_RUTA_BACKEND;
    if (backend) {
      registrarAceptacion({ contexto: "contacto", documentos: DOCS_AVISO, nombre: nombre.trim(), correo: correo.trim() });
      try {
        const r = await fetch(`${backend}/checador/prospectos/publico`, {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify(cuerpoDescarga({ nombre, correo, noticias, slug: recurso.slug, avisoVersion: AVISO_PRIVACIDAD.version })),
        });
        if (!r.ok) console.error("No se guardó la descarga:", r.status);
      } catch (error) {
        console.error("No se guardó la descarga:", error);
      }
    }
    descargar();
    setEstado("listo-descarga");
  };

  if (estado === "listo-descarga") {
    return (
      <div className="rec-ok" role="status" data-estado="descargado">
        <b>Tu descarga empezó.</b>
        <span>También te mandamos el enlace a <b>{correo.trim()}</b> por si lo necesitas después.</span>
        <span><button type="button" className="btn btn-line-azul" onClick={descargar}>Descargar otra vez</button></span>
      </div>
    );
  }

  return (
    <form className="rec-lead" onSubmit={enviar} noValidate aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`}>Descárgala gratis</h2>
      <p className="rec-nota">Déjanos tu nombre y correo: la descarga empieza al instante y te mandamos el enlace.</p>
      <div className="rec-campo">
        <label htmlFor={`${id}-n`}>Nombre</label>
        <input id={`${id}-n`} name="nombre" autoComplete="name" maxLength={150} value={nombre} onChange={(e) => setNombre(e.target.value)} aria-invalid={tocado && errores.nombre ? true : undefined} aria-describedby={tocado && errores.nombre ? `${id}-en` : undefined} />
        {tocado && errores.nombre ? <span id={`${id}-en`} className="rec-error">{errores.nombre}</span> : null}
      </div>
      <div className="rec-campo">
        <label htmlFor={`${id}-c`}>Correo</label>
        <input id={`${id}-c`} name="correo" type="email" inputMode="email" autoComplete="email" maxLength={255} placeholder="nombre@empresa.com" value={correo} onChange={(e) => setCorreo(e.target.value)} aria-invalid={tocado && errores.correo ? true : undefined} aria-describedby={tocado && errores.correo ? `${id}-ec` : undefined} />
        {tocado && errores.correo ? <span id={`${id}-ec`} className="rec-error">{errores.correo}</span> : null}
      </div>
      <label className="rec-chk" htmlFor={`${id}-a`}>
        <input id={`${id}-a`} type="checkbox" checked={aviso} onChange={(e) => setAviso(e.target.checked)} aria-invalid={tocado && errores.aviso ? true : undefined} />
        <span>He leído y acepto el <Link href="/aviso-privacidad" target="_blank">Aviso de privacidad</Link>.</span>
      </label>
      {tocado && errores.aviso ? <span className="rec-error">{errores.aviso}</span> : null}
      {/* Aparte del aviso y desmarcada: es un permiso distinto (se guarda con su propia constancia). */}
      <label className="rec-chk" htmlFor={`${id}-x`}>
        <input id={`${id}-x`} type="checkbox" checked={noticias} onChange={(e) => setNoticias(e.target.checked)} />
        <span>{NOTICIAS.texto} <span className="rec-nota">(opcional)</span></span>
      </label>
      <button type="submit" className="btn btn-primary" disabled={estado === "enviando"}>{estado === "enviando" ? "Preparando…" : `Descargar ${recurso.formato === "xlsx" ? "el Excel" : "el Word"}`}</button>
    </form>
  );
}
