"use client";

// Timbres de nómina por empresa y mes (28/11/2026), solo administradores de ADAMIA. Cada recibo timbrado usa un timbre
// (se venderá a $1.16); las cancelaciones se cuentan aparte. TODAVÍA NO SE COBRA NI SE BLOQUEA: el dato queda listo.
// Backend: GET /checador/nomina/timbrado/admin/consumo (hr360-checkin-backend/docs/timbrado-nomina.md §6).
import useSWR from "swr";
import axios from "@/lib/axios";
import { EtiquetaEstado } from "@/components/formulario";
import Aviso from "@/components/nomina/AvisoTimbrado";
import { dinero, mesTexto } from "@/lib/nomina/timbrado.mjs";

const get = (url) => axios.get(url).then((r) => r.data);
const mensaje = (e, d) => e?.response?.data?.error || d;

export default function TimbresAdmin() {
  const { data, error, isLoading } = useSWR("/checador/nomina/timbrado/admin/consumo", get);
  const meses = data?.meses ?? [];
  const total = meses.reduce((t, m) => ({ timbrados: t.timbrados + m.timbrados, cancelados: t.cancelados + m.cancelados, importe: t.importe + m.importe }), { timbrados: 0, cancelados: 0, importe: 0 });
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-5 text-base text-navy" data-pagina="timbres-admin">
      <header className="grid gap-2">
        <h1 className="font-titulo text-titulo-pagina font-bold">Timbres de nómina</h1>
        <p className="text-texto-apagado">Recibos timbrados por empresa y mes con la cuenta de Facturama de ADAMIA. Las cancelaciones van aparte.</p>
      </header>
      {error ? <Aviso tono="rojo">{mensaje(error, "No se pudo cargar el consumo de timbres.")}</Aviso> : isLoading || !data ? <p role="status">Cargando…</p> : (
        <>
          <Aviso tono="azul" titulo="Todavía no se cobra">Precio por timbre: {dinero(data.precio)}. El importe es informativo: no se cobra ni se bloquea el timbrado (pendiente de activar).</Aviso>
          {!data.pac?.configurado ? <Aviso titulo="Falta configurar la cuenta del PAC">Faltan en el servidor: {(data.pac?.faltan ?? []).join(", ") || "—"}.</Aviso> : (
            <p className="flex flex-wrap items-center gap-2">Cuenta del PAC <EtiquetaEstado tono={data.pac.ambiente === "produccion" ? "exito" : "info"}>{data.pac.ambiente === "produccion" ? "Producción" : data.pac.ambiente === "sandbox" ? "Pruebas (sandbox)" : "Otra URL"}</EtiquetaEstado></p>
          )}
          {meses.length === 0 ? <p className="rounded-seccion bg-suave p-5">Ninguna empresa ha timbrado todavía.</p> : (
            <div className="overflow-x-auto rounded-seccion border border-borde bg-white">
              <table className="w-full min-w-[640px] tabular-nums">
                <thead>
                  <tr className="border-b border-borde text-left">
                    {["Mes", "Empresa", "Timbres", "Cancelaciones", "Importe"].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {meses.map((m) => (
                    <tr key={`${m.mes}-${m.id_empresa}`} className="border-t border-borde" data-consumo={`${m.mes}-${m.id_empresa}`}>
                      <td className="px-4 py-3 capitalize">{mesTexto(m.mes)}</td>
                      <td className="px-4 py-3 font-semibold">{m.empresa}</td>
                      <td className="px-4 py-3">{m.timbrados}</td>
                      <td className="px-4 py-3">{m.cancelados}</td>
                      <td className="px-4 py-3">{dinero(m.importe)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-borde font-semibold">
                    <td className="px-4 py-3" colSpan={2}>Total</td>
                    <td className="px-4 py-3">{total.timbrados}</td>
                    <td className="px-4 py-3">{total.cancelados}</td>
                    <td className="px-4 py-3">{dinero(total.importe)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
