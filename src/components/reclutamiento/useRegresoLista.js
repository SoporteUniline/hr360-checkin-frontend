"use client";

// Regla 1 (F0 · OT-001a): al volver de la ficha, la fila que se abrió queda a la vista y marcada (una sola vez).
// Mismo patrón que tareas/Revisar.jsx: sessionStorage guarda qué fila se abrió y desde qué dirección.
import { useEffect, useRef, useState } from "react";

const CLAVE = "adamia:reclutamiento:ultimo";
const sesion = {
  leer: () => { try { return JSON.parse(window.sessionStorage.getItem(CLAVE) ?? "null"); } catch { return null; } },
  poner: (v) => { try { window.sessionStorage.setItem(CLAVE, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
  quitar: () => { try { window.sessionStorage.removeItem(CLAVE); } catch { /* nada */ } },
};
const aqui = () => `${window.location.pathname}${window.location.search}`;

/** Recuerda la fila que se abre desde la dirección actual. */
export function recordarFila(id) {
  if (typeof window === "undefined") return;
  sesion.poner({ id: String(id), ruta: aqui() });
}

/**
 * listo: la lista ya tiene datos. atributo: el data-* de las filas (p. ej. "data-candidato").
 * → id de la fila marcada (o null).
 */
export function useRegresoLista(listo, atributo = "data-candidato") {
  const [marcada, setMarcada] = useState(null);
  const hecho = useRef(false);
  useEffect(() => {
    if (hecho.current || !listo) return;
    hecho.current = true;
    const guardado = sesion.leer();
    if (!guardado || guardado.ruta !== aqui()) return;
    sesion.quitar();
    setMarcada(guardado.id);
    const enfocar = () => {
      const fila = [...document.querySelectorAll(`[${atributo}="${CSS.escape(guardado.id)}"]`)].find(
        (el) => el.getBoundingClientRect().height > 0
      );
      fila?.scrollIntoView({ block: "center" });
      fila?.querySelector("button, a")?.focus({ preventScroll: true });
    };
    // Dos veces: al dibujarse y después del desplazamiento al inicio que hace el enrutador.
    requestAnimationFrame(enfocar);
    const t = setTimeout(enfocar, 200);
    return () => clearTimeout(t);
  }, [listo, atributo]);
  return marcada;
}
