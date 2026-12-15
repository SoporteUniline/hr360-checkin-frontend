"use client";

// «Hazlo con IA» (05/12/2026, docs/marketing-rh.md): borrador de una política de empresa o de una descripción de puesto.
// Pide los datos del documento y el mismo formulario de prospectos (nombre, correo, Aviso de privacidad y la casilla de
// noticias aparte y opcional). Lleva una trampa invisible para robots (sitio_web). El backend limita por IP y por correo.
// El borrador se ve aquí, se descarga en Word (se arma en el navegador) y además llega por correo con el .docx adjunto.
// Sin la llave de la IA en el servidor (503) se ofrece la plantilla en Word.
import { useId, useState } from "react";
import Link from "next/link";
import { AVISO_PRIVACIDAD } from "@/lib/legal/documentos";
import { DOCS_AVISO, registrarAceptacion } from "@/lib/legal/aceptacion";
import { NOTICIAS, TEMAS_POLITICA, TOLERANCIAS, archivoDocx, cuerpoGenerador, resultadoGenerador, revisarLead } from "@/lib/recursos/reglas.mjs";
import DocumentoVista from "./DocumentoVista";

const ESQUELETO = {
  politica: (d) => ({
    titulo: `Política de ${(TEMAS_POLITICA.find((t) => t.id === d.tema)?.texto ?? "la empresa").toLowerCase()}`,
    subtitulo: `${d.empresa || "Tu empresa"} · Versión 1 · Vista previa de la estructura`,
    bloques: [
      { tipo: "h2", texto: "1. Objetivo" }, { tipo: "p", texto: "Para qué existe esta política, en una o dos frases." },
      { tipo: "h2", texto: "2. A quién aplica" }, { tipo: "p", texto: `A todas las personas que trabajan en ${d.empresa || "tu empresa"}.` },
      { tipo: "h2", texto: "3. Qué hacemos" }, { tipo: "p", texto: d.tema === "asistencia" ? `Registramos entrada y salida. ${d.tolerancia === "Sin tolerancia" ? "No hay tolerancia." : `Tolerancia de ${d.tolerancia}.`}` : "La regla paso a paso, con tiempos y responsables." },
      { tipo: "h2", texto: "4. Qué no está permitido" }, { tipo: "h2", texto: "5. Si no se cumple" }, { tipo: "h2", texto: "6. Quién la revisa" },
      { tipo: "nota", texto: "La IA escribe el contenido completo al presionar «Generar borrador»." },
    ],
  }),
  descripcion_puesto: (d) => ({
    titulo: `Descripción de puesto: ${d.puesto || "nombre del puesto"}`,
    subtitulo: `${d.empresa || "Tu empresa"} · Vista previa de la estructura`,
    bloques: [
      { tipo: "h2", texto: "Objetivo del puesto" }, { tipo: "h2", texto: "A quién reporta y a quién supervisa" }, { tipo: "p", texto: d.reporta_a ? `Reporta a: ${d.reporta_a}.` : "Reporta a: …" },
      { tipo: "h2", texto: "Funciones principales" }, { tipo: "h2", texto: "Responsabilidades y autoridad" }, { tipo: "h2", texto: "Indicadores de desempeño" }, { tipo: "h2", texto: "Condiciones de trabajo" },
      { tipo: "nota", texto: "La IA propone funciones e indicadores al presionar «Generar borrador»." },
    ],
  }),
};

export default function GeneradorIa({ tipo = "politica", plantilla }) {
  const id = useId();
  const [datos, setDatos] = useState(tipo === "politica" ? { tema: "asistencia", empresa: "", tolerancia: "10 minutos", notas: "" } : { puesto: "", area: "", reporta_a: "", empresa: "", notas: "" });
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [aviso, setAviso] = useState(false);
  const [noticias, setNoticias] = useState(false);
  const [trampa, setTrampa] = useState("");
  const [tocado, setTocado] = useState(false);
  const [estado, setEstado] = useState("listo");
  const [resultado, setResultado] = useState(null);
  const cambiar = (k) => (e) => setDatos((d) => ({ ...d, [k]: e.target.value }));
  const lead = revisarLead({ nombre, correo, aviso });
  const errEmpresa = datos.empresa.trim().length < 2 ? "Escribe el nombre de tu empresa." : null;
  const errPuesto = tipo === "descripcion_puesto" && datos.puesto.trim().length < 3 ? "Escribe el nombre del puesto." : null;
  const valido = lead.valido && !errEmpresa && !errPuesto;

  const generar = async (e) => {
    e.preventDefault();
    setTocado(true);
    if (!valido) return;
    setEstado("generando");
    setResultado(null);
    const backend = process.env.NEXT_PUBLIC_RUTA_BACKEND ?? "";
    registrarAceptacion({ contexto: "contacto", documentos: DOCS_AVISO, nombre: nombre.trim(), correo: correo.trim() });
    try {
      const r = await fetch(`${backend}/checador/recursos/publico/generar`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(cuerpoGenerador({ tipo, datos, nombre, correo, noticias, avisoVersion: AVISO_PRIVACIDAD.version, trampa })),
      });
      setResultado(resultadoGenerador(r.status, await r.json().catch(() => ({}))));
    } catch {
      setResultado(resultadoGenerador(0));
    }
    setEstado("listo");
  };

  const descargarWord = async () => {
    const { documentoDocx } = await import("@/lib/recursos/docx.mjs");
    const blob = await documentoDocx(resultado.documento, { tipo: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = archivoDocx(resultado.documento.titulo);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const documento = resultado?.tipo === "ok" ? resultado.documento : ESQUELETO[tipo](datos);
  const error = (k, m) => (tocado && m ? <span id={`${id}-${k}`} className="rec-error">{m}</span> : null);

  return (
    <div className="rec-gen" data-generador={tipo}>
      <form className="rec-panel" onSubmit={generar} noValidate aria-labelledby={`${id}-t`}>
        <h2 id={`${id}-t`}>{tipo === "politica" ? "Hazlo con IA: política de la empresa" : "Hazlo con IA: descripción de puesto"}</h2>
        <p className="rec-nota">Llena unos datos y ADAMIA te arma el borrador. <b>No es asesoría legal:</b> revísalo con tu abogado antes de publicarlo.</p>
        {tipo === "politica" ? (
          <>
            <div className="rec-campo"><label htmlFor={`${id}-tema`}>Tema</label>
              <select id={`${id}-tema`} value={datos.tema} onChange={cambiar("tema")}>{TEMAS_POLITICA.map((t) => <option key={t.id} value={t.id}>{t.texto}</option>)}</select></div>
            {datos.tema === "asistencia" ? (
              <div className="rec-campo"><label htmlFor={`${id}-tol`}>Tolerancia de llegada</label>
                <select id={`${id}-tol`} value={datos.tolerancia} onChange={cambiar("tolerancia")}>{TOLERANCIAS.map((t) => <option key={t}>{t}</option>)}</select></div>
            ) : null}
          </>
        ) : (
          <>
            <div className="rec-campo"><label htmlFor={`${id}-p`}>Nombre del puesto</label>
              <input id={`${id}-p`} maxLength={100} value={datos.puesto} onChange={cambiar("puesto")} placeholder="Ejemplo: Auxiliar de almacén" aria-invalid={tocado && errPuesto ? true : undefined} />{error("ep", errPuesto)}</div>
            <div className="rec-campo"><label htmlFor={`${id}-ar`}>Área (opcional)</label><input id={`${id}-ar`} maxLength={100} value={datos.area} onChange={cambiar("area")} /></div>
            <div className="rec-campo"><label htmlFor={`${id}-ra`}>Reporta a (opcional)</label><input id={`${id}-ra`} maxLength={100} value={datos.reporta_a} onChange={cambiar("reporta_a")} /></div>
          </>
        )}
        <div className="rec-campo"><label htmlFor={`${id}-e`}>Nombre de tu empresa</label>
          <input id={`${id}-e`} maxLength={120} value={datos.empresa} onChange={cambiar("empresa")} autoComplete="organization" aria-invalid={tocado && errEmpresa ? true : undefined} />{error("ee", errEmpresa)}</div>
        <div className="rec-campo"><label htmlFor={`${id}-no`}>Algo que debamos considerar (opcional)</label>
          <textarea id={`${id}-no`} maxLength={300} value={datos.notas} onChange={cambiar("notas")} placeholder={tipo === "politica" ? "Ejemplo: tenemos dos turnos y una sucursal" : "Ejemplo: maneja montacargas y recibe proveedores"} /></div>
        <div className="rec-lead">
          <b>Recíbelo en Word</b>
          <div className="rec-campo"><label htmlFor={`${id}-n`}>Tu nombre</label><input id={`${id}-n`} autoComplete="name" maxLength={150} value={nombre} onChange={(e) => setNombre(e.target.value)} aria-invalid={tocado && lead.errores.nombre ? true : undefined} />{error("en", lead.errores.nombre)}</div>
          <div className="rec-campo"><label htmlFor={`${id}-c`}>Tu correo</label><input id={`${id}-c`} type="email" inputMode="email" autoComplete="email" maxLength={255} value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="nombre@empresa.com" aria-invalid={tocado && lead.errores.correo ? true : undefined} />{error("ec", lead.errores.correo)}</div>
          <div className="rec-trampa" aria-hidden="true"><label htmlFor={`${id}-w`}>Sitio web</label><input id={`${id}-w`} tabIndex={-1} autoComplete="off" value={trampa} onChange={(e) => setTrampa(e.target.value)} /></div>
          <label className="rec-chk" htmlFor={`${id}-a`}><input id={`${id}-a`} type="checkbox" checked={aviso} onChange={(e) => setAviso(e.target.checked)} /><span>He leído y acepto el <Link href="/aviso-privacidad" target="_blank">Aviso de privacidad</Link>.</span></label>
          {error("ea", lead.errores.aviso)}
          <label className="rec-chk" htmlFor={`${id}-x`}><input id={`${id}-x`} type="checkbox" checked={noticias} onChange={(e) => setNoticias(e.target.checked)} /><span>{NOTICIAS.texto} <span className="rec-nota">(opcional)</span></span></label>
        </div>
        <button type="submit" className="btn btn-primary" disabled={estado === "generando"}>{estado === "generando" ? "Generando tu borrador…" : "Generar borrador"}</button>
        <div aria-live="polite">
          {resultado && resultado.tipo !== "ok" ? (
            <div className="rec-alerta" data-resultado={resultado.tipo}>
              <span>{resultado.texto}</span>
              {plantilla ? <span><Link className="btn btn-line-azul" href={`/blog/recursos/${plantilla}`}>Descargar la plantilla en Word</Link></span> : null}
            </div>
          ) : null}
          {resultado?.tipo === "ok" ? (
            <div className="rec-ok" data-resultado="ok">
              <b>¡Listo! Ya puedes revisar tu borrador.</b>
              <span>También te lo mandamos a <b>{correo.trim()}</b> en Word.</span>
              <span><button type="button" className="btn btn-primary" onClick={descargarWord}>Descargar en Word</button></span>
            </div>
          ) : null}
        </div>
      </form>
      <div className="rec-doc-scroll" tabIndex={0} aria-label="Borrador del documento">
        <DocumentoVista documento={documento} etiqueta={resultado?.tipo === "ok" ? "Borrador generado" : "Vista previa de la estructura"} />
      </div>
    </div>
  );
}
