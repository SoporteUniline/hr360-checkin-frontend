"use client";

// Organigrama (OT-005 · R1 · D-008): confirmar el cambio de jefe inmediato. Antes de guardar se pide al servidor lo que
// cambia (equipo directo, solicitudes pendientes) y si el cambio no se puede (círculo, baja…).
import { useEffect, useState } from "react";
import { VentanaChica } from "@/components/formulario";
import { mensajeError } from "@/components/nomina/comun";
import { cambiarJefe, efectos } from "@/lib/organigrama/api";

export default function CambiarJefe({ cambio, empresa, nombreDe, alCerrar, alListo }) {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const { persona, jefe } = cambio ?? {};

  useEffect(() => {
    if (!persona) return undefined;
    let vigente = true;
    setInfo(null);
    setError(null);
    efectos(empresa, persona.id, jefe?.id ?? null)
      .then((r) => { if (vigente) { setInfo(r); setError(r.error); } })
      .catch((e) => { if (vigente) setError(mensajeError(e, "No se pudo revisar el cambio.")); });
    return () => { vigente = false; };
  }, [empresa, persona, jefe]);

  const guardar = async () => {
    setGuardando(true);
    try {
      await cambiarJefe(persona.id, jefe?.id ?? null);
      alListo(`${persona.nombre} ahora reporta a ${jefe?.nombre ?? "nadie (queda hasta arriba)"}.`);
    } catch (e) {
      setError(mensajeError(e, "No se pudo cambiar el jefe."));
    } finally {
      setGuardando(false);
    }
  };

  const anterior = info ? (info.jefe_anterior == null ? "nadie" : nombreDe(info.jefe_anterior)) : "…";
  return (
    <VentanaChica abierta={Boolean(persona)} alCambiar={(a) => { if (!a) alCerrar(); }} titulo="Cambiar jefe inmediato"
      alGuardar={guardar} textoGuardar="Cambiar jefe" guardando={guardando} deshabilitado={!info || Boolean(error)}>
      {persona ? (
        <div className="space-y-3 text-sm text-slate-700" data-cambiar-jefe>
          <p>
            <b>{persona.nombre}</b> va a reportar a <b>{jefe?.nombre ?? "nadie (queda hasta arriba)"}</b> en lugar de {anterior}.
          </p>
          {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p> : null}
          {info && !error ? (
            <ul className="list-disc space-y-1 pl-5" data-efectos>
              <li>Se actualiza el jefe inmediato en su ficha y queda en el historial.</li>
              <li>
                Las solicitudes de permisos y vacaciones que aprueba su jefe pasarán a {jefe?.nombre ?? "RH"}
                {info.solicitudes_pendientes ? ` (tiene ${info.solicitudes_pendientes} pendiente${info.solicitudes_pendientes === 1 ? "" : "s"})` : ""}.
              </li>
              {info.equipo ? <li>Su equipo directo ({info.equipo} {info.equipo === 1 ? "persona" : "personas"}) se mueve junto con {persona.nombre}.</li> : null}
              <li>En Mi equipo, evaluaciones y Clima aparecerá con su nuevo jefe.</li>
            </ul>
          ) : null}
          {!info && !error ? <p role="status" className="text-slate-500">Revisando qué cambia…</p> : null}
        </div>
      ) : null}
    </VentanaChica>
  );
}
