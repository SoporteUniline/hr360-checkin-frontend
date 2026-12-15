"use client";

// Parte interactiva de un curso gratis (14/12/2026): formulario de registro y los videos. Al registrarse se guarda al
// prospecto (src/lib/cursos/registro.js) y se recuerda en este navegador (localStorage, con try/catch) para no pedirlo
// otra vez. Un capítulo sin archivo (catálogo: listo = false) o cuyo video no carga muestra «Próximamente».
// `sitio_web` es la trampa para robots (oculta para las personas; el backend la ignora en silencio).
import { useEffect, useId, useState } from "react";
import AceptoLegal from "@/components/legal/AceptoLegal";
import BloqueVenta from "./BloqueVenta";
import { RANGOS_EMPLEADOS, capituloDisponible, erroresRegistro } from "@/lib/cursos/catalogo.mjs";
import { guardarRegistroCurso, guardarRegistroLocal, leerRegistroLocal } from "@/lib/cursos/registro";

const VACIO = { nombre: "", empresa: "", whatsapp: "", empleados: "", correo: "", aviso: false, sitio_web: "" };
const ORDEN = ["nombre", "empresa", "whatsapp", "empleados", "correo", "aviso"];

function Formulario({ curso, onListo }) {
  const id = useId();
  const [f, setF] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const set = (k) => (e) => {
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setF((x) => ({ ...x, [k]: v }));
    setErrores((x) => ({ ...x, [k]: undefined, general: undefined }));
  };
  const enviar = async (ev) => {
    ev.preventDefault();
    const errs = erroresRegistro(f);
    setErrores(errs);
    const primero = ORDEN.find((k) => errs[k]);
    if (primero) { document.getElementById(`${id}-${primero}`)?.focus(); return; }
    setEnviando(true);
    const r = await guardarRegistroCurso(f, { slug: curso.slug });
    setEnviando(false);
    // Un 400 trae un mensaje para la persona (dato mal escrito): se muestra y no se desbloquea. Cualquier otra falla
    // (backend caído, sin red) no le cuesta el curso a la persona.
    if (r.error) { setErrores({ general: r.error }); return; }
    guardarRegistroLocal(curso.slug);
    onListo();
  };
  const err = (k) => (errores[k] ? <span id={`${id}-${k}-e`} className="rec-error">{errores[k]}</span> : null);
  const inv = (k) => (errores[k] ? { "aria-invalid": true, "aria-describedby": `${id}-${k}-e` } : {});
  return (
    <form className="eb-form cur-form" onSubmit={enviar} noValidate aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`}>Regístrate gratis y ve los 5 videos</h2>
      <div className="rec-campo"><label htmlFor={`${id}-nombre`}>Nombre</label>
        <input id={`${id}-nombre`} name="nombre" autoComplete="name" maxLength={150} value={f.nombre} onChange={set("nombre")} {...inv("nombre")} />{err("nombre")}</div>
      <div className="rec-campo"><label htmlFor={`${id}-empresa`}>Empresa</label>
        <input id={`${id}-empresa`} name="empresa" autoComplete="organization" maxLength={150} value={f.empresa} onChange={set("empresa")} {...inv("empresa")} />{err("empresa")}</div>
      <div className="rec-campo"><label htmlFor={`${id}-whatsapp`}>WhatsApp <span className="rec-nota">(10 dígitos)</span></label>
        <input id={`${id}-whatsapp`} name="whatsapp" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={20} placeholder="33 1234 5678" value={f.whatsapp} onChange={set("whatsapp")} {...inv("whatsapp")} />{err("whatsapp")}</div>
      <div className="rec-campo"><label htmlFor={`${id}-empleados`}>¿Cuántas personas trabajan en tu empresa?</label>
        <select id={`${id}-empleados`} name="empleados" value={f.empleados} onChange={set("empleados")} {...inv("empleados")}>
          <option value="">Elige una opción</option>
          {RANGOS_EMPLEADOS.map((r) => <option key={r.clave} value={r.clave}>{r.nombre}</option>)}
        </select>{err("empleados")}</div>
      <div className="rec-campo"><label htmlFor={`${id}-correo`}>Correo <span className="rec-nota">(opcional)</span></label>
        <input id={`${id}-correo`} name="correo" type="email" inputMode="email" autoComplete="email" maxLength={255} placeholder="nombre@empresa.com" value={f.correo} onChange={set("correo")} {...inv("correo")} />{err("correo")}</div>
      <div className="rec-trampa" aria-hidden="true">
        <label htmlFor={`${id}-sitio`}>Sitio web</label>
        <input id={`${id}-sitio`} name="sitio_web" tabIndex={-1} autoComplete="off" value={f.sitio_web} onChange={set("sitio_web")} />
      </div>
      <AceptoLegal id={`${id}-aviso`} checked={f.aviso} onChange={(v) => { setF((x) => ({ ...x, aviso: v })); setErrores((x) => ({ ...x, aviso: undefined })); }} className="eb-acepto" />
      {err("aviso")}
      {errores.general ? <p className="rec-error" role="alert">{errores.general}</p> : null}
      <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? "Registrando…" : "Ver los videos gratis"}</button>
    </form>
  );
}

function Video({ cap, curso }) {
  const [fallo, setFallo] = useState(false);
  if (!capituloDisponible(cap) || fallo) {
    return (
      <div className="cur-pronto" role="note">
        <b>Próximamente</b>
        <span>Este video se publica muy pronto. Vuelve a esta página para verlo.</span>
      </div>
    );
  }
  return (
    // Sin subtítulos todavía: el resumen del capítulo va arriba del video.
    <video className="cur-video" controls playsInline preload="none" poster={cap.portada || curso.og} src={cap.video} onError={() => setFallo(true)}>
      Tu navegador no puede reproducir este video.
    </video>
  );
}

export default function CursoInteractivo({ curso, children }) {
  const [registrado, setRegistrado] = useState(false);
  useEffect(() => { setRegistrado(leerRegistroLocal(curso.slug)); }, [curso.slug]);
  const listo = () => {
    setRegistrado(true);
    requestAnimationFrame(() => document.getElementById("capitulos")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  return (
    <>
      <section className="cur-hero">
        <div className="cur-info">{children}</div>
        <div className="cur-lado" id="registro">
          {registrado ? (
            <div className="eb-form cur-form" role="status">
              <h2>¡Listo! Ya puedes ver los videos</h2>
              <p className="rec-nota">Los 5 capítulos están abajo. Esta página recordará tu registro en este navegador.</p>
              <a className="btn btn-primary" href="#capitulos">Ir a los videos</a>
            </div>
          ) : <Formulario curso={curso} onListo={listo} />}
        </div>
      </section>

      <section id="capitulos" className="cur-caps" aria-labelledby="cur-caps-t">
        <h2 id="cur-caps-t">Los {curso.capitulos.length} videos del curso</h2>
        {!registrado ? <p className="cur-candado">Regístrate gratis arriba para desbloquear los videos.</p> : null}
        <ol className="cur-lista">
          {curso.capitulos.map((cap) => (
            <li key={cap.n} className="cur-cap" id={`capitulo-${cap.n}`}>
              <div className="cur-cap-cab">
                <span className="cur-num" aria-hidden="true">{cap.n}</span>
                <div>
                  <span className="rec-tipo">Capítulo {cap.n}{cap.duracion ? ` · ${cap.duracion}` : ""}</span>
                  <h3>{cap.titulo}</h3>
                  <p>{cap.resumen}</p>
                </div>
              </div>
              {registrado ? (
                <>
                  <Video cap={cap} curso={curso} />
                  <BloqueVenta venta={curso.venta} />
                </>
              ) : (
                <a className="cur-bloqueado" href="#registro">
                  <b>Video bloqueado</b>
                  <span>Regístrate gratis para verlo →</span>
                </a>
              )}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
