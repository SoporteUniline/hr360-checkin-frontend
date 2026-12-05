"use client";

// Lista de /blog/recursos (05/12/2026, docs/marketing-rh.md; maqueta «Recursos RH»): buscador sin acentos y filtros por tipo
// (Guías, Plantillas Word, Plantillas Excel, Hazlo con IA). El filtro se guarda en la dirección (?tipo=) para compartirlo.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FILTROS, TIPOS, accionDe, filtrarRecursos } from "@/lib/recursos/catalogo.mjs";

export default function ListaRecursos({ recursos }) {
  const [filtro, setFiltro] = useState("todos");
  const [buscar, setBuscar] = useState("");
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tipo");
    if (t && FILTROS.some((f) => f.id === t)) setFiltro(t);
  }, []);
  const elegir = (id) => {
    setFiltro(id);
    const u = new URL(window.location.href);
    if (id === "todos") u.searchParams.delete("tipo"); else u.searchParams.set("tipo", id);
    window.history.replaceState(null, "", u);
  };
  const lista = useMemo(() => filtrarRecursos(recursos, { filtro, buscar }), [recursos, filtro, buscar]);

  return (
    <>
      <div className="rec-hero">
        <div>
          <span className="eyebrow">Blog · Recursos RH</span>
          <h1>Recursos RH para empezar bien</h1>
          <p>Guías, plantillas de Word y Excel y herramientas con IA, gratis, para quien está armando el área de Recursos Humanos de su empresa.</p>
        </div>
        <div className="rec-busca">
          <label htmlFor="buscar-recursos">Busca un recurso</label>
          <input id="buscar-recursos" type="search" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="«política de vacaciones», «perfil de puesto»…" />
        </div>
      </div>
      <div className="rec-filtros" role="group" aria-label="Filtrar recursos">
        {FILTROS.map((f) => <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => elegir(f.id)}>{f.texto}</button>)}
      </div>
      <p className="rec-conteo" aria-live="polite">{lista.length === 1 ? "1 recurso" : `${lista.length} recursos`}</p>
      {lista.length ? (
        <ul className="rec-rej">
          {lista.map((r) => (
            <li key={r.slug}>
              <article className="rec-card" data-tipo={r.tipo}>
                {r.portada ? <img className="rec-portada" src={r.portada} alt={`Portada del ebook ${r.titulo}`} width={495} height={640} loading="lazy" decoding="async" /> : null}
                {r.vista ? <img src={r.vista} alt={`Vista previa de la plantilla de Excel ${r.titulo}`} width={1200} height={675} loading="lazy" decoding="async" /> : null}
                <span className="rec-tipo">{TIPOS[r.tipo].etiqueta}</span>
                <h2>{r.titulo}</h2>
                <p>{r.descripcion}</p>
                <div className="rec-acc">
                  <Link className="btn btn-primary" href={r.ruta} aria-label={`${accionDe(r)}: ${r.titulo}`}>{accionDe(r)}</Link>
                  {r.guia && r.tipo !== "guia" ? <Link className="btn btn-line" href={`/blog/${r.guia}`}>Ver la guía</Link> : null}
                </div>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rec-vacio"><b>No encontramos recursos con esa búsqueda.</b> Prueba con otra palabra o <button type="button" className="btn btn-line" onClick={() => { setBuscar(""); elegir("todos"); }}>ver todos</button></div>
      )}
    </>
  );
}
