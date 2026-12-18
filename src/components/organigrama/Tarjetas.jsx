"use client";

// Organigrama (OT-005 · R1): tarjetas de persona, puesto y departamento (mockup aprobado). Clic = abrir; en «Diseñar»
// las de persona se pueden arrastrar sobre otra para cambiar a quién reportan (D-008, con confirmación).
import { useState } from "react";
import Link from "next/link";
import { iniciales } from "@/lib/organigrama/arbol.mjs";
import s from "./organigrama.module.css";

const AVISOS = {
  sin_jefe_activo: () => "Sin jefe activo",
  circulo: () => "Revisar jefe: hay un círculo",
  otra_unidad: (n) => `Reporta a ${n.jefeExterno?.nombre} · ${n.jefeExterno?.unidad || "otra unidad"}`,
};

// Foto de perfil; si no hay o no carga, sus iniciales.
export function Foto({ persona, className = "" }) {
  const [fallo, setFallo] = useState(false);
  if (persona?.foto && !fallo) {
    // eslint-disable-next-line @next/next/no-img-element -- fotos de S3 de cada empresa, sin dominio fijo para next/image
    return <img src={persona.foto} alt="" className={className} loading="lazy" onError={() => setFallo(true)} />;
  }
  return <span className={`${s.iniciales} ${className}`} aria-hidden="true">{iniciales(persona?.nombre)}</span>;
}

const teclaAbrir = (abrir) => (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    abrir();
  }
};

function BotonMas({ n, total, plegado, alPlegar, nombre }) {
  if (!n) return null;
  return (
    <button type="button" className={s.mas} data-plegar onClick={(e) => { e.stopPropagation(); alPlegar(); }}
      aria-expanded={!plegado} aria-label={`${plegado ? "Mostrar" : "Ocultar"} a quienes dependen de ${nombre}`}>
      {plegado ? `+${total}` : `${n} ▾`}
    </button>
  );
}

export function TarjetaPersona({ nodo, color, total, plegado, alPlegar, alAbrir, encontrada, disenar, elegida, arrastre }) {
  const p = nodo.persona;
  const [destino, setDestino] = useState(false);
  const clases = [s.tarjeta, nodo.hijos.length ? s.conMas : "", encontrada ? s.encontrada : "", destino ? s.destino : "", elegida ? s.elegida : ""].join(" ");
  const propsArrastre = disenar ? {
    draggable: true,
    onDragStart: (e) => { e.dataTransfer.setData("text/plain", String(p.id)); arrastre.inicio(p.id); },
    onDragEnd: () => arrastre.fin(),
    onDragOver: (e) => { if (arrastre.puedeSoltar(p.id)) { e.preventDefault(); setDestino(true); } },
    onDragLeave: () => setDestino(false),
    onDrop: (e) => { e.preventDefault(); setDestino(false); arrastre.soltar(p.id); },
  } : {};
  return (
    <div className={clases} style={{ "--c": color }} role="button" tabIndex={0} data-persona={p.id}
      aria-label={disenar ? `Elegir a ${p.nombre} para cambiar a quién reporta` : `Abrir la ficha de ${p.nombre}`}
      onClick={() => alAbrir(p)} onKeyDown={teclaAbrir(() => alAbrir(p))} {...propsArrastre}>
      <div className={s.foto}><Foto persona={p} /></div>
      <div className={s.nombre}>{p.nombre}</div>
      <div className={s.puesto}>{p.puesto || "Sin puesto"}</div>
      {p.departamento ? <span className={s.chip}><i />{p.departamento}</span> : null}
      {p.unidad ? <div className={s.unidad}>{p.unidad}</div> : null}
      {nodo.aviso ? <div className={s.aviso} data-aviso={nodo.aviso}>{AVISOS[nodo.aviso](nodo)}</div> : null}
      <BotonMas n={nodo.hijos.length} total={total} plegado={plegado} alPlegar={alPlegar} nombre={p.nombre} />
    </div>
  );
}

export function TarjetaPuesto({ nodo, color, plegado, alPlegar, alAbrir, encontrada }) {
  const caras = nodo.gente.slice(0, 3);
  const plazas = nodo.vacantes.reduce((n, v) => n + (Number(v.plazas) || 1), 0);
  const abrir = () => alAbrir(nodo);
  return (
    <div className={`${s.tarjeta} ${s.grupo} ${nodo.hijos.length ? s.conMas : ""} ${encontrada ? s.encontrada : ""}`} style={{ "--c": color }}
      role="button" tabIndex={0} data-puesto={nodo.puesto} aria-label={`Ver a quienes son ${nodo.puesto}`} onClick={abrir} onKeyDown={teclaAbrir(abrir)}>
      <div className={s.pila}>
        {caras.map((p) => <Foto key={p.id} persona={p} />)}
        {nodo.gente.length > 3 ? <span>+{nodo.gente.length - 3}</span> : null}
        {plazas ? <span title="Vacante" aria-hidden="true">+</span> : null}
      </div>
      <div className={s.nombre}>{nodo.puesto}</div>
      <div className={s.puesto}>{nodo.gente.length} {nodo.gente.length === 1 ? "persona" : "personas"}</div>
      {nodo.departamento ? <span className={s.chip}><i />{nodo.departamento}</span> : null}
      {nodo.vacantes.map((v) => (
        <div key={v.id}>
          <Link className={s.vacante} href={`/panel/reclutamiento/vacantes/${v.id}`} onClick={(e) => e.stopPropagation()} data-vacante={v.id}>
            {Number(v.plazas) > 1 ? `${v.plazas} vacantes` : "1 vacante"} abierta{Number(v.plazas) > 1 ? "s" : ""}
          </Link>
        </div>
      ))}
      <BotonMas n={nodo.hijos.length} total={nodo.hijos.length} plegado={plegado} alPlegar={alPlegar} nombre={nodo.puesto} />
    </div>
  );
}

export function TarjetaDepartamento({ nodo, color, plegado, alPlegar, alAbrir, encontrada }) {
  const [jefe, ...otros] = nodo.responsables;
  const resto = nodo.gente.filter((p) => !nodo.responsables.includes(p));
  const abrir = () => alAbrir(jefe);
  return (
    <div className={`${s.tarjeta} ${s.depto} ${nodo.hijos.length ? s.conMas : ""} ${encontrada ? s.encontrada : ""}`} style={{ "--c": color }}
      role="button" tabIndex={0} data-departamento={nodo.departamento} aria-label={`Abrir la ficha de ${jefe?.nombre}, responsable de ${nodo.departamento}`}
      onClick={abrir} onKeyDown={teclaAbrir(abrir)}>
      <div className={s.cabeza}>{nodo.departamento}</div>
      <div className={s.foto}><Foto persona={jefe} /></div>
      <div className={s.nombre}>{jefe?.nombre}</div>
      <div className={s.puesto}>{jefe?.puesto || "Sin puesto"}</div>
      {otros.length ? <div className={s.unidad}>y {otros.map((p) => p.nombre).join(", ")}</div> : null}
      {resto.length ? (
        <div className={s.pila} style={{ marginTop: 10 }}>
          {resto.slice(0, 4).map((p) => <Foto key={p.id} persona={p} />)}
          {resto.length > 4 ? <span>+{resto.length - 4}</span> : null}
        </div>
      ) : null}
      <div className={s.puesto}>{nodo.gente.length} {nodo.gente.length === 1 ? "persona" : "personas"}</div>
      <BotonMas n={nodo.hijos.length} total={nodo.hijos.length} plegado={plegado} alPlegar={alPlegar} nombre={nodo.departamento} />
    </div>
  );
}
