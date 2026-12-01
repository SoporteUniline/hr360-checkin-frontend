"use client";

// Lo que necesita la página del permiso antes de dibujar el formulario (28/11/2026): los parámetros de la dirección
// (?empresa= la unidad elegida en la lista, ?volver= a dónde regresar), el catálogo de tipos, los festivos de la empresa
// (para la ventanita de días pasados y los días hábiles) y, al editar, el permiso (GET por id).
import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { Loader2 } from "lucide-react";
import useTiposPermisoData from "@/hooks/useTiposPermisoData";
import { rutaFestivosPermisos } from "@/lib/permisosApi";
import { fetcherWithToken } from "@/lib/fetcher";
import { rutaDeRegreso } from "@/lib/formulario/rutaRegreso.mjs";
import { RUTA_PERMISOS } from "@/lib/permisos/paginaPermiso.mjs";
import FormularioPermiso from "./FormularioPermiso";
import usePermisoAEditar from "./usePermisoAEditar";

export default function PaginaPermiso({ id = null }) {
  const q = useSearchParams();
  const idEmpresa = q.get("empresa") || "all";
  // (28/11/2026) ?empleado=<id>: la persona ya elegida (p. ej. desde su ficha). Solo números.
  const empleadoInicial = /^\d+$/.test(q.get("empleado") ?? "") ? q.get("empleado") : null;
  const volverA = rutaDeRegreso(q.get("volver"), RUTA_PERMISOS);
  const { data: tiposPermisoResp } = useTiposPermisoData();
  // Adaptar a la respuesta real del endpoint: { total, tiposPermiso: [...] }
  const tiposPermiso = Array.isArray(tiposPermisoResp) ? tiposPermisoResp : tiposPermisoResp?.tiposPermiso || [];
  // Festivos de la empresa (mismo endpoint y misma empresa que usaba la lista para la ventana).
  const { data: festivosResp } = useSWR(idEmpresa ? rutaFestivosPermisos(idEmpresa) : null, fetcherWithToken);
  const festivosSet = useMemo(() => new Set((festivosResp?.festivos || []).filter((x) => x?.fecha).map((x) => String(x.fecha).slice(0, 10))), [festivosResp]);
  const { cargando, permiso, error } = usePermisoAEditar(id);

  if (id && cargando) {
    return <div className="flex items-center justify-center gap-2 py-24 text-[13px] text-slate-500" role="status"><Loader2 className="size-5 animate-spin" aria-hidden="true" /> Cargando permiso…</div>;
  }
  if (id && (error || !permiso)) {
    const estado = error?.response?.status;
    return (
      <div className="mx-auto flex max-w-xl flex-col items-start gap-3 py-16 text-[13px] text-slate-700" role="alert">
        <h1 className="m-0 text-[15px] font-bold text-slate-900">{estado === 404 ? "No encontramos este permiso" : estado === 403 ? "No tienes acceso a este permiso" : "No se pudo abrir el permiso"}</h1>
        <p className="m-0 text-slate-500">{error?.response?.data?.error || "Intenta de nuevo en un momento."}</p>
        <Link href={volverA} className="inline-flex min-h-9 items-center font-semibold text-[#2563eb] hover:underline">‹ Volver</Link>
      </div>
    );
  }
  // La «key» rehace el formulario si cambia el permiso o la empresa sin salir de la página.
  return (
    <FormularioPermiso key={`${id ?? "nuevo"}-${idEmpresa}-${empleadoInicial ?? ""}`} editItem={permiso} idEmpresa={idEmpresa} tiposPermiso={tiposPermiso}
      festivosSet={festivosSet} volverA={volverA} empleadoInicial={empleadoInicial} />
  );
}
