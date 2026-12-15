"use client";

// (05/12/2026) «← Volver a la nómina». Se monta en el marco del panel (src/app/panel/layout.jsx): cualquier pantalla a la
// que se llega desde la nómina con `?volver=<ruta>` (Asistencias, Centro de incidencias, horas extra, la ficha de un
// empleado, Revisar sueldos…) muestra arriba, pegado al borde al desplazarse, el botón para regresar EXACTAMENTE a donde
// se estaba: el asistente «Nueva nómina» en su paso y con sus fechas, o la ficha de esa nómina.
// La ruta se valida (lib/nomina/volver.mjs: solo /panel/nomina…, sin redirecciones abiertas). Se recuerda en la sesión
// del navegador mientras se siga en la misma sección (Asistencias cambia su URL al filtrar o cambiar de pestaña).
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { textoVolver, volverVisible } from "@/lib/nomina/volver.mjs";

const CLAVE = "adamia:volver-nomina";
const leer = () => { try { return JSON.parse(sessionStorage.getItem(CLAVE) ?? "null"); } catch { return null; } };
const guardar = (v) => { try { if (v) sessionStorage.setItem(CLAVE, JSON.stringify(v)); else sessionStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } };

export default function VolverNomina() {
  const ruta = usePathname() ?? "";
  const params = useSearchParams();
  const volverUrl = params?.get("volver") ?? null;
  const [estado, setEstado] = useState(null);

  useEffect(() => {
    const v = volverVisible({ ruta, volverUrl, guardado: leer() });
    // De vuelta en la nómina (o en otra sección sin ?volver=) se olvida.
    guardar(v);
    setEstado(v);
  }, [ruta, volverUrl]);

  if (!estado) return null;
  return (
    <div className="sticky top-0 z-30 -mx-1 mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-blue-200 bg-white/95 px-1 py-2 backdrop-blur" data-volver-nomina>
      <Link href={estado.volver} onClick={() => guardar(null)} data-volver-nomina-boton
        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2563eb] px-3.5 text-[13px] font-semibold text-white no-underline hover:bg-[#1d4ed8]">
        <ArrowLeft className="size-4" aria-hidden="true" /> {textoVolver(estado.volver)}
      </Link>
      <span className="text-[13px] text-slate-700">Lo que corrijas aquí se guarda; al volver sigues donde estabas.</span>
    </div>
  );
}
