"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { rutaDeInstancia } from "@/lib/demo-base-path.mjs";
import { inicioDemo } from "@/lib/demo-compartida.mjs";

export default function EntradaDemo({ motivo }) {
  const enCurso = useRef(false);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState(
    motivo === "fin" ? "Tu visita finalizó. Puedes iniciar otra cuando haya espacio." :
    motivo === "servicio" ? "La demo no está disponible temporalmente." : "",
  );

  async function entrar() {
    if (enCurso.current) return;
    enCurso.current = true;
    setCargando(true);
    setAviso("");
    try {
      const abrir = () => fetch(rutaDeInstancia("/demo/entrar"), { method: "POST" });
      const respuesta = navigator.locks ? await navigator.locks.request("adamia-demo-entrada", abrir) : await abrir();
      if (respuesta.ok) {
        window.location.replace(rutaDeInstancia(inicioDemo));
        return;
      }
      setAviso(respuesta.status === 429
        ? "Los espacios están ocupados o hubo demasiados intentos. Puedes reintentar en unos momentos."
        : "La demo no está disponible temporalmente. Vuelve a intentarlo.");
    } catch {
      setAviso("No se pudo conectar con la demo. Vuelve a intentarlo.");
    }
    enCurso.current = false;
    setCargando(false);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 px-6">
      <h1 className="text-3xl font-semibold">Demo de Adamia HR360</h1>
      <p>Explora el panel de Recursos Humanos con datos ficticios durante 30 minutos. Puedes entrar sin registrarte.</p>
      <Button onClick={entrar} disabled={cargando} className="self-start">
        {cargando ? "Preparando tu visita…" : aviso ? "Reintentar" : "Iniciar demo"}
      </Button>
      <p role="status">{aviso}</p>
    </main>
  );
}
