"use client";
// Detalle de una publicación en Mi espacio (maquetas «AppDetalle» y «Comentarios», aprobadas 27/11/2026). Abrirlo la
// marca como vista. Si pide confirmación: casilla «Leí el comunicado y estoy enterado» + «Confirmar de leído» (se guarda
// nombre, fecha, hora, IP y dispositivo). Backend: GET /mi/:id, POST /mi/:id/confirmar, POST /mi/:id/me-gusta.
import { useState } from "react";
import Link from "next/link";
import useSWR, { useSWRConfig } from "swr";
import { ArrowLeft } from "lucide-react";
import axios from "@/lib/axios";
import { API_MI, RUTA_MURO, errorDe, principal } from "@/lib/comunicados/comunicados.mjs";
import Publicacion from "./Publicacion";
import Comentarios from "./Comentarios";
import ConfirmarLeido from "./ConfirmarLeido";
import useMeGusta from "./useMeGusta";
import { useZona } from "./comun";

const get = (url) => axios.get(url).then((r) => r.data);
const urlMeGusta = (id) => `${API_MI}/${encodeURIComponent(id)}/me-gusta`;
export default function DetallePost({ id }) {
  const tz = useZona();
  const { data, error, isLoading, mutate } = useSWR(`${API_MI}/${encodeURIComponent(id)}`, get, { revalidateOnFocus: false, shouldRetryOnError: false });
  const { mutate: mutarGlobal } = useSWRConfig();
  const megusta = useMeGusta(urlMeGusta);
  const [delta, setDelta] = useState(0);
  const base = principal(data);
  const it = base ? megusta.aplicar({ ...base, comentarios: Math.max(0, (Number(base.comentarios) || 0) + delta) }) : null;
  return (
    <div className="space-y-4" data-pantalla="detalle-post">
      <Link href={RUTA_MURO} className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-slate-600"><ArrowLeft className="size-4" aria-hidden="true" />Muro</Link>
      {isLoading ? <p role="status" className="rounded-xl bg-slate-100 p-5 text-sm text-slate-500">Cargando…</p> : null}
      {error ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">{errorDe(error, "Esta publicación no existe o ya no está disponible.")}</p> : null}
      {it ? (
        <>
          <Publicacion it={it} tz={tz} completo alMeGusta={megusta.alternar} ocupado={megusta.ocupado(it.id)} />
          {megusta.error ? <p role="alert" className="text-[13px] text-red-700">{megusta.error}</p> : null}
          <ConfirmarLeido it={it} tz={tz} alConfirmar={async (en) => {
            await mutate({ ...data, comunicado: { ...base, confirmado_en: en, requiere_confirmar: false } }, { revalidate: false });
            // El aviso emergente y la franja «por confirmar» del muro ya no deben salir: se piden de nuevo.
            mutarGlobal((k) => typeof k === "string" && (k.startsWith(`${API_MI}/popup`) || k.includes(`${API_MI}/muro`)));
          }} />
          <Comentarios id={it.id} permite={it.permite_comentarios !== false} tz={tz} alCambiarTotal={(n) => setDelta((d) => d + n)} />
        </>
      ) : null}
    </div>
  );
}
