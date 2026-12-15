"use client";

// «Enviados» de Correos y reuniones (15/12/2026, docs/correos-reuniones.md): lista estándar (docs/estandar-listas.md) de
// lo mandado: cuándo, asunto, tipo, fecha de la reunión, a quién y resultado (los adjuntos, en el detalle). «Ver» abre el detalle por
// destinatario (enviado o el error de Gmail, y el ID del mensaje). En celular, renglones en lugar de la tabla.
import { Fragment, useState } from "react";
import useSWR from "swr";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE } from "@/components/tabla/estandar/estilos";
import { Nota } from "@/components/formulario";
import { lector } from "@/lib/ventas/api";
import { fechaHoraCorta, nombreTipo, resultadoEnvio, tamanoLegible, tonoResultado } from "@/lib/correosReuniones/reglas.mjs";
import { Etiqueta } from "../prospectos/piezas";

const paraTexto = (e) => {
  const d = e.destinatarios ?? [];
  if (!d.length) return "—";
  const primero = d[0].nombre || d[0].correo;
  return d.length > 1 ? `${primero} y ${d.length - 1} más` : primero;
};
const adjuntosTexto = (e) => (e.adjuntos?.length ? e.adjuntos.map((a) => `${a.nombre} (${tamanoLegible(a.tamano)})`).join(", ") : "—");

function Detalle({ envio }) {
  return (
    <div className="grid gap-2 text-[13px]" data-detalle-envio={envio.id}>
      <p className="m-0 text-slate-700">{`Enviado por ${envio.enviado_por || "—"} desde ${envio.remitente || "—"}${envio.con_calendario ? " · con invitación de calendario" : ""}.`}</p>
      {envio.reunion_enlace || envio.reunion_lugar ? <p className="m-0 text-slate-700">{`Dónde: ${envio.reunion_enlace || envio.reunion_lugar}`}</p> : null}
      <p className="m-0 text-slate-700">{`Adjuntos: ${adjuntosTexto(envio)}`}</p>
      <ul className="m-0 grid list-none gap-1 p-0">
        {envio.destinatarios.map((d) => (
          <li key={d.correo} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <Etiqueta tono={d.estado === "enviado" ? "exito" : "error"}>{d.estado === "enviado" ? "Enviado" : "Falló"}</Etiqueta>
            <span className="font-semibold text-slate-900">{d.nombre ? `${d.nombre} · ${d.correo}` : d.correo}</span>
            {d.prospecto_id ? <span className="text-slate-700">(anotado en su ficha)</span> : null}
            {d.error ? <span className="text-red-700">{d.error}</span> : null}
            {d.mensaje_id ? <span className="break-all text-slate-600">{`ID de Gmail: ${d.mensaje_id}`}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Enviados() {
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [abierto, setAbierto] = useState(null);
  const { data, error } = useSWR(`/checador/correos-reuniones/enviados?pagina=${pagina}&por_pagina=${porPagina}`, lector);
  if (error) return <Nota tono="aviso" role="status">{error.message}</Nota>;
  const envios = data?.envios ?? [];
  const alternar = (id) => setAbierto((x) => (x === id ? null : id));

  return (
    <div className="flex flex-col gap-4" data-enviados>
      <div className={TARJETA_TABLA}>
        <BarraTabla page={pagina} limit={porPagina} total={data?.total ?? 0} onPageChange={setPagina} onLimitChange={setPorPagina} tamanos={[10, 50]} />
        {!data ? <p className={SIN_DATOS} role="status">Cargando…</p> : !envios.length ? <p className={SIN_DATOS}>Todavía no has enviado nada desde aquí.</p> : (
          <>
            <div className={`${DESPLAZA_TABLA} hidden lg:block`}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Asunto</th>
                    <th scope="col" className={TH}>Enviado</th>
                    <th scope="col" className={TH}>Tipo</th>
                    <th scope="col" className={TH}>Reunión</th>
                    <th scope="col" className={TH}>Para</th>
                    <th scope="col" className={TH}>Resultado</th>
                    <th scope="col" className={TH_ACCIONES}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {envios.map((e) => (
                    <Fragment key={e.id}>
                      <tr className={FILA} data-envio={e.id}>
                        <td className={`${CELDA_NOMBRE} max-w-[200px] truncate`} title={e.asunto}>{e.asunto}</td>
                        <td>{fechaHoraCorta(e.creado_en)}</td>
                        <td>{nombreTipo(e)}</td>
                        <td>{e.reunion_inicio ? fechaHoraCorta(e.reunion_inicio) : "—"}</td>
                        <td className="max-w-[150px] truncate" title={e.destinatarios.map((d) => d.correo).join(", ")}>{paraTexto(e)}</td>
                        <td><Etiqueta tono={tonoResultado(e)}>{resultadoEnvio(e)}</Etiqueta></td>
                        <td className={CELDA_ACCIONES}><AccionesFila acciones={[{ accion: "ver", etiqueta: abierto === e.id ? "Ocultar detalle" : "Ver detalle", onClick: () => alternar(e.id) }]} /></td>
                      </tr>
                      {abierto === e.id ? <tr className="border-b border-gray-100"><td colSpan={7} className="bg-slate-50 px-4 py-3"><Detalle envio={e} /></td></tr> : null}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="m-0 grid list-none divide-y divide-slate-100 p-0 lg:hidden" aria-label="Enviados">
              {envios.map((e) => (
                <li key={e.id} className="grid gap-1 px-4 py-3 text-[13px]" data-envio={e.id}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 font-semibold text-slate-900">{e.asunto}</span>
                    <AccionesFila acciones={[{ accion: "ver", etiqueta: abierto === e.id ? "Ocultar detalle" : "Ver detalle", onClick: () => alternar(e.id) }]} />
                  </div>
                  <span className="text-slate-700">{`${fechaHoraCorta(e.creado_en)} · ${nombreTipo(e)}`}</span>
                  {e.reunion_inicio ? <span className="text-slate-700">{`Reunión: ${fechaHoraCorta(e.reunion_inicio)}`}</span> : null}
                  <span className="truncate text-slate-700">{`Para: ${paraTexto(e)}`}</span>
                  <span><Etiqueta tono={tonoResultado(e)}>{resultadoEnvio(e)}</Etiqueta></span>
                  {abierto === e.id ? <div className="mt-1 rounded-xl bg-slate-50 p-3"><Detalle envio={e} /></div> : null}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
