"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import axios from "@/lib/axios";
import FormularioEmpleado from "../../FormularioEmpleado";

// Lee la ficha como antes la leía la lista (GET /checador/empleados/:id), UNA vez al abrir, y abre el formulario ya
// editable. Sin caché ni revalidar: datos que llegaran después pisarían lo que se está capturando.
export const leerEmpleado = async (id) => (await axios.get(`${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados/${id}`)).data;

export function SinEmpleado({ error }) {
  const st = error?.response?.status;
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-3 py-16 text-[13px] text-slate-700">
      <h1 className="m-0 text-[15px] font-bold text-slate-900">{st === 404 ? "No encontramos a esta persona" : st === 403 ? "No tienes acceso a esta persona" : "No se pudo abrir la ficha"}</h1>
      <p className="m-0 text-slate-500">{error?.response?.data?.error || "Intenta de nuevo en un momento."}</p>
      <Link href="/panel/empleados" className="inline-flex min-h-9 items-center font-semibold text-[#2563eb] hover:underline">‹ Volver a Empleados</Link>
    </div>
  );
}

export default function EditarEmpleado({ id }) {
  const q = useSearchParams();
  const [{ data, error, isLoading }, setEstado] = useState({ data: null, error: null, isLoading: true });
  useEffect(() => {
    let vigente = true;
    leerEmpleado(id)
      .then((d) => vigente && setEstado({ data: d, error: null, isLoading: false }))
      .catch((e) => vigente && setEstado({ data: null, error: e, isLoading: false }));
    return () => { vigente = false; };
  }, [id]);
  if (isLoading) return <div className="flex items-center justify-center gap-2 py-24 text-[13px] text-slate-500"><Loader2 className="size-5 animate-spin" aria-hidden="true" /> Cargando ficha…</div>;
  if (error || !data) return <SinEmpleado error={error} />;
  return <FormularioEmpleado key={`editar-${id}`} pagina modoFormulario editar values={data} pestanaInicial={q.get("pestana") || "personal"} />;
}
