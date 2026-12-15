"use client";

import { useEffect, useState } from "react";
import { rutaDeInstancia } from "@/lib/demo-base-path.mjs";
import { Button } from "@/components/ui/button";
import { cabeceraVisita, demoApi, visitaTerminada } from "@/lib/demo-compartida.mjs";

let cerrando = false;

export async function salirDemo(motivo) {
  if (cerrando) return;
  cerrando = true;
  const id = document.querySelector("[data-visita-demo]")?.dataset.visitaDemo;
  window.dispatchEvent(new Event("adamia:demo-cerrando"));
  try {
    await fetch(rutaDeInstancia("/demo/salir"), { method: "POST", headers: { [cabeceraVisita]: id || "" }, signal: AbortSignal.timeout(5000) });
  } finally {
    window.location.replace(rutaDeInstancia(motivo === "fin" ? "/demo?motivo=fin" : "/demo"));
  }
}

export default function VisitaDemo({ vence, id, identidad = "rh" }) {
  const [segundos, setSegundos] = useState(null);
  const [aviso, setAviso] = useState("");
  const [cambiando, setCambiando] = useState(false);
  async function cambiarIdentidad(identidad) {
    setCambiando(true);
    try {
      const respuesta = await fetch(rutaDeInstancia("/demo/identidad"), {
        method: "POST",
        headers: { [cabeceraVisita]: id, "Content-Type": "application/json" },
        body: JSON.stringify({ identidad }),
      });
      if (!respuesta.ok) throw new Error("Identidad no disponible");
      window.location.replace(rutaDeInstancia((await respuesta.json()).destino));
    } catch {
      setAviso("No se pudo cambiar la identidad de demostración.");
      setCambiando(false);
    }
  }
  useEffect(() => {
    const controlador = new AbortController();
    let siguiente;
    function detener() {
      controlador.abort();
      clearTimeout(siguiente);
    }
    function actualizar() {
      const quedan = Math.max(0, Math.ceil((vence - Date.now()) / 1000));
      setSegundos(quedan);
      if (!quedan) void salirDemo("fin").catch(() => {});
    }
    async function presencia() {
      if (controlador.signal.aborted) return;
      try {
        const respuesta = await fetch(`${demoApi}/demo/heartbeat`, {
          method: "POST",
          headers: { [cabeceraVisita]: id },
          signal: AbortSignal.any([controlador.signal, AbortSignal.timeout(10000)]),
        });
        if (controlador.signal.aborted) return;
        if (visitaTerminada(respuesta.status)) {
          void salirDemo("fin").catch(() => {});
          return;
        }
        setAviso(respuesta.ok ? "" : "Presencia temporalmente indisponible");
      } catch {
        if (!controlador.signal.aborted) setAviso("Conexión interrumpida");
      }
      if (!controlador.signal.aborted) siguiente = setTimeout(presencia, 22000);
    }

    function liderar() {
      if (controlador.signal.aborted) return;
      void presencia();
      return new Promise((resolve) => controlador.signal.addEventListener("abort", resolve, { once: true }));
    }

    window.addEventListener("adamia:demo-cerrando", detener);
    actualizar();
    const reloj = setInterval(actualizar, 1000);
    if (navigator.locks) {
      navigator.locks.request(`adamia-demo-presencia-${id}`, { signal: controlador.signal }, liderar).catch(() => {});
    } else {
      liderar();
    }
    return () => {
      detener();
      clearInterval(reloj);
      window.removeEventListener("adamia:demo-cerrando", detener);
    };
  }, [vence, id]);

  return (
    <div className="flex flex-wrap items-center gap-x-3 text-xs">
      <span>Demo · Datos ficticios</span>
      <span aria-label="Tiempo restante">{segundos === null ? "—" : `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`}</span>
      <label className="flex items-center gap-2">
        Identidad de demostración
        <select value={identidad} disabled={cambiando} onChange={(evento) => void cambiarIdentidad(evento.target.value)} className="rounded border bg-background px-2 py-1">
          <option value="dueno">Dueño ficticio</option>
          <option value="rh">RH ficticio</option>
          <option value="jefe">Jefe ficticio</option>
          <option value="empleado">Empleado ficticio</option>
        </select>
      </label>
      {aviso && <span role="status">{aviso}</span>}
      <Button variant="ghost" size="sm" onClick={() => void salirDemo().catch(() => {})}>Salir de la demo</Button>
    </div>
  );
}
