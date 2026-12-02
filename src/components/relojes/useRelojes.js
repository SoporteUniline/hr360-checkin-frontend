"use client";
// Relojes ZKTeco y Hikvision de una empresa (o de todas las de la sesión con empresa = null) en una sola lista.
import useSWR from "swr";
import axios from "@/lib/axios";
import { MARCAS, unirRelojes } from "@/lib/relojes/relojes.mjs";

const consulta = (empresa) => (empresa ? `?empresa=${encodeURIComponent(empresa)}` : "");

/** Pide las dos listas al servidor y las une (src/lib/relojes/relojes.mjs). */
export async function cargarRelojes(empresa) {
  const [zk, hik] = await Promise.all([
    axios.get(`${MARCAS.zkteco.api}${consulta(empresa)}`).then((r) => r.data?.checadores ?? []),
    axios.get(`${MARCAS.hikvision.api}${consulta(empresa)}`).then((r) => r.data?.checadores ?? []),
  ]);
  return unirRelojes(zk, hik);
}

export default function useRelojes(empresa, { activo = true } = {}) {
  const swr = useSWR(activo ? ["relojes", empresa ?? "todas"] : null, () => cargarRelojes(empresa), {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });
  return { relojes: swr.data ?? [], cargando: swr.isLoading || (!swr.data && !swr.error && activo), error: swr.error, recargar: swr.mutate };
}
