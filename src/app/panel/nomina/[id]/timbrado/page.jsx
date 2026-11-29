"use client";

// Timbrar los recibos de una nómina AUTORIZADA (28/11/2026): botón «Timbrar recibos» (deshabilitado con la razón a la
// vista), lo que falta y a quién, el avance del lote (un recibo a la vez en el servidor) y por recibo: UUID, XML, PDF,
// reenviar y cancelar con el motivo del SAT (o sustituir). Estilo ADAMIA (docs/sistema-diseno.md §0); se confirma en la
// página, no en una ventana. Backend: /checador/nomina/timbrado (hr360-checkin-backend/docs/timbrado-nomina.md).
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { FileCheck2, ListChecks, Stamp } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { EncabezadoPagina, EtiquetaEstado, PaginaFormulario, CampoFormulario } from "@/components/formulario";
import SeccionDetalle, { DatoDestacado, DatoDetalle, ListaDetalle } from "@/components/detalle/SeccionDetalle";
import TarjetaAdamia, { CajaBlanca } from "@/components/formulario/TarjetaAdamia";
import { descargar, mensajeError } from "@/components/nomina/comun";
import Aviso from "@/components/nomina/AvisoTimbrado";
import { MOTIVOS, accionesTimbre, agruparFaltantes, avance, dinero, estadoDe, fechaCorta, fechaHora, vigenciaCsd } from "@/lib/nomina/timbrado.mjs";
import { RUTA_TIMBRES, UMBRAL_BAJO, miles, textoFaltan } from "@/lib/nomina/timbres.mjs";

const get = (url) => axios.get(url).then((r) => r.data);

function Cancelar({ timbre, alTerminar, alCerrar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [motivo, setMotivo] = useState("02");
  const [ocupado, setOcupado] = useState(false);
  const [rechazo, setRechazo] = useState(null);
  const elegido = MOTIVOS.find((m) => m.clave === motivo);
  const hacer = async () => {
    setOcupado(true);
    setRechazo(null);
    try {
      if (motivo === "01") await axios.post(`/checador/nomina/timbrado/timbres/${timbre.id}/sustituir`);
      else await axios.post(`/checador/nomina/timbrado/timbres/${timbre.id}/cancelar`, { motivo });
      enqueueSnackbar(motivo === "01" ? "Se timbró el recibo que lo sustituye y este quedó cancelado." : "Recibo cancelado ante el SAT.", { variant: "success" });
      alTerminar();
    } catch (e) {
      setRechazo(mensajeError(e, "No se pudo cancelar."));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <div className="grid gap-3 rounded-seccion border border-borde-campo bg-white p-4" data-cancelar={timbre.id}>
      <p className="font-semibold">¿Cancelar este recibo ante el SAT?</p>
      <CampoFormulario id={`motivo-${timbre.id}`} etiqueta="Motivo de cancelación" ayuda={elegido?.ayuda}>
        {(p) => (
          <select {...p} value={motivo} onChange={(e) => setMotivo(e.target.value)}>
            {MOTIVOS.map((m) => <option key={m.clave} value={m.clave}>{m.texto}</option>)}
          </select>
        )}
      </CampoFormulario>
      {rechazo ? <Aviso tono="rojo">{rechazo}</Aviso> : null}
      <div className="flex flex-wrap gap-2.5">
        <Button variant="destructive" loading={ocupado} onClick={hacer}>{motivo === "01" ? "Timbrar el que lo sustituye y cancelar" : "Sí, cancelar ante el SAT"}</Button>
        <Button variant="outline" disabled={ocupado} onClick={alCerrar}>Volver</Button>
      </div>
    </div>
  );
}

function Recibo({ r, cancelando, setCancelando, alCambiar }) {
  const { enqueueSnackbar } = useSnackbar();
  const t = r.timbre;
  const e = estadoDe(t);
  const a = accionesTimbre(t);
  const bajar = (tipo) => descargar(axios, `/checador/nomina/timbrado/timbres/${t.id}/${tipo}`, `${t.llave}${tipo === "acuse" ? "-acuse.xml" : `.${tipo}`}`)
    .catch(() => enqueueSnackbar(`No se pudo descargar el ${tipo.toUpperCase()}.`, { variant: "error" }));
  const reenviar = async () => {
    try {
      await axios.post(`/checador/nomina/timbrado/timbres/${t.id}/reenviar`);
      enqueueSnackbar(`Recibo reenviado a ${r.nombre}.`, { variant: "success" });
      alCambiar();
    } catch (err) {
      enqueueSnackbar(mensajeError(err, "No se pudo reenviar."), { variant: "error" });
    }
  };
  return (
    <li className="grid gap-3 border-t border-borde py-4 first:border-t-0 first:pt-0 last:pb-0" data-recibo={r.id_recibo}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <p className="font-semibold text-navy">{r.nombre}</p>
          <p className="text-texto-apagado">Neto {dinero(r.neto)}{t?.version > 1 ? ` · versión ${t.version}` : ""}</p>
        </div>
        <EtiquetaEstado tono={e.tono}>{e.texto}</EtiquetaEstado>
      </div>
      {t?.uuid ? (
        <dl className="m-0 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          <div className="min-w-0"><dt className="text-etiqueta text-texto-apagado">Folio fiscal (UUID)</dt><dd className="m-0 break-all font-mono font-semibold" data-uuid>{t.uuid}</dd></div>
          <div><dt className="text-etiqueta text-texto-apagado">Timbrado</dt><dd className="m-0 font-semibold">{fechaHora(t.fecha_timbrado)} · {t.pac}{t.pac_ambiente === "sandbox" ? " (pruebas)" : ""}</dd></div>
        </dl>
      ) : null}
      {t?.estado === "error" && t.error ? <Aviso tono="rojo" titulo="No se timbró">{t.error}</Aviso> : null}
      {!t && r.faltantes.length ? <p className="text-texto-apagado">Le falta: {r.faltantes.map((f) => f.texto).join(" ")}</p> : null}
      {t?.cancelacion?.en ? <p className="text-texto-apagado">Cancelado el {fechaHora(t.cancelacion.en)} (motivo {t.cancelacion.motivo}){t.cancelacion.por ? ` por ${t.cancelacion.por}` : ""}.</p> : null}
      {(t?.avisos ?? []).length ? <Aviso titulo="Revisar">{t.avisos.map((x) => <p key={x}>{x}</p>)}</Aviso> : null}
      {a.descargar || a.reenviar || a.cancelar ? (
        <div className="flex flex-wrap gap-2.5">
          {a.descargar ? <Button variant="outline" onClick={() => bajar("xml")} aria-label={`Descargar XML de ${r.nombre}`}>XML</Button> : null}
          {a.descargar ? <Button variant="outline" onClick={() => bajar("pdf")} aria-label={`Descargar PDF de ${r.nombre}`}>PDF</Button> : null}
          {a.acuse ? <Button variant="outline" onClick={() => bajar("acuse")}>Acuse de cancelación</Button> : null}
          {a.reenviar ? <Button variant="outline" onClick={reenviar} disabled={!r.correo} title={r.correo ? undefined : "Sin correo en su recibo"}>Reenviar por correo</Button> : null}
          {a.cancelar && cancelando !== t.id ? <Button variant="destructive-outline" onClick={() => setCancelando(t.id)} aria-label={`Cancelar el recibo de ${r.nombre}`}>Cancelar</Button> : null}
        </div>
      ) : null}
      {cancelando === t?.id ? <Cancelar timbre={t} alCerrar={() => setCancelando(null)} alTerminar={() => { setCancelando(null); alCambiar(); }} /> : null}
    </li>
  );
}

export default function TimbrarNomina() {
  const { id } = useParams();
  const { enqueueSnackbar } = useSnackbar();
  const { data, error, isLoading, mutate } = useSWR(`/checador/nomina/timbrado/periodos/${id}`, get, {
    refreshInterval: (d) => (d?.en_curso || d?.resumen?.pendientes ? 1500 : 0),
  });
  const [ocupado, setOcupado] = useState(false);
  const [bajando, setBajando] = useState(null);
  const [cancelando, setCancelando] = useState(null);
  const volver = { href: `/panel/nomina/${id}`, texto: "Detalle de la nómina" };

  const timbrar = async () => {
    setOcupado(true);
    try {
      await axios.post(`/checador/nomina/timbrado/periodos/${id}/timbrar`);
      enqueueSnackbar("Timbrando los recibos uno por uno…", { variant: "info" });
    } catch (e) {
      // (29/11/2026) 402 SIN_TIMBRES: el saldo no alcanza para el lote (el servidor dice cuántos faltan).
      enqueueSnackbar(mensajeError(e, "No se pudo empezar el timbrado."), { variant: e?.response?.data?.codigo === "SIN_TIMBRES" ? "warning" : "error" });
    } finally {
      setOcupado(false);
      mutate();
    }
  };
  // (29/11/2026) «Descargar todo (ZIP)»: una carpeta por persona con su XML y su PDF; y la vista previa del PDF con el logo.
  const bajarZip = async () => {
    setBajando("zip");
    try { await descargar(axios, `/checador/nomina/timbrado/periodos/${id}/zip`, `Recibos-timbrados-N${id}.zip`); }
    catch (e) { enqueueSnackbar(e?.response?.status === 404 ? "Esta nómina todavía no tiene recibos timbrados." : "No se pudo descargar el ZIP.", { variant: "error" }); }
    finally { setBajando(null); }
  };
  const vistaPrevia = async () => {
    setBajando("vista");
    try { await descargar(axios, `/checador/nomina/timbrado/configuracion/${data.periodo.id_empresa}/vista-previa`, "vista-previa-recibo.pdf", true); }
    catch { enqueueSnackbar("No se pudo abrir la vista previa del recibo.", { variant: "error" }); }
    finally { setBajando(null); }
  };

  const sinConfigurar = error?.response?.data?.codigo === "FALTA_CONFIGURAR";
  if (error && !sinConfigurar) return <PaginaFormulario data-vista="timbrado-periodo" encabezado={<EncabezadoPagina completo volver={volver} titulo="Timbrar recibos" />}><Aviso tono="rojo">{mensajeError(error, "No se pudo cargar el timbrado.")}</Aviso></PaginaFormulario>;
  if (sinConfigurar) {
    return (
      <PaginaFormulario data-vista="timbrado-periodo" encabezado={<EncabezadoPagina completo volver={volver} titulo="Timbrar recibos" />}>
        <Aviso titulo="Falta configurar el timbrado">{error.response.data.error}</Aviso>
      </PaginaFormulario>
    );
  }
  if (isLoading || !data) return <PaginaFormulario data-vista="timbrado-periodo" encabezado={<EncabezadoPagina completo volver={volver} titulo="Timbrar recibos" />}><p role="status">Cargando…</p></PaginaFormulario>;

  const { periodo, resumen } = data;
  const grupos = agruparFaltantes(data);
  const v = vigenciaCsd(data.csd);
  const enCurso = data.en_curso || resumen.pendientes > 0;
  const t = data.timbres ?? {};
  const sinTimbres = data.codigo_razon === "SIN_TIMBRES";
  return (
    <PaginaFormulario data-vista="timbrado-periodo" ancho="completo"
      encabezado={(
        <EncabezadoPagina completo volver={volver} titulo="Timbrar recibos"
          descripcion={`Nómina del ${fechaCorta(periodo.fecha_inicio)} al ${fechaCorta(periodo.fecha_fin)} · ${periodo.periodicidad} · CFDI de nómina ante el SAT`}
          junto={<EtiquetaEstado tono={resumen.total && resumen.timbrados === resumen.total ? "exito" : enCurso ? "info" : "neutro"}>{enCurso ? "Timbrando…" : avance(resumen)}</EtiquetaEstado>}
          acciones={(
            <div className="flex flex-wrap items-center gap-2.5 max-sm:w-full">
              <Button variant="outline" onClick={bajarZip} loading={bajando === "zip"} disabled={!resumen.timbrados} data-zip>Descargar todo (ZIP)</Button>
              {sinTimbres && !enCurso ? <Button asChild variant="outline-brand" data-comprar><Link href={RUTA_TIMBRES}>Comprar timbres</Link></Button> : null}
              <Button size="lg" onClick={timbrar} disabled={!data.puede_timbrar || enCurso} loading={ocupado} aria-describedby={data.razon ? "razon-timbrar" : undefined}>Timbrar recibos</Button>
            </div>
          )}
        />
      )}>
      <div className="grid gap-5">
        {data.razon && !enCurso ? (
          <div id="razon-timbrar" data-razon data-codigo={data.codigo_razon ?? undefined}>
            <Aviso tono={data.puede_timbrar ? "azul" : "ambar"} titulo={sinTimbres ? textoFaltan(t.faltan) : "Por qué no se puede timbrar"}>
              <p>{data.razon}</p>
              {sinTimbres ? <p>Tienes {miles(t.saldo)} {t.saldo === 1 ? "timbre" : "timbres"}{t.apartados ? ` (${miles(t.apartados)} apartados por otro timbrado en curso)` : ""}. <Link href={RUTA_TIMBRES} className="font-semibold text-brand underline">Comprar timbres</Link></p> : null}
            </Aviso>
          </div>
        ) : null}
        {t.disponible && t.cobro_activo && !sinTimbres && t.saldo < UMBRAL_BAJO ? <Aviso titulo="Te quedan pocos timbres">Tienes {miles(t.saldo)}. <Link href={RUTA_TIMBRES} className="font-semibold text-brand underline">Comprar timbres</Link></Aviso> : null}
        {data.pac?.ambiente === "sandbox" ? <Aviso tono="azul" titulo="Ambiente de pruebas (sandbox)">Estos recibos no tienen validez ante el SAT.</Aviso> : null}

        <SeccionDetalle titulo="Avance" subtitulo="Un recibo a la vez; si uno falla, los demás sí se timbran" icono={Stamp} data-seccion="avance">
          <DatoDestacado etiqueta="Timbrados" valor={`${resumen.timbrados} de ${resumen.total}`} pastilla={resumen.errores ? { tono: "error", texto: `${resumen.errores} con error` } : null} />
          <ListaDetalle columnas={2}>
            <DatoDetalle etiqueta="En proceso" valor={String(resumen.pendientes)} />
            <DatoDetalle etiqueta="Cancelados" valor={String(resumen.cancelados)} />
            <DatoDetalle etiqueta="Sello digital" valor={`${v.texto}${data.csd?.rfc ? ` · ${data.csd.rfc}` : ""}`} />
            <DatoDetalle etiqueta="Listos para timbrar" valor={String(data.listos)} />
            {t.disponible ? <DatoDetalle etiqueta="Timbres disponibles" valor={`${miles(t.saldo)}${t.cobro_activo ? "" : " · el cobro aún no está activo"}`} data-saldo-periodo /> : null}
          </ListaDetalle>
        </SeccionDetalle>

        {grupos.length ? (
          <TarjetaAdamia titulo="Lo que falta y quién lo completa" subtitulo="Sin esto el recibo no se timbra" icono={ListChecks} data-seccion="falta">
            <CajaBlanca className="px-4 py-4 lg:px-5">
              <ul className="grid gap-4" data-faltantes>
                {grupos.map((g) => (
                  <li key={g.clave} className="grid gap-1.5" data-grupo={g.clave}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-navy">{g.titulo}</p>
                      {g.enlace ? <Link href={g.enlace} className="font-semibold text-brand underline">Completar</Link> : null}
                    </div>
                    <ul className="grid list-disc gap-1 pl-5">{g.textos.map((x) => <li key={x}>{x}</li>)}</ul>
                  </li>
                ))}
              </ul>
            </CajaBlanca>
          </TarjetaAdamia>
        ) : null}

        <TarjetaAdamia titulo="Recibos" subtitulo="Estado ante el SAT de cada persona. El PDF es el recibo de ADAMIA con el logo de tu empresa" icono={FileCheck2} data-seccion="recibos"
          accion={<Button variant="outline-brand" onClick={vistaPrevia} loading={bajando === "vista"} data-vista-previa>Vista previa del PDF</Button>}>
          <CajaBlanca className="px-4 py-4 lg:px-5">
            {data.recibos.length ? (
              <ul className="grid">{data.recibos.map((r) => <Recibo key={r.id_recibo} r={r} cancelando={cancelando} setCancelando={setCancelando} alCambiar={() => mutate()} />)}</ul>
            ) : <p>Esta nómina no tiene recibos vigentes.</p>}
          </CajaBlanca>
        </TarjetaAdamia>
      </div>
    </PaginaFormulario>
  );
}
