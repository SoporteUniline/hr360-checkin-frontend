"use client";

// Organigrama (OT-005 · R1): las dos formas de ver cualquier árbol (persona, puesto o departamento).
// Árbol: <ul>/<li> anidados con las líneas en CSS (organigrama.module.css). Lista: filas con sangría (teléfono).
import { Foto } from "./Tarjetas";
import s from "./organigrama.module.css";

/**
 * `vista`: { clave(n), tarjeta(n, { plegado, alPlegar }), fila(n) → { persona, titulo, detalle, color, abrir } }.
 * `plegados`: Set de claves plegadas; `alPlegar(clave)` las alterna.
 */
export function Arbol({ raices, vista, plegados, alPlegar }) {
  const rama = (nodos) => (
    <ul>
      {nodos.map((n) => {
        const clave = vista.clave(n);
        const plegado = plegados.has(clave);
        return (
          <li key={clave}>
            {vista.tarjeta(n, { plegado, alPlegar: () => alPlegar(clave) })}
            {n.hijos.length && !plegado ? rama(n.hijos) : null}
          </li>
        );
      })}
    </ul>
  );
  return rama(raices);
}

export function Lista({ raices, vista, plegados, alPlegar }) {
  const filas = (nodos) => nodos.map((n) => {
    const clave = vista.clave(n);
    const abierto = !plegados.has(clave);
    const f = vista.fila(n);
    return (
      <div key={clave}>
        <div className={s.fila} style={{ "--c": f.color }} role="button" tabIndex={0} data-fila={clave} onClick={f.abrir}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f.abrir(); } }}>
          <Foto persona={f.persona} className={s.mini} />
          <span className={s.texto}><b>{f.titulo}</b><span>{f.detalle}</span></span>
          {n.hijos.length ? (
            <button type="button" className={s.plegar} aria-expanded={abierto} onClick={(e) => { e.stopPropagation(); alPlegar(clave); }}
              aria-label={`${abierto ? "Ocultar" : "Mostrar"} lo que depende de ${f.titulo}`}>
              {n.hijos.length} {abierto ? "▾" : "▸"}
            </button>
          ) : null}
        </div>
        {n.hijos.length && abierto ? <div className={s.hijos}>{filas(n.hijos)}</div> : null}
      </div>
    );
  });
  return <div className={s.lista} data-lista-organigrama>{filas(raices)}</div>;
}
