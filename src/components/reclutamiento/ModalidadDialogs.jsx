"use client";

// Editar y eliminar una modalidad propia de la empresa (03/12/2026; Reclutamiento › Catálogos). VENTANA CHICA, como los
// catálogos de Configuración. Las tres base (Presencial, Híbrida, Remota) no se tocan: no ofrecen estas acciones.
// Eliminar: si una vacante vigente la usa no se puede (el servidor responde 409 con cuántas); la ventana lo explica.
import { useEffect, useState } from "react";
import { CampoFormulario, VentanaChica } from "@/components/formulario";
import { normalize } from "@/lib/reclutamiento/model";

const textoVacantes = (n) => `${n} ${n === 1 ? "vacante" : "vacantes"}`;

export function ModalidadFormDialog({ modalidad, modalidades = [], onClose, onUpdate }) {
  const [name, setName] = useState("");
  const [requiresBranch, setRequiresBranch] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!modalidad) return;
    setName(modalidad.name ?? "");
    setRequiresBranch(Boolean(modalidad.requiresBranch));
    setError("");
  }, [modalidad]);

  const guardar = async () => {
    const limpio = name.trim().replace(/\s+/g, " ");
    if (!limpio) return setError("Escribe el nombre de la modalidad.");
    if (modalidades.some((m) => m.id !== modalidad.id && normalize(m.name) === normalize(limpio))) {
      return setError("Ya existe una modalidad con ese nombre.");
    }
    setSaving(true);
    const answer = await onUpdate(modalidad.id, { nombre: limpio, requiere_sucursal: requiresBranch });
    setSaving(false);
    if (answer?.ok) onClose();
    else setError(answer?.message || "No se pudo guardar la modalidad.");
  };

  return (
    <VentanaChica
      abierta={Boolean(modalidad)}
      alCambiar={(abierta) => { if (!abierta) onClose(); }}
      titulo="Editar modalidad"
      descripcion="Las vacantes que la usan se quedan con ella y toman el nombre nuevo al volver a guardarse."
      alGuardar={guardar}
      guardando={saving}
      deshabilitado={!name.trim()}
    >
      <CampoFormulario id="modalidad-editar-nombre" etiqueta="Nombre de la modalidad" obligatorio error={error || null}>
        {(p) => (
          <input {...p} value={name} maxLength={40} placeholder="Ej. En campo" autoFocus
            onChange={(e) => { setName(e.target.value); setError(""); }} />
        )}
      </CampoFormulario>
      <label className="flex h-9 cursor-pointer items-center gap-2 text-[13px] font-semibold text-slate-900">
        <input type="checkbox" className="h-4 w-4 accent-[#2563eb]" checked={requiresBranch}
          onChange={(e) => setRequiresBranch(e.target.checked)} data-campo-requiere-sucursal="" />
        Requiere una sucursal
      </label>
    </VentanaChica>
  );
}

// Cuántas vacantes la usan lo decide el servidor (409 con cuántas): el resumen no distingue las vacantes viejas que solo
// traen la modalidad en texto.
export function ModalidadDeleteDialog({ modalidad, onClose, onDelete }) {
  const [saving, setSaving] = useState(false);
  const [bloqueo, setBloqueo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { setBloqueo(null); setError(""); }, [modalidad]);

  const vacantes = bloqueo ?? 0;
  const conVacantes = vacantes > 0;

  const eliminar = async () => {
    if (conVacantes) return onClose();
    setSaving(true);
    const answer = await onDelete(modalidad.id);
    setSaving(false);
    if (answer?.ok) return onClose();
    if (answer?.vacantes) return setBloqueo(answer.vacantes);
    return setError(answer?.message || "No se pudo eliminar la modalidad.");
  };

  return (
    <VentanaChica
      abierta={Boolean(modalidad)}
      alCambiar={(abierta) => { if (!abierta) onClose(); }}
      titulo={conVacantes ? "No se puede eliminar" : "Eliminar modalidad"}
      alGuardar={eliminar}
      guardando={saving}
      textoGuardar={conVacantes ? "Entendido" : "Eliminar"}
    >
      {conVacantes ? (
        <p className="m-0 text-[13px] text-slate-700" data-eliminar-bloqueado="">
          La modalidad <strong>«{modalidad?.name}»</strong> la usan {textoVacantes(vacantes)}. Para eliminarla, primero cámbiales
          la modalidad (Editar en cada vacante) o cámbiale el nombre a esta con Editar.
        </p>
      ) : (
        <p className="m-0 text-[13px] text-slate-700" data-eliminar-confirmar="">
          ¿Eliminar la modalidad <strong>«{modalidad?.name}»</strong>? Ya no aparecerá al crear vacantes.
        </p>
      )}
      {error ? <p role="alert" className="m-0 text-[12.5px] font-medium text-red-600">{error}</p> : null}
    </VentanaChica>
  );
}
