"use client";

// Carga un permiso por su id: para editarlo (/panel/permisos/[id]/editar) y para su detalle (/panel/permisos/[id]).
// (28/11/2026, INC-PERMISO-001 del backend) GET /solicitudes-permiso/:id ya revisa la empresa y regresa el goce DEL
// PERMISO (antes pisaba `goce_sueldo` con el del tipo y aquí se pedía la lista filtrada por persona y día para leer el
// bueno). Ahora basta el GET por id. Otra empresa o un folio que no existe → 404.
import { useCallback, useEffect, useState } from "react";
import { permisosApi } from "@/lib/permisosApi";

export default function usePermisoAEditar(id) {
  const [estado, setEstado] = useState({ cargando: Boolean(id), permiso: null, error: null });
  const [vuelta, setVuelta] = useState(0);
  const recargar = useCallback(() => setVuelta((v) => v + 1), []);
  useEffect(() => {
    if (!id) return undefined;
    let vigente = true;
    setEstado((e) => ({ cargando: !e.permiso || String(e.permiso.id) !== String(id), permiso: e.permiso, error: null }));
    (async () => {
      try {
        const permiso = await permisosApi.getById(id);
        if (!permiso) throw Object.assign(new Error("Permiso no encontrado"), { response: { status: 404 } });
        if (vigente) setEstado({ cargando: false, permiso, error: null });
      } catch (error) {
        if (vigente) setEstado({ cargando: false, permiso: null, error });
      }
    })();
    return () => { vigente = false; };
  }, [id, vuelta]);
  return { ...estado, recargar };
}
